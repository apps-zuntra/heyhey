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
