-- Event check-in: say who was already checked in and when, so door staff can tell a re-scan from a stranger
-- using someone else's pass. Behaviour is otherwise unchanged (still one check-in per pass, still staff only).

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
BEGIN
    SELECT * INTO v_ev FROM zuntra_events WHERE zuntra_events.id = zuntra_check_in.event_id LIMIT 1;
    IF NOT FOUND THEN RAISE EXCEPTION 'Event not found.'; END IF;
    PERFORM zuntra_require_workspace(p_token, v_ev.org_id, 'member');
    IF v_ticket = '' OR length(v_ticket) > 254 THEN RAISE EXCEPTION 'Ticket not found.'; END IF;

    SELECT * INTO r FROM zuntra_registrations
     WHERE zuntra_registrations.event_id = zuntra_check_in.event_id
       AND (lower(ticket_code) = lower(v_ticket) OR lower(email) = lower(v_ticket))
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
-- Bring an attendee list from anywhere (Eventbrite, Luma, a spreadsheet) into an event, so passes, badges, check-in and
-- the attendance report all work for people who never used our registration page. Admin only: it ignores the public
-- form's capacity limit on purpose, because the list is the source of truth.
-- p_rows: [{"name":"Ada","email":"ada@x.com","company":"Acme","ticket_type":"vip"}, ...] (up to 2000)

CREATE OR REPLACE FUNCTION zuntra_import_registrations(p_token TEXT, p_event_id TEXT, p_rows JSONB)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
    v_ev      zuntra_events%ROWTYPE;
    v_row     JSONB;
    v_idx     INT := 0;
    v_name    TEXT;
    v_email   TEXT;
    v_company TEXT;
    v_type    TEXT;
    v_code    TEXT;
    v_added   INT := 0;
    v_skipped INT := 0;
    v_invalid JSONB := '[]'::jsonb;
    v_count   INT;
BEGIN
    SELECT * INTO v_ev FROM zuntra_events WHERE id = p_event_id;
    IF NOT FOUND THEN RAISE EXCEPTION 'Event not found.'; END IF;
    PERFORM zuntra_require_workspace(p_token, v_ev.org_id, 'admin');
    IF p_rows IS NULL OR jsonb_typeof(p_rows) <> 'array' THEN RAISE EXCEPTION 'Send the attendees as a list.'; END IF;
    IF jsonb_array_length(p_rows) = 0 THEN RAISE EXCEPTION 'The list is empty.'; END IF;
    IF jsonb_array_length(p_rows) > 2000 THEN RAISE EXCEPTION 'Import up to 2000 attendees at a time.'; END IF;

    FOR v_row IN SELECT * FROM jsonb_array_elements(p_rows) LOOP
        v_idx := v_idx + 1;
        v_name    := left(trim(coalesce(v_row->>'name', '')), 120);
        v_email   := lower(trim(coalesce(v_row->>'email', '')));
        v_company := left(trim(coalesce(v_row->>'company', '')), 120);
        v_type    := left(lower(trim(coalesce(NULLIF(v_row->>'ticket_type', ''), 'general'))), 50);

        IF v_name = '' OR length(v_email) < 3 OR length(v_email) > 254 OR v_email !~ '^[^\s@]+@[^\s@]+\.[^\s@]+$' THEN
            IF jsonb_array_length(v_invalid) < 20 THEN
                v_invalid := v_invalid || jsonb_build_object('row', v_idx, 'reason', CASE WHEN v_name = '' THEN 'Missing name' ELSE 'Invalid email' END);
            END IF;
            v_skipped := v_skipped + 1;
            CONTINUE;
        END IF;

        LOOP
            v_code := upper(substring(encode(extensions.gen_random_bytes(4), 'hex'), 1, 8));
            EXIT WHEN NOT EXISTS (SELECT 1 FROM zuntra_registrations WHERE ticket_code = v_code);
        END LOOP;

        INSERT INTO zuntra_registrations (event_id, ticket_code, name, email, company, ticket_type)
        VALUES (p_event_id, v_code, v_name, v_email, v_company, v_type)
        ON CONFLICT (event_id, email) DO NOTHING;
        GET DIAGNOSTICS v_count = ROW_COUNT;
        IF v_count = 1 THEN v_added := v_added + 1; ELSE v_skipped := v_skipped + 1; END IF;
    END LOOP;

    RETURN jsonb_build_object('added', v_added, 'skipped', v_skipped, 'invalid', v_invalid);
