-- SUPERSEDED: This repair proposal is superseded by 20260926_full_setup_custom_auth.sql.
-- Retained for reference and legacy test compatibility.
-- REVIEWED LOCAL REPAIR PROPOSAL, NOT APPLIED TO A LIVE DATABASE.
-- Applies ONLY to the custom-auth schema in 20260926_full_setup_custom_auth.sql.
-- Inspect deployed definitions and take a backup before applying through an authorized connection.
-- No table drops, account migrations or data resets. Transaction rolls back on any mismatch/error.
BEGIN;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='zuntra_workspaces' AND column_name='zuntra_owner_id') THEN
    RAISE EXCEPTION 'Wrong schema: custom-auth ownership column missing';
  END IF;
END $$;
CREATE OR REPLACE FUNCTION zuntra_list_cards(p_token TEXT, p_org_id TEXT)
RETURNS SETOF zuntra_cards
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM public.zuntra_workspaces w WHERE w.id=p_org_id AND w.zuntra_owner_id=public.zuntra_require_user(p_token)) THEN RAISE EXCEPTION 'Workspace not found or access denied.' USING ERRCODE='42501'; END IF;
    PERFORM zuntra_require_user(p_token);
    RETURN QUERY SELECT * FROM zuntra_cards WHERE org_id = p_org_id ORDER BY created_at;
END;
$$;

CREATE OR REPLACE FUNCTION zuntra_update_card(p_token TEXT, p_card_id TEXT, p_org_id TEXT, p_data JSONB)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM public.zuntra_workspaces w WHERE w.id=p_org_id AND w.zuntra_owner_id=public.zuntra_require_user(p_token)) THEN RAISE EXCEPTION 'Workspace not found or access denied.' USING ERRCODE='42501'; END IF;
    PERFORM zuntra_require_user(p_token);

    UPDATE zuntra_cards
       SET slug = COALESCE(p_data->>'slug', slug),
           template_id = COALESCE(p_data->>'template_id', template_id),
           is_active   = COALESCE((p_data->>'is_active')::boolean, is_active),
           name        = COALESCE(p_data->>'name',       name),
           title       = COALESCE(p_data->>'title',      title),
           department  = COALESCE(p_data->>'department', department),
           bio         = COALESCE(p_data->>'bio',        bio),
           avatar_url  = COALESCE(p_data->>'avatar_url', avatar_url),
           cover_url   = COALESCE(p_data->>'cover_url',  cover_url),
           theme       = COALESCE(p_data->>'theme',      theme),
           channels    = COALESCE(p_data->'channels',    channels),
           meta        = COALESCE(p_data->'meta',        meta),
           updated_at  = now()
     WHERE id = p_card_id AND org_id = p_org_id;

    IF NOT FOUND THEN RAISE EXCEPTION 'Card not found or access denied.'; END IF;
END;
$$;

CREATE OR REPLACE FUNCTION zuntra_delete_card(p_token TEXT, p_card_id TEXT, p_org_id TEXT)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM public.zuntra_workspaces w WHERE w.id=p_org_id AND w.zuntra_owner_id=public.zuntra_require_user(p_token)) THEN RAISE EXCEPTION 'Workspace not found or access denied.' USING ERRCODE='42501'; END IF;
    PERFORM zuntra_require_user(p_token);
    DELETE FROM zuntra_cards WHERE id = p_card_id AND org_id = p_org_id;
    IF NOT FOUND THEN RAISE EXCEPTION 'Card not found or access denied.'; END IF;
END;
$$;

CREATE OR REPLACE FUNCTION zuntra_list_departments(p_token TEXT, p_org_id TEXT)
RETURNS SETOF zuntra_departments
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM public.zuntra_workspaces w WHERE w.id=p_org_id AND w.zuntra_owner_id=public.zuntra_require_user(p_token)) THEN RAISE EXCEPTION 'Workspace not found or access denied.' USING ERRCODE='42501'; END IF;
    PERFORM zuntra_require_user(p_token);
    RETURN QUERY SELECT * FROM zuntra_departments WHERE org_id = p_org_id ORDER BY name;
END;
$$;

