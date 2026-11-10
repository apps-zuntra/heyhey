-- Safe card hand-over: the organizer creates an attendee's card, we email that attendee a private link, they prove they own
-- the mailbox with a 6 digit code, then sign in or create an account with that same email, and only then does the card move
-- into their own workspace. Nobody else (including the organizer) can complete a claim, because the code only ever goes to the
-- attendee's inbox.
--
--   token  : 256 bit random, only a hash is stored, valid 90 days, one use
--   code   : 6 digits, hashed, valid 10 minutes, 5 tries, at most 5 codes a day, one a minute
--   grant  : 128 bit proof that the code was right, hashed, valid 15 minutes, needed to finish
--
-- Raw tokens and codes are created and mailed by the `card-claim` edge function (service role) and never reach a browser or a log.

CREATE TABLE IF NOT EXISTS zuntra_card_claims (
    id               UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    registration_id  TEXT        NOT NULL UNIQUE REFERENCES zuntra_registrations(id) ON DELETE CASCADE,
    card_id          TEXT        NOT NULL REFERENCES zuntra_cards(id) ON DELETE CASCADE,
    email            TEXT        NOT NULL,
    status           TEXT        NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'claimed')),
    token_hash       TEXT        UNIQUE,
    expires_at       TIMESTAMPTZ,
    sent_at          TIMESTAMPTZ,
    otp_hash         TEXT,
    otp_expires_at   TIMESTAMPTZ,
    otp_attempts     INT         NOT NULL DEFAULT 0,
    otp_sends        INT         NOT NULL DEFAULT 0,
    otp_window_start TIMESTAMPTZ,
    last_otp_at      TIMESTAMPTZ,
    grant_hash       TEXT,
    grant_expires_at TIMESTAMPTZ,
    claimed_by       UUID,
    claimed_at       TIMESTAMPTZ,
    created_at       TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE zuntra_card_claims ENABLE ROW LEVEL SECURITY;

