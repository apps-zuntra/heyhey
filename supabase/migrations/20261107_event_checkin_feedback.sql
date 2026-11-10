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