CREATE OR REPLACE FUNCTION zuntra_create_department(p_token TEXT, p_org_id TEXT, p_name TEXT)
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE v_id TEXT;
BEGIN
    IF NOT EXISTS (SELECT 1 FROM public.zuntra_workspaces w WHERE w.id=p_org_id AND w.zuntra_owner_id=public.zuntra_require_user(p_token)) THEN RAISE EXCEPTION 'Workspace not found or access denied.' USING ERRCODE='42501'; END IF;
    PERFORM zuntra_require_user(p_token);
    IF length(trim(p_name)) < 1 THEN RAISE EXCEPTION 'Department name is required.'; END IF;
    v_id := gen_random_uuid()::text;
    INSERT INTO zuntra_departments (id, org_id, name) VALUES (v_id, p_org_id, trim(p_name));
    RETURN v_id;
END;
$$;

CREATE OR REPLACE FUNCTION zuntra_delete_department(p_token TEXT, p_dept_id TEXT, p_org_id TEXT)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM public.zuntra_workspaces w WHERE w.id=p_org_id AND w.zuntra_owner_id=public.zuntra_require_user(p_token)) THEN RAISE EXCEPTION 'Workspace not found or access denied.' USING ERRCODE='42501'; END IF;
    PERFORM zuntra_require_user(p_token);
    UPDATE zuntra_cards SET meta = jsonb_set(meta, '{department_id}', '""'::jsonb), department = '' WHERE org_id=p_org_id AND meta->>'department_id'=p_dept_id;
    DELETE FROM zuntra_departments WHERE id = p_dept_id AND org_id = p_org_id;
    IF NOT FOUND THEN RAISE EXCEPTION 'Department not found.'; END IF;
END;
$$;

CREATE OR REPLACE FUNCTION zuntra_list_events(p_token TEXT, p_org_id TEXT)
RETURNS SETOF zuntra_events
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM public.zuntra_workspaces w WHERE w.id=p_org_id AND w.zuntra_owner_id=public.zuntra_require_user(p_token)) THEN RAISE EXCEPTION 'Workspace not found or access denied.' USING ERRCODE='42501'; END IF;
    PERFORM zuntra_require_user(p_token);
    RETURN QUERY SELECT * FROM zuntra_events WHERE org_id = p_org_id ORDER BY created_at DESC;
END;
$$;

CREATE OR REPLACE FUNCTION zuntra_create_event(p_token TEXT, p_org_id TEXT, p_data JSONB)
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE v_uid UUID; v_id TEXT; v_slug TEXT;
BEGIN
    IF NOT EXISTS (SELECT 1 FROM public.zuntra_workspaces w WHERE w.id=p_org_id AND w.zuntra_owner_id=public.zuntra_require_user(p_token)) THEN RAISE EXCEPTION 'Workspace not found or access denied.' USING ERRCODE='42501'; END IF;
    v_uid := zuntra_require_user(p_token);
    IF NOT EXISTS (SELECT 1 FROM zuntra_workspaces WHERE id = p_org_id AND zuntra_owner_id = v_uid) THEN
        RAISE EXCEPTION 'Workspace not found or access denied.';
    END IF;

    v_id   := COALESCE(p_data->>'id',   gen_random_uuid()::text);
    v_slug := COALESCE(p_data->>'slug', v_id);

    INSERT INTO zuntra_events (id, org_id, slug, title, description, venue, start_at, end_at, cover_url, is_public, meta)
    VALUES (
        v_id, p_org_id, v_slug,
        COALESCE(p_data->>'title',       ''),
        COALESCE(p_data->>'description', ''),
        COALESCE(p_data->>'venue',       ''),
        (p_data->>'start_at')::timestamptz,
        (p_data->>'end_at')::timestamptz,
        COALESCE(p_data->>'cover_url',   ''),
        COALESCE((p_data->>'is_public')::boolean, true),
        COALESCE(p_data->'meta', '{}'::jsonb)
    )
    ON CONFLICT (id) DO UPDATE SET
        title       = EXCLUDED.title,
        description = EXCLUDED.description,
        venue       = EXCLUDED.venue,
        start_at    = EXCLUDED.start_at,
        end_at      = EXCLUDED.end_at,
        cover_url   = EXCLUDED.cover_url,
        is_public   = EXCLUDED.is_public,
        meta        = EXCLUDED.meta,
        updated_at  = now()
    WHERE zuntra_events.org_id = p_org_id;
    IF NOT FOUND THEN RAISE EXCEPTION 'Event ID belongs to another company.' USING ERRCODE='42501'; END IF;

    RETURN v_id;