END;
$$;
REVOKE ALL ON FUNCTION zuntra_import_registrations(TEXT, TEXT, JSONB) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION zuntra_import_registrations(TEXT, TEXT, JSONB) TO anon, authenticated;
-- Blinq-style event badges: every attendee gets a digital card, the printed badge carries ONE QR that opens it, and the
-- same QR works at the door (staff scan it, we find the attendee through the card). The card shows only name, role,
-- company and event details. The admission code and the attendee's email are never put on the public card.

ALTER TABLE zuntra_registrations ADD COLUMN IF NOT EXISTS card_id TEXT REFERENCES zuntra_cards(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS idx_zuntra_registrations_card ON zuntra_registrations(card_id) WHERE card_id IS NOT NULL;

CREATE OR REPLACE FUNCTION zuntra_create_event_cards(p_token TEXT, p_event_id TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
    v_ev      zuntra_events%ROWTYPE;
    r         zuntra_registrations%ROWTYPE;
    v_base    TEXT;
    v_slug    TEXT;
    v_id      TEXT;
    v_created INT := 0;
    v_total   INT;
    v_dates   TEXT;
BEGIN
    SELECT * INTO v_ev FROM zuntra_events WHERE id = p_event_id;
    IF NOT FOUND THEN RAISE EXCEPTION 'Event not found.'; END IF;
    PERFORM zuntra_require_workspace(p_token, v_ev.org_id, 'admin');
    v_dates := CASE WHEN v_ev.start_at IS NULL THEN '' ELSE to_char(v_ev.start_at AT TIME ZONE 'UTC', 'Mon DD, YYYY') END;

    FOR r IN SELECT * FROM zuntra_registrations WHERE event_id = p_event_id AND card_id IS NULL ORDER BY created_at LIMIT 2000 LOOP
        v_base := left(trim(both '-' from regexp_replace(lower(r.name), '[^a-z0-9]+', '-', 'g')), 30);
        IF v_base = '' THEN v_base := 'guest'; END IF;
        LOOP
            v_slug := v_base || '-' || substr(encode(extensions.gen_random_bytes(3), 'hex'), 1, 5);
            EXIT WHEN NOT EXISTS (SELECT 1 FROM zuntra_cards WHERE slug = v_slug);
        END LOOP;
        v_id := gen_random_uuid()::text;
        INSERT INTO zuntra_cards (id, org_id, slug, template_id, is_active, name, title, department, bio, avatar_url, cover_url, theme, channels, meta)
        VALUES (v_id, v_ev.org_id, v_slug, 'event_pass', true, r.name, initcap(r.ticket_type), '', '', '', '', 'obsidian', '[]'::jsonb,
                jsonb_build_object('card_type', 'event_pass', 'company_name', r.company,
                                   'event_details', jsonb_build_object('event_name', v_ev.title, 'pass_role', initcap(r.ticket_type),
                                                                       'event_dates', v_dates, 'venue', v_ev.venue)));
        UPDATE zuntra_registrations SET card_id = v_id WHERE id = r.id;
        v_created := v_created + 1;
    END LOOP;
    SELECT count(*) INTO v_total FROM zuntra_registrations WHERE event_id = p_event_id;
    RETURN jsonb_build_object('created', v_created, 'total', v_total);
END;
$$;
REVOKE ALL ON FUNCTION zuntra_create_event_cards(TEXT, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION zuntra_create_event_cards(TEXT, TEXT) TO anon, authenticated;

-- What the badge printer needs: who, and the slug of their card.
CREATE OR REPLACE FUNCTION zuntra_event_badges(p_token TEXT, p_event_id TEXT)
RETURNS TABLE (registration_id TEXT, name TEXT, company TEXT, ticket_type TEXT, slug TEXT)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE v_org TEXT;
BEGIN
    SELECT org_id INTO v_org FROM zuntra_events WHERE id = p_event_id;
    IF v_org IS NULL THEN RAISE EXCEPTION 'Event not found.'; END IF;
    PERFORM zuntra_require_workspace(p_token, v_org, 'member');
    RETURN QUERY
    SELECT r.id, r.name, r.company, r.ticket_type, c.slug
      FROM zuntra_registrations r JOIN zuntra_cards c ON c.id = r.card_id
     WHERE r.event_id = p_event_id ORDER BY r.name;
END;
$$;
REVOKE ALL ON FUNCTION zuntra_event_badges(TEXT, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION zuntra_event_badges(TEXT, TEXT) TO anon, authenticated;

-- Door check-in also accepts "card:<slug>", what a scan of the badge QR becomes. Only cards of this event's workspace match.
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
            OR (v_slug <> '' AND card_id = (SELECT c.id FROM zuntra_cards c WHERE c.slug = v_slug AND c.org_id = v_ev.org_id)))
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
-- Persist email-signature settings per card. Tables remain closed to the Data API;
-- callers must use the token-authorized RPCs below.

CREATE TABLE IF NOT EXISTS public.zuntra_signatures (
    card_id    TEXT PRIMARY KEY REFERENCES public.zuntra_cards(id) ON DELETE CASCADE,
    org_id     TEXT NOT NULL REFERENCES public.zuntra_workspaces(id) ON DELETE CASCADE,
    settings   JSONB NOT NULL DEFAULT '{}'::jsonb,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_zuntra_signatures_org ON public.zuntra_signatures(org_id);
ALTER TABLE public.zuntra_signatures ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.zuntra_signatures FROM PUBLIC, anon, authenticated;

CREATE TABLE IF NOT EXISTS public.zuntra_team_signatures (
    org_id     TEXT PRIMARY KEY REFERENCES public.zuntra_workspaces(id) ON DELETE CASCADE,
    settings   JSONB NOT NULL DEFAULT '{}'::jsonb,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.zuntra_team_signatures ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.zuntra_team_signatures FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.zuntra_validate_signature_settings(p_settings JSONB)
RETURNS JSONB
LANGUAGE plpgsql
IMMUTABLE
SET search_path = public, extensions
AS $$
DECLARE
    v_key TEXT;
    v_value JSONB;
    v_text TEXT;
BEGIN
    IF p_settings IS NULL OR jsonb_typeof(p_settings) <> 'object' THEN
        RAISE EXCEPTION 'Signature settings must be an object.';
    END IF;
    IF octet_length(convert_to(p_settings::text, 'UTF8')) >= 8192 THEN
        RAISE EXCEPTION 'Signature settings must be smaller than 8 KB.';
    END IF;

    SELECT key INTO v_key
      FROM jsonb_object_keys(p_settings) AS key
     WHERE key <> ALL (ARRAY[
       'sigStyle','signatureSize','font','pickedAccent','visibleFields',
       'saveLabel','includePromoBanner','promoText','promoUrl','promoBgColor',
       'campaignImageUrl','campaignLinkUrl','campaignAltText','campaignStartDate','campaignEndDate'
     ]::TEXT[])
     LIMIT 1;
    IF v_key IS NOT NULL THEN
        RAISE EXCEPTION 'Unknown signature setting: %', v_key;
    END IF;

    IF p_settings ? 'sigStyle' AND p_settings->>'sigStyle' NOT IN ('executive_banner','modern_compact','promo_strip') THEN
        RAISE EXCEPTION 'Choose a valid signature layout.';
    END IF;
    IF p_settings ? 'signatureSize' AND p_settings->>'signatureSize' NOT IN ('small','medium','large') THEN
        RAISE EXCEPTION 'Choose a valid signature size.';
    END IF;
    IF p_settings ? 'font' AND p_settings->>'font' NOT IN ('Arial','Georgia','Trebuchet MS') THEN
        RAISE EXCEPTION 'Choose a valid signature font.';
    END IF;

    FOREACH v_key IN ARRAY ARRAY['pickedAccent','promoBgColor'] LOOP
        IF p_settings ? v_key THEN
            v_text := p_settings->>v_key;
            IF v_text <> '' AND v_text !~ '^#[0-9A-Fa-f]{6}$' THEN
                RAISE EXCEPTION '% must be a six-digit hex colour.', v_key;
            END IF;
        END IF;
    END LOOP;

    FOREACH v_key IN ARRAY ARRAY['promoUrl','campaignImageUrl','campaignLinkUrl'] LOOP
      IF p_settings ? v_key THEN
        v_text := trim(p_settings->>v_key);
        IF v_text <> '' AND v_text !~ '^https://[^[:space:]]+$' THEN
            RAISE EXCEPTION 'Signature links must use https.';
        END IF;
      END IF;
    END LOOP;

    IF p_settings ? 'visibleFields' THEN
        IF jsonb_typeof(p_settings->'visibleFields') <> 'object' THEN
            RAISE EXCEPTION 'Visible fields must be an object.';
        END IF;
        FOR v_key, v_value IN SELECT key, value FROM jsonb_each(p_settings->'visibleFields') LOOP
            IF v_key <> ALL (ARRAY['phone','email','website','location','linkedin','instagram','whatsapp','calendar']::TEXT[]) THEN
                RAISE EXCEPTION 'Unknown signature field: %', v_key;
            END IF;
            IF jsonb_typeof(v_value) <> 'boolean' THEN
                RAISE EXCEPTION 'Signature field choices must be true or false.';
            END IF;
        END LOOP;
    END IF;

    IF p_settings ? 'includePromoBanner' AND jsonb_typeof(p_settings->'includePromoBanner') <> 'boolean' THEN
        RAISE EXCEPTION 'Banner visibility must be true or false.';
    END IF;
    IF length(COALESCE(p_settings->>'saveLabel','')) > 40 THEN RAISE EXCEPTION 'Button label is too long.'; END IF;
    IF length(COALESCE(p_settings->>'promoText','')) > 120 THEN RAISE EXCEPTION 'Banner text is too long.'; END IF;
    IF length(COALESCE(p_settings->>'campaignAltText','')) > 160 THEN RAISE EXCEPTION 'Campaign image description is too long.'; END IF;
    IF length(COALESCE(p_settings->>'campaignImageUrl','')) > 500 OR length(COALESCE(p_settings->>'campaignLinkUrl','')) > 500 THEN RAISE EXCEPTION 'Campaign URL is too long.'; END IF;
    FOREACH v_key IN ARRAY ARRAY['campaignStartDate','campaignEndDate'] LOOP
      IF p_settings ? v_key THEN
        v_text := p_settings->>v_key;
        IF v_text <> '' THEN
          IF v_text !~ '^\d{4}-\d{2}-\d{2}$' THEN
            RAISE EXCEPTION 'Campaign dates must use YYYY-MM-DD.';
          END IF;
          BEGIN
            IF to_char(v_text::DATE, 'YYYY-MM-DD') <> v_text THEN
              RAISE EXCEPTION 'Campaign dates must use YYYY-MM-DD.';
            END IF;
          EXCEPTION
            WHEN datetime_field_overflow OR invalid_datetime_format THEN
              RAISE EXCEPTION 'Campaign dates must use YYYY-MM-DD.';
          END;
        END IF;
      END IF;
    END LOOP;
    IF NULLIF(p_settings->>'campaignStartDate','') IS NOT NULL AND NULLIF(p_settings->>'campaignEndDate','') IS NOT NULL
       AND (p_settings->>'campaignEndDate') < (p_settings->>'campaignStartDate') THEN
      RAISE EXCEPTION 'Campaign end date must be on or after the start date.';
    END IF;

    RETURN p_settings;
END;
$$;

CREATE OR REPLACE FUNCTION public.zuntra_validate_team_signature(p_template JSONB)
RETURNS JSONB
LANGUAGE plpgsql
IMMUTABLE
SET search_path = public, extensions
AS $$
DECLARE
    v_key TEXT;
    v_item JSONB;
    v_group TEXT;
    v_allowed JSONB := '[]'::jsonb;
BEGIN
    IF p_template IS NULL OR jsonb_typeof(p_template) <> 'object' THEN
        RAISE EXCEPTION 'Team signature template must be an object.';
    END IF;
    IF octet_length(convert_to(p_template::text, 'UTF8')) >= 8192 THEN
        RAISE EXCEPTION 'Team signature template must be smaller than 8 KB.';
    END IF;
    SELECT key INTO v_key FROM jsonb_object_keys(p_template) AS key
     WHERE key <> ALL (ARRAY['enabled','settings','allowedOverrides']::TEXT[]) LIMIT 1;
    IF v_key IS NOT NULL THEN RAISE EXCEPTION 'Unknown team signature setting: %', v_key; END IF;
    IF p_template ? 'enabled' AND jsonb_typeof(p_template->'enabled') <> 'boolean' THEN
        RAISE EXCEPTION 'Team signature status must be true or false.';
    END IF;
    IF p_template ? 'allowedOverrides' AND jsonb_typeof(p_template->'allowedOverrides') <> 'array' THEN
        RAISE EXCEPTION 'Allowed signature overrides must be a list.';
    END IF;
    FOR v_item IN SELECT value FROM jsonb_array_elements(COALESCE(p_template->'allowedOverrides', '[]'::jsonb)) LOOP
        IF jsonb_typeof(v_item) <> 'string' THEN RAISE EXCEPTION 'Choose valid signature override groups.'; END IF;
        v_group := v_item #>> '{}';
        IF v_group NOT IN ('layout','brand','fields','button','campaign') THEN
            RAISE EXCEPTION 'Unknown signature override group: %', v_group;
        END IF;
        IF NOT v_allowed ? v_group THEN v_allowed := v_allowed || jsonb_build_array(v_group); END IF;
    END LOOP;
    RETURN jsonb_build_object(
      'enabled', COALESCE((p_template->>'enabled')::boolean, false),
      'settings', public.zuntra_validate_signature_settings(COALESCE(p_template->'settings', '{}'::jsonb)),
      'allowedOverrides', v_allowed
    );
END;
$$;

CREATE OR REPLACE FUNCTION public.zuntra_get_signature(p_token TEXT, p_card_id TEXT)
RETURNS JSONB
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
    v_org_id TEXT;
    v_settings JSONB;
BEGIN
    SELECT org_id INTO v_org_id FROM public.zuntra_cards WHERE id = p_card_id;
    IF v_org_id IS NULL THEN RAISE EXCEPTION 'Card not found or access denied.' USING ERRCODE = '42501'; END IF;
    PERFORM public.zuntra_require_workspace(p_token, v_org_id, 'member');
    SELECT settings INTO v_settings FROM public.zuntra_signatures WHERE card_id = p_card_id AND org_id = v_org_id;
    RETURN v_settings;
END;
$$;

CREATE OR REPLACE FUNCTION public.zuntra_save_signature(p_token TEXT, p_card_id TEXT, p_settings JSONB)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
    v_org_id TEXT;
    v_clean JSONB;
BEGIN
    SELECT org_id INTO v_org_id FROM public.zuntra_cards WHERE id = p_card_id;
    IF v_org_id IS NULL THEN RAISE EXCEPTION 'Card not found or access denied.' USING ERRCODE = '42501'; END IF;
    PERFORM public.zuntra_require_workspace(p_token, v_org_id, 'member');
    v_clean := public.zuntra_validate_signature_settings(p_settings);
    INSERT INTO public.zuntra_signatures(card_id, org_id, settings, updated_at)
    VALUES (p_card_id, v_org_id, v_clean, now())
    ON CONFLICT (card_id) DO UPDATE
      SET org_id = EXCLUDED.org_id, settings = EXCLUDED.settings, updated_at = now();
    RETURN v_clean;
END;
$$;

CREATE OR REPLACE FUNCTION public.zuntra_get_team_signature(p_token TEXT, p_org_id TEXT)
RETURNS JSONB
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE v_template JSONB;
BEGIN
    PERFORM public.zuntra_require_workspace(p_token, p_org_id, 'member');
    SELECT settings INTO v_template FROM public.zuntra_team_signatures WHERE org_id = p_org_id;
    RETURN v_template;
END;
$$;

CREATE OR REPLACE FUNCTION public.zuntra_save_team_signature(p_token TEXT, p_org_id TEXT, p_template JSONB)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE v_clean JSONB;
BEGIN
    PERFORM public.zuntra_require_workspace(p_token, p_org_id, 'admin');
    v_clean := public.zuntra_validate_team_signature(p_template);
    INSERT INTO public.zuntra_team_signatures(org_id, settings, updated_at)
    VALUES (p_org_id, v_clean, now())
    ON CONFLICT (org_id) DO UPDATE SET settings = EXCLUDED.settings, updated_at = now();
    RETURN v_clean;
END;
$$;

REVOKE ALL ON FUNCTION public.zuntra_validate_signature_settings(JSONB) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.zuntra_validate_team_signature(JSONB) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.zuntra_get_signature(TEXT, TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.zuntra_save_signature(TEXT, TEXT, JSONB) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.zuntra_get_team_signature(TEXT, TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.zuntra_save_team_signature(TEXT, TEXT, JSONB) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.zuntra_get_signature(TEXT, TEXT) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.zuntra_save_signature(TEXT, TEXT, JSONB) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.zuntra_get_team_signature(TEXT, TEXT) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.zuntra_save_team_signature(TEXT, TEXT, JSONB) TO anon, authenticated;