-- Door check-in by badge QR must keep working after a card moves to its owner's workspace, so match through the registration.
CREATE OR REPLACE FUNCTION zuntra_check_in(p_token TEXT, event_id TEXT, ticket TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
    v_ev  zuntra_events%ROWTYPE;
    r     zuntra_registrations%ROWTYPE;
    v_ticket TEXT := trim(coalesce(ticket, ''));
    v_slug TEXT := '';
BEGIN
    SELECT * INTO v_ev FROM zuntra_events WHERE zuntra_events.id = zuntra_check_in.event_id LIMIT 1;
    IF NOT FOUND THEN RAISE EXCEPTION 'Event not found.'; END IF;
    PERFORM zuntra_require_workspace(p_token, v_ev.org_id, 'member');
    IF v_ticket = '' OR length(v_ticket) > 254 THEN RAISE EXCEPTION 'Ticket not found.'; END IF;
    IF lower(v_ticket) LIKE 'card:%' THEN v_slug := lower(substr(v_ticket, 6)); END IF;

    SELECT * INTO r FROM zuntra_registrations
     WHERE zuntra_registrations.event_id = zuntra_check_in.event_id
       AND (lower(ticket_code) = lower(v_ticket) OR lower(email) = lower(v_ticket)
            OR (v_slug <> '' AND card_id = (SELECT c.id FROM zuntra_cards c WHERE c.slug = v_slug)))
     FOR UPDATE LIMIT 1;

    IF NOT FOUND THEN RAISE EXCEPTION 'Ticket not found.'; END IF;
    IF r.checked_in THEN
        RAISE EXCEPTION '% was already checked in at % UTC.', r.name, to_char(r.checked_in_at AT TIME ZONE 'UTC', 'DD Mon HH24:MI');
    END IF;

    UPDATE zuntra_registrations SET checked_in = true, checked_in_at = now() WHERE id = r.id RETURNING * INTO r;
    RETURN to_jsonb(r);
END;
$$;
REVOKE ALL ON FUNCTION zuntra_check_in(TEXT, TEXT, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION zuntra_check_in(TEXT, TEXT, TEXT) TO anon, authenticated;

-- Internal: the live claim for a token, or nothing. Every failure looks the same to the caller.
CREATE OR REPLACE FUNCTION zuntra_find_claim(p_token TEXT)
RETURNS zuntra_card_claims
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, extensions AS $$
    SELECT c.* FROM zuntra_card_claims c
     WHERE length(coalesce(p_token, '')) BETWEEN 20 AND 200
       AND c.token_hash = encode(extensions.digest(p_token, 'sha256'), 'hex')
       AND c.status = 'pending' AND c.expires_at > now();
$$;

-- Organizer: make sure every attendee that has a card also has a claim record, and say which ones still need an email.
CREATE OR REPLACE FUNCTION zuntra_prepare_card_claims(p_token TEXT, p_event_id TEXT, p_limit INT DEFAULT 100)
RETURNS TABLE (claim_id UUID, name TEXT, email TEXT, event_title TEXT)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, extensions AS $$
DECLARE v_ev zuntra_events%ROWTYPE;
BEGIN
    SELECT * INTO v_ev FROM zuntra_events WHERE id = p_event_id;
    IF NOT FOUND THEN RAISE EXCEPTION 'Event not found.'; END IF;
    PERFORM zuntra_require_workspace(p_token, v_ev.org_id, 'admin');
    INSERT INTO zuntra_card_claims (registration_id, card_id, email)
    SELECT r.id, r.card_id, r.email FROM zuntra_registrations r
     WHERE r.event_id = p_event_id AND r.card_id IS NOT NULL
    ON CONFLICT (registration_id) DO NOTHING;
    RETURN QUERY
    SELECT c.id, r.name, c.email, v_ev.title
      FROM zuntra_card_claims c JOIN zuntra_registrations r ON r.id = c.registration_id
     WHERE r.event_id = p_event_id AND c.status = 'pending' AND c.sent_at IS NULL
     ORDER BY c.created_at LIMIT LEAST(GREATEST(p_limit, 1), 200);
END;
$$;

CREATE OR REPLACE FUNCTION zuntra_card_claim_status(p_token TEXT, p_event_id TEXT)
RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, extensions AS $$
DECLARE v_org TEXT;
BEGIN
    SELECT org_id INTO v_org FROM zuntra_events WHERE id = p_event_id;
    IF v_org IS NULL THEN RAISE EXCEPTION 'Event not found.'; END IF;
    PERFORM zuntra_require_workspace(p_token, v_org, 'member');
    RETURN jsonb_build_object(
        'with_card', (SELECT count(*) FROM zuntra_registrations WHERE event_id = p_event_id AND card_id IS NOT NULL),
        'unsent',    (SELECT count(*) FROM zuntra_registrations r WHERE r.event_id = p_event_id AND r.card_id IS NOT NULL
                       AND NOT EXISTS (SELECT 1 FROM zuntra_card_claims c WHERE c.registration_id = r.id AND c.sent_at IS NOT NULL)),
        'sent',      (SELECT count(*) FROM zuntra_card_claims c JOIN zuntra_registrations r ON r.id = c.registration_id WHERE r.event_id = p_event_id AND c.status = 'pending' AND c.sent_at IS NOT NULL),
        'claimed',   (SELECT count(*) FROM zuntra_card_claims c JOIN zuntra_registrations r ON r.id = c.registration_id WHERE r.event_id = p_event_id AND c.status = 'claimed'));
END;
$$;

-- Edge function only: store the hash of a freshly minted token (90 days, one use). Re-sending replaces the old link.
CREATE OR REPLACE FUNCTION zuntra_set_claim_token(p_claim_id UUID, p_raw_token TEXT)
RETURNS VOID
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, extensions AS $$
BEGIN
    IF length(coalesce(p_raw_token, '')) < 32 THEN RAISE EXCEPTION 'Token too short.'; END IF;
    UPDATE zuntra_card_claims SET token_hash = encode(extensions.digest(p_raw_token, 'sha256'), 'hex'),
           expires_at = now() + INTERVAL '90 days', otp_hash = NULL, grant_hash = NULL, otp_attempts = 0
     WHERE id = p_claim_id AND status = 'pending';
    IF NOT FOUND THEN RAISE EXCEPTION 'Claim not found.'; END IF;
END;
$$;

-- Edge function only: called after the email was really accepted by the mail provider, so a failed send is retried, not lost.
CREATE OR REPLACE FUNCTION zuntra_mark_claim_sent(p_claim_id UUID)
RETURNS VOID
LANGUAGE sql SECURITY DEFINER SET search_path = public, extensions AS $$
    UPDATE zuntra_card_claims SET sent_at = now() WHERE id = p_claim_id AND status = 'pending';
$$;

-- Public: what the link is for (no secrets), so the page can say "This card is for Ada at Acme".
CREATE OR REPLACE FUNCTION zuntra_claim_preview(p_token TEXT)
RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, extensions AS $$
DECLARE
    c zuntra_card_claims;
    v_card zuntra_cards;
    v_event TEXT;
BEGIN
    c := zuntra_find_claim(p_token);
    IF c.id IS NULL THEN RAISE EXCEPTION 'This link is no longer valid.'; END IF;
    SELECT * INTO v_card FROM zuntra_cards WHERE id = c.card_id;
    SELECT e.title INTO v_event FROM zuntra_registrations r JOIN zuntra_events e ON e.id = r.event_id WHERE r.id = c.registration_id;
    RETURN jsonb_build_object('name', v_card.name, 'role', v_card.title, 'company', v_card.meta->>'company_name', 'event', v_event,
        'slug', v_card.slug, 'email_hint', left(c.email, 1) || '***@' || split_part(c.email, '@', 2));
END;
$$;

-- Edge function only: mint a 6 digit code for the mailbox on file. Throttled: one a minute, five a day.
CREATE OR REPLACE FUNCTION zuntra_claim_issue_otp(p_token TEXT)
RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, extensions AS $$
DECLARE
    c zuntra_card_claims;
    v_otp TEXT;
BEGIN
    c := zuntra_find_claim(p_token);
    IF c.id IS NULL THEN RAISE EXCEPTION 'This link is no longer valid.'; END IF;
    IF c.last_otp_at IS NOT NULL AND c.last_otp_at > now() - INTERVAL '1 minute' THEN RAISE EXCEPTION 'Please wait a minute before asking for another code.'; END IF;
    IF c.otp_window_start IS NULL OR c.otp_window_start < now() - INTERVAL '24 hours' THEN
        c.otp_window_start := now(); c.otp_sends := 0;
    END IF;
    IF c.otp_sends >= 5 THEN RAISE EXCEPTION 'Too many codes requested. Try again tomorrow.'; END IF;
    v_otp := lpad((abs(('x' || encode(extensions.gen_random_bytes(4), 'hex'))::bit(32)::bigint) % 1000000)::text, 6, '0');
    UPDATE zuntra_card_claims SET otp_hash = encode(extensions.digest(v_otp || c.id::text, 'sha256'), 'hex'),
           otp_expires_at = now() + INTERVAL '10 minutes', otp_attempts = 0, otp_sends = c.otp_sends + 1,
           otp_window_start = c.otp_window_start, last_otp_at = now(), grant_hash = NULL
     WHERE id = c.id;
    RETURN jsonb_build_object('email', c.email, 'otp', v_otp, 'name', (SELECT name FROM zuntra_cards WHERE id = c.card_id));
END;
$$;

-- Public: check the code. A wrong code is an answer, not an error, so the try counter is saved.
CREATE OR REPLACE FUNCTION zuntra_claim_verify_otp(p_token TEXT, p_otp TEXT)
RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, extensions AS $$
DECLARE
    c zuntra_card_claims;
    v_grant TEXT;
BEGIN
    c := zuntra_find_claim(p_token);
    IF c.id IS NULL THEN RAISE EXCEPTION 'This link is no longer valid.'; END IF;
    IF c.otp_hash IS NULL OR c.otp_expires_at < now() THEN
        RETURN jsonb_build_object('ok', false, 'message', 'That code has expired. Ask for a new one.', 'attempts_left', 0);
    END IF;
    IF c.otp_attempts >= 5 THEN
        RETURN jsonb_build_object('ok', false, 'message', 'Too many wrong tries. Ask for a new code.', 'attempts_left', 0);
    END IF;
    IF encode(extensions.digest(trim(coalesce(p_otp, '')) || c.id::text, 'sha256'), 'hex') <> c.otp_hash THEN
        UPDATE zuntra_card_claims SET otp_attempts = otp_attempts + 1 WHERE id = c.id;
        RETURN jsonb_build_object('ok', false, 'message', 'That code is not right.', 'attempts_left', GREATEST(4 - c.otp_attempts, 0));
    END IF;
    v_grant := encode(extensions.gen_random_bytes(16), 'hex');
    UPDATE zuntra_card_claims SET otp_hash = NULL, otp_attempts = 0, grant_hash = encode(extensions.digest(v_grant, 'sha256'), 'hex'),
           grant_expires_at = now() + INTERVAL '15 minutes' WHERE id = c.id;
    RETURN jsonb_build_object('ok', true, 'grant', v_grant);
END;
$$;

-- Public (needs a signed-in session): finish the claim. The account must use the same email the card was sent to.
CREATE OR REPLACE FUNCTION zuntra_claim_complete(p_token TEXT, p_grant TEXT, p_session TEXT)
RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, extensions AS $$
DECLARE
    c zuntra_card_claims;
    v_uid UUID;
    v_email TEXT;
    v_name TEXT;
    v_ws TEXT;
    v_slug TEXT;
BEGIN
    c := zuntra_find_claim(p_token);
    IF c.id IS NULL THEN RAISE EXCEPTION 'This link is no longer valid.'; END IF;
    IF c.grant_hash IS NULL OR c.grant_expires_at < now()
       OR c.grant_hash <> encode(extensions.digest(coalesce(p_grant, ''), 'sha256'), 'hex') THEN
        RAISE EXCEPTION 'Confirm your email with the code first.';
    END IF;
    v_uid := zuntra_require_user(p_session);
    SELECT lower(email), full_name INTO v_email, v_name FROM zuntra_user_accounts WHERE id = v_uid;
    IF v_email IS DISTINCT FROM lower(c.email) THEN RAISE EXCEPTION 'Sign in with the email address this card was sent to.'; END IF;

    SELECT w.id INTO v_ws FROM zuntra_workspaces w JOIN zuntra_workspace_members m ON m.workspace_id = w.id
     WHERE m.user_id = v_uid AND m.role = 'owner' AND m.status = 'active' ORDER BY w.created_at LIMIT 1;
    IF v_ws IS NULL THEN
        v_ws := gen_random_uuid()::text;
        INSERT INTO zuntra_workspaces (id, zuntra_owner_id, name, slug, purpose, primary_color, secondary_color, default_theme)
        VALUES (v_ws, v_uid, COALESCE(NULLIF(trim(v_name), ''), 'My cards'), 'cards-' || substr(md5(random()::text), 1, 8), 'individual', '#d6f279', '#60794c', 'ivory');
        INSERT INTO zuntra_workspace_members (workspace_id, user_id, email, role, status) VALUES (v_ws, v_uid, v_email, 'owner', 'active');
    END IF;

    UPDATE zuntra_cards SET org_id = v_ws, updated_at = now() WHERE id = c.card_id RETURNING slug INTO v_slug;
    IF v_slug IS NULL THEN RAISE EXCEPTION 'This card no longer exists.'; END IF;
    UPDATE zuntra_card_claims SET status = 'claimed', claimed_by = v_uid, claimed_at = now(),
           token_hash = NULL, otp_hash = NULL, grant_hash = NULL WHERE id = c.id;
    RETURN jsonb_build_object('card_id', c.card_id, 'slug', v_slug, 'workspace_id', v_ws);
END;
$$;

DO $$
DECLARE f TEXT;
BEGIN
    FOREACH f IN ARRAY ARRAY[
        'zuntra_prepare_card_claims(TEXT,TEXT,INT)', 'zuntra_card_claim_status(TEXT,TEXT)',
        'zuntra_claim_preview(TEXT)', 'zuntra_claim_verify_otp(TEXT,TEXT)', 'zuntra_claim_complete(TEXT,TEXT,TEXT)'
    ] LOOP
        EXECUTE format('REVOKE ALL ON FUNCTION %s FROM PUBLIC', f);
        EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO anon, authenticated', f);
    END LOOP;
    -- Secrets are minted only by the edge function (service role). A browser can never call these.
    FOREACH f IN ARRAY ARRAY['zuntra_set_claim_token(UUID,TEXT)', 'zuntra_mark_claim_sent(UUID)', 'zuntra_claim_issue_otp(TEXT)', 'zuntra_find_claim(TEXT)'] LOOP
        EXECUTE format('REVOKE ALL ON FUNCTION %s FROM PUBLIC', f);
        EXECUTE format('REVOKE ALL ON FUNCTION %s FROM anon, authenticated', f);
    END LOOP;
    GRANT EXECUTE ON FUNCTION zuntra_set_claim_token(UUID, TEXT) TO service_role;
    GRANT EXECUTE ON FUNCTION zuntra_mark_claim_sent(UUID) TO service_role;
    GRANT EXECUTE ON FUNCTION zuntra_claim_issue_otp(TEXT) TO service_role;
END $$;