END;
$$;

CREATE OR REPLACE FUNCTION zuntra_get_event(p_token TEXT, p_event_id TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE v_e zuntra_events%ROWTYPE;
BEGIN
    IF NOT EXISTS (SELECT 1 FROM public.zuntra_events e JOIN public.zuntra_workspaces w ON w.id=e.org_id WHERE e.id=p_event_id AND w.zuntra_owner_id=public.zuntra_require_user(p_token)) THEN RAISE EXCEPTION 'Event not found or access denied.' USING ERRCODE='42501'; END IF;
    PERFORM zuntra_require_user(p_token);
    SELECT * INTO v_e FROM zuntra_events WHERE id = p_event_id LIMIT 1;
    IF NOT FOUND THEN RETURN NULL; END IF;
    RETURN to_jsonb(v_e);
END;
$$;

CREATE OR REPLACE FUNCTION zuntra_list_registrations(p_token TEXT, p_org_id TEXT, p_event_id TEXT DEFAULT NULL)
RETURNS SETOF zuntra_registrations
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM public.zuntra_workspaces w WHERE w.id=p_org_id AND w.zuntra_owner_id=public.zuntra_require_user(p_token)) THEN RAISE EXCEPTION 'Workspace not found or access denied.' USING ERRCODE='42501'; END IF;
    PERFORM zuntra_require_user(p_token);
    IF p_event_id IS NOT NULL THEN
        RETURN QUERY SELECT r.* FROM zuntra_registrations r
            JOIN zuntra_events e ON e.id = r.event_id
           WHERE e.org_id = p_org_id AND r.event_id = p_event_id
           ORDER BY r.created_at;
    ELSE
        RETURN QUERY SELECT r.* FROM zuntra_registrations r
            JOIN zuntra_events e ON e.id = r.event_id
           WHERE e.org_id = p_org_id
           ORDER BY r.created_at DESC;
    END IF;
END;
$$;

CREATE OR REPLACE FUNCTION zuntra_toggle_check_in(p_token TEXT, registration_id TEXT)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM public.zuntra_registrations r JOIN public.zuntra_events e ON e.id=r.event_id JOIN public.zuntra_workspaces w ON w.id=e.org_id WHERE r.id=registration_id AND w.zuntra_owner_id=public.zuntra_require_user(p_token)) THEN RAISE EXCEPTION 'Registration not found or access denied.' USING ERRCODE='42501'; END IF;
    PERFORM zuntra_require_user(p_token);
    UPDATE zuntra_registrations
       SET checked_in    = NOT checked_in,
           checked_in_at = CASE WHEN NOT checked_in THEN now() ELSE NULL END
     WHERE id = registration_id;
    IF NOT FOUND THEN RAISE EXCEPTION 'Registration not found.'; END IF;
END;
$$;

CREATE OR REPLACE FUNCTION zuntra_list_card_events(p_token TEXT, p_org_id TEXT)
RETURNS SETOF zuntra_card_events
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM public.zuntra_workspaces w WHERE w.id=p_org_id AND w.zuntra_owner_id=public.zuntra_require_user(p_token)) THEN RAISE EXCEPTION 'Workspace not found or access denied.' USING ERRCODE='42501'; END IF;
    PERFORM zuntra_require_user(p_token);
    RETURN QUERY SELECT ce.* FROM zuntra_card_events ce
        JOIN zuntra_cards c ON c.id = ce.card_id
       WHERE c.org_id = p_org_id
       ORDER BY ce.created_at DESC
       LIMIT 1000;
END;
$$;

CREATE OR REPLACE FUNCTION zuntra_list_leads(p_token TEXT, p_org_id TEXT)
RETURNS SETOF zuntra_leads
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM public.zuntra_workspaces w WHERE w.id=p_org_id AND w.zuntra_owner_id=public.zuntra_require_user(p_token)) THEN RAISE EXCEPTION 'Workspace not found or access denied.' USING ERRCODE='42501'; END IF;
    PERFORM zuntra_require_user(p_token);
    RETURN QUERY SELECT l.* FROM zuntra_leads l
        JOIN zuntra_cards c ON c.id = l.card_id
       WHERE c.org_id = p_org_id
       ORDER BY l.created_at DESC;
END;
$$;
COMMIT;
