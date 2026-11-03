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
