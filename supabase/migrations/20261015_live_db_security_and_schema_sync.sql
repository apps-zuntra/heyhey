-- ==============================================================================
-- ZUNTRA DIGITAL CARDS — LIVE DATABASE SECURITY HARDENING & SCHEMA SYNC
-- Date: 2026-10-15
-- Run this in your Supabase SQL Editor:
-- https://supabase.com/dashboard/project/_/sql/new
--
-- SAFE TO RUN ON LIVE DATABASE:
-- 1. Preserves all existing user accounts, workspaces, cards, and events.
-- 2. Closes all legacy open RLS policies (USING true).
-- 3. Enforces strict DENY-ALL RLS on raw tables (all access through SECURITY DEFINER RPCs).
-- 4. Syncs missing workspace members table and backfills existing workspace owners.
-- 5. Hardens multi-workspace roles and token verification against session hijacking.
-- ==============================================================================

BEGIN;

-- ──────────────────────────────────────────────────────────────────────────────
-- 0. EXTENSIONS
-- ──────────────────────────────────────────────────────────────────────────────
CREATE EXTENSION IF NOT EXISTS pgcrypto SCHEMA extensions;

-- ──────────────────────────────────────────────────────────────────────────────
-- 1. CLEAN UP OBSOLETE / PERMISSIVE LEGACY POLICIES
-- ──────────────────────────────────────────────────────────────────────────────
DO $$
BEGIN
    -- Drop legacy policies on user_accounts if the table exists
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'user_accounts') THEN
        DROP POLICY IF EXISTS "Public select user_accounts" ON user_accounts;
        DROP POLICY IF EXISTS "Public insert user_accounts" ON user_accounts;
        DROP POLICY IF EXISTS "Public update user_accounts" ON user_accounts;
        ALTER TABLE user_accounts ENABLE ROW LEVEL SECURITY;
        DROP POLICY IF EXISTS "deny_all_user_accounts" ON user_accounts;
        CREATE POLICY "deny_all_user_accounts" ON user_accounts FOR ALL TO anon, authenticated USING (false) WITH CHECK (false);
    END IF;

    -- Drop legacy policies on profiles if the table exists
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'profiles') THEN
        DROP POLICY IF EXISTS "Public read profiles" ON profiles;
        DROP POLICY IF EXISTS "Public manage profiles" ON profiles;
        DROP POLICY IF EXISTS "Profiles are readable by authenticated and anon" ON profiles;
        DROP POLICY IF EXISTS "Users can edit own profile" ON profiles;
        ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
        DROP POLICY IF EXISTS "deny_all_profiles" ON profiles;
        CREATE POLICY "deny_all_profiles" ON profiles FOR ALL TO anon, authenticated USING (false) WITH CHECK (false);
    END IF;

    -- Drop legacy policies on organizations if the table exists
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'organizations') THEN
        DROP POLICY IF EXISTS "Public read organizations" ON organizations;
        DROP POLICY IF EXISTS "Public manage organizations" ON organizations;
        DROP POLICY IF EXISTS "Public can view organizations" ON organizations;
        DROP POLICY IF EXISTS "Admins can manage organizations" ON organizations;
        ALTER TABLE organizations ENABLE ROW LEVEL SECURITY;
        DROP POLICY IF EXISTS "deny_all_organizations" ON organizations;
        CREATE POLICY "deny_all_organizations" ON organizations FOR ALL TO anon, authenticated USING (false) WITH CHECK (false);
    END IF;

    -- Drop legacy policies on workspace_members if the table exists
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'workspace_members') THEN
        DROP POLICY IF EXISTS "Public read workspace members" ON workspace_members;
        DROP POLICY IF EXISTS "Public manage workspace members" ON workspace_members;
        DROP POLICY IF EXISTS "Members can view workspace rosters" ON workspace_members;
        DROP POLICY IF EXISTS "Owners and admins can manage members" ON workspace_members;
        ALTER TABLE workspace_members ENABLE ROW LEVEL SECURITY;
        DROP POLICY IF EXISTS "deny_all_workspace_members" ON workspace_members;
        CREATE POLICY "deny_all_workspace_members" ON workspace_members FOR ALL TO anon, authenticated USING (false) WITH CHECK (false);
    END IF;

    -- Drop legacy policies on employees if the table exists
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'employees') THEN
        DROP POLICY IF EXISTS "Public read employees" ON employees;
        DROP POLICY IF EXISTS "Public manage employees" ON employees;
        ALTER TABLE employees ENABLE ROW LEVEL SECURITY;
        DROP POLICY IF EXISTS "deny_all_employees" ON employees;
        CREATE POLICY "deny_all_employees" ON employees FOR ALL TO anon, authenticated USING (false) WITH CHECK (false);
    END IF;

    -- Drop legacy policies on departments if the table exists
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'departments') THEN
        DROP POLICY IF EXISTS "Public read departments" ON departments;
        DROP POLICY IF EXISTS "Public manage departments" ON departments;
        ALTER TABLE departments ENABLE ROW LEVEL SECURITY;
        DROP POLICY IF EXISTS "deny_all_departments" ON departments;
        CREATE POLICY "deny_all_departments" ON departments FOR ALL TO anon, authenticated USING (false) WITH CHECK (false);
    END IF;

    -- Drop legacy policies on leads if the table exists
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'leads') THEN
        DROP POLICY IF EXISTS "Public insert leads" ON leads;
        ALTER TABLE leads ENABLE ROW LEVEL SECURITY;
        DROP POLICY IF EXISTS "deny_all_leads" ON leads;
        CREATE POLICY "deny_all_leads" ON leads FOR ALL TO anon, authenticated USING (false) WITH CHECK (false);
    END IF;

    -- Drop legacy policies on card_events if the table exists
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'card_events') THEN
        DROP POLICY IF EXISTS "Public insert events" ON card_events;
        ALTER TABLE card_events ENABLE ROW LEVEL SECURITY;
        DROP POLICY IF EXISTS "deny_all_card_events" ON card_events;
        CREATE POLICY "deny_all_card_events" ON card_events FOR ALL TO anon, authenticated USING (false) WITH CHECK (false);
    END IF;
END $$;

-- ──────────────────────────────────────────────────────────────────────────────
-- 2. SCHEMA SYNC FOR PRODUCTION TABLES
-- ──────────────────────────────────────────────────────────────────────────────

-- Ensure recovery_hash column exists on zuntra_user_accounts
ALTER TABLE zuntra_user_accounts ADD COLUMN IF NOT EXISTS recovery_hash TEXT;

-- Ensure card_settings exists on zuntra_workspaces
ALTER TABLE zuntra_workspaces ADD COLUMN IF NOT EXISTS card_settings JSONB NOT NULL DEFAULT '{}';

-- Ensure zuntra_owner_id exists on zuntra_workspaces
ALTER TABLE zuntra_workspaces ADD COLUMN IF NOT EXISTS zuntra_owner_id UUID REFERENCES zuntra_user_accounts(id) ON DELETE SET NULL;

-- Create zuntra_workspace_members table if not exists
CREATE TABLE IF NOT EXISTS zuntra_workspace_members (
    id           TEXT        PRIMARY KEY DEFAULT gen_random_uuid()::text,
    workspace_id TEXT        NOT NULL REFERENCES zuntra_workspaces(id) ON DELETE CASCADE,
    user_id      UUID        REFERENCES zuntra_user_accounts(id) ON DELETE CASCADE,
    email        TEXT        NOT NULL,
    role         TEXT        NOT NULL CHECK (role IN ('owner','admin','member')),
    status       TEXT        NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','active')),
    invited_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (workspace_id, email)
);

CREATE INDEX IF NOT EXISTS idx_zuntra_members_workspace ON zuntra_workspace_members(workspace_id);
CREATE INDEX IF NOT EXISTS idx_zuntra_members_user_id ON zuntra_workspace_members(user_id);
CREATE INDEX IF NOT EXISTS idx_zuntra_members_email ON zuntra_workspace_members(lower(email));

-- Backfill existing workspace owners into zuntra_workspace_members
INSERT INTO zuntra_workspace_members (workspace_id, user_id, email, role, status)
SELECT w.id, w.zuntra_owner_id, u.email, 'owner', 'active'
FROM zuntra_workspaces w
JOIN zuntra_user_accounts u ON u.id = w.zuntra_owner_id
ON CONFLICT (workspace_id, email) DO UPDATE
  SET user_id = EXCLUDED.user_id, status = 'active', role = 'owner';

-- ──────────────────────────────────────────────────────────────────────────────
-- 3. STRICT ROW LEVEL SECURITY LOCKDOWN ON ALL ZUNTRA TABLES
-- ──────────────────────────────────────────────────────────────────────────────
ALTER TABLE zuntra_user_accounts      ENABLE ROW LEVEL SECURITY;
ALTER TABLE zuntra_user_sessions      ENABLE ROW LEVEL SECURITY;
ALTER TABLE zuntra_workspaces         ENABLE ROW LEVEL SECURITY;
ALTER TABLE zuntra_workspace_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE zuntra_departments        ENABLE ROW LEVEL SECURITY;
ALTER TABLE zuntra_cards              ENABLE ROW LEVEL SECURITY;
ALTER TABLE zuntra_card_events        ENABLE ROW LEVEL SECURITY;
ALTER TABLE zuntra_events             ENABLE ROW LEVEL SECURITY;
ALTER TABLE zuntra_registrations      ENABLE ROW LEVEL SECURITY;
ALTER TABLE zuntra_leads              ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "deny_all" ON zuntra_user_accounts;
DROP POLICY IF EXISTS "deny_all" ON zuntra_user_sessions;
DROP POLICY IF EXISTS "deny_all" ON zuntra_workspaces;
DROP POLICY IF EXISTS "deny_all" ON zuntra_workspace_members;
DROP POLICY IF EXISTS "deny_all" ON zuntra_departments;
DROP POLICY IF EXISTS "deny_all" ON zuntra_cards;
DROP POLICY IF EXISTS "deny_all" ON zuntra_card_events;
DROP POLICY IF EXISTS "deny_all" ON zuntra_events;
DROP POLICY IF EXISTS "deny_all" ON zuntra_registrations;
DROP POLICY IF EXISTS "deny_all" ON zuntra_leads;

CREATE POLICY "deny_all" ON zuntra_user_accounts      FOR ALL TO anon, authenticated USING (false) WITH CHECK (false);
CREATE POLICY "deny_all" ON zuntra_user_sessions      FOR ALL TO anon, authenticated USING (false) WITH CHECK (false);
CREATE POLICY "deny_all" ON zuntra_workspaces         FOR ALL TO anon, authenticated USING (false) WITH CHECK (false);
CREATE POLICY "deny_all" ON zuntra_workspace_members FOR ALL TO anon, authenticated USING (false) WITH CHECK (false);
CREATE POLICY "deny_all" ON zuntra_departments        FOR ALL TO anon, authenticated USING (false) WITH CHECK (false);
CREATE POLICY "deny_all" ON zuntra_cards              FOR ALL TO anon, authenticated USING (false) WITH CHECK (false);
CREATE POLICY "deny_all" ON zuntra_card_events        FOR ALL TO anon, authenticated USING (false) WITH CHECK (false);
CREATE POLICY "deny_all" ON zuntra_events             FOR ALL TO anon, authenticated USING (false) WITH CHECK (false);
CREATE POLICY "deny_all" ON zuntra_registrations      FOR ALL TO anon, authenticated USING (false) WITH CHECK (false);
CREATE POLICY "deny_all" ON zuntra_leads              FOR ALL TO anon, authenticated USING (false) WITH CHECK (false);

-- ──────────────────────────────────────────────────────────────────────────────
-- 4. CORE SECURITY DEFINER HELPERS
-- ──────────────────────────────────────────────────────────────────────────────

-- Lookup user ID from active session token
CREATE OR REPLACE FUNCTION zuntra_session_user_id(p_token TEXT)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE v_uid UUID;
BEGIN
    IF p_token IS NULL OR length(p_token) < 16 THEN RETURN NULL; END IF;
    SELECT user_id INTO v_uid
      FROM zuntra_user_sessions
     WHERE token = p_token AND expires_at > now()
     LIMIT 1;
    RETURN v_uid;
END;
$$;

-- Require valid session or raise 42501
CREATE OR REPLACE FUNCTION zuntra_require_user(p_token TEXT)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE v_uid UUID;
BEGIN
    v_uid := zuntra_session_user_id(p_token);
    IF v_uid IS NULL THEN
        RAISE EXCEPTION 'Session expired or invalid. Please sign in again.' USING ERRCODE='42501';
    END IF;
    RETURN v_uid;
END;
$$;

-- Require workspace permission (supports workspace_members and zuntra_owner_id fallback)
CREATE OR REPLACE FUNCTION zuntra_require_workspace(p_token TEXT, p_workspace_id TEXT, p_minimum TEXT DEFAULT 'member')
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
    v_uid UUID;
    v_role TEXT;
    v_rank INT;
    v_required INT;
BEGIN
    v_uid := zuntra_require_user(p_token);

    -- Check membership role
    SELECT role INTO v_role
      FROM zuntra_workspace_members
     WHERE workspace_id = p_workspace_id AND user_id = v_uid AND status = 'active'
     LIMIT 1;

    -- Fallback to workspace direct owner
    IF v_role IS NULL THEN
        IF EXISTS (SELECT 1 FROM zuntra_workspaces WHERE id = p_workspace_id AND zuntra_owner_id = v_uid) THEN
            v_role := 'owner';
        END IF;
    END IF;

    IF v_role IS NULL THEN
        RAISE EXCEPTION 'Workspace not found or access denied.' USING ERRCODE='42501';
    END IF;

    v_rank := CASE v_role WHEN 'owner' THEN 3 WHEN 'admin' THEN 2 ELSE 1 END;
    v_required := CASE p_minimum WHEN 'owner' THEN 3 WHEN 'admin' THEN 2 ELSE 1 END;

    IF v_rank < v_required THEN
        RAISE EXCEPTION 'You do not have permission for this workspace action.' USING ERRCODE='42501';
    END IF;

    RETURN v_role;
END;
$$;

-- ──────────────────────────────────────────────────────────────────────────────
-- 5. WORKSPACE MEMBERSHIP RPCs
-- ──────────────────────────────────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION zuntra_list_members(p_token TEXT, p_workspace_id TEXT)
RETURNS TABLE(id TEXT, workspace_id TEXT, user_id UUID, user_email TEXT, user_name TEXT, user_avatar TEXT, role TEXT, invited_at TIMESTAMPTZ, status TEXT)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
BEGIN
    PERFORM zuntra_require_workspace(p_token, p_workspace_id, 'admin');
    RETURN QUERY
        SELECT m.id, m.workspace_id, m.user_id, m.email,
               COALESCE(a.full_name, ''), COALESCE(a.avatar_url, ''),
               m.role, m.invited_at, m.status
          FROM zuntra_workspace_members m
     LEFT JOIN zuntra_user_accounts a ON a.id = m.user_id
         WHERE m.workspace_id = p_workspace_id
      ORDER BY CASE m.role WHEN 'owner' THEN 0 WHEN 'admin' THEN 1 ELSE 2 END, m.invited_at;
END;
$$;

CREATE OR REPLACE FUNCTION zuntra_invite_member(p_token TEXT, p_workspace_id TEXT, p_email TEXT, p_role TEXT)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE v_user UUID;
BEGIN
    PERFORM zuntra_require_workspace(p_token, p_workspace_id, 'admin');
    IF p_role NOT IN ('admin','member') THEN RAISE EXCEPTION 'Choose a valid workspace role.'; END IF;
    IF lower(trim(p_email)) !~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$' THEN RAISE EXCEPTION 'Enter a valid email address.'; END IF;
    SELECT id INTO v_user FROM zuntra_user_accounts WHERE email = lower(trim(p_email));
    INSERT INTO zuntra_workspace_members(workspace_id, user_id, email, role, status)
    VALUES(p_workspace_id, v_user, lower(trim(p_email)), p_role, CASE WHEN v_user IS NULL THEN 'pending' ELSE 'active' END)
    ON CONFLICT(workspace_id, email) DO UPDATE
        SET role = EXCLUDED.role,
            user_id = COALESCE(zuntra_workspace_members.user_id, EXCLUDED.user_id),
            status = CASE WHEN COALESCE(zuntra_workspace_members.user_id, EXCLUDED.user_id) IS NULL THEN 'pending' ELSE 'active' END;
END;
$$;

CREATE OR REPLACE FUNCTION zuntra_update_member_role(p_token TEXT, p_workspace_id TEXT, p_member_id TEXT, p_role TEXT)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
BEGIN
    PERFORM zuntra_require_workspace(p_token, p_workspace_id, 'owner');
    IF p_role NOT IN ('admin','member') THEN RAISE EXCEPTION 'Choose a valid workspace role.'; END IF;
    UPDATE zuntra_workspace_members
       SET role = p_role
     WHERE id = p_member_id AND workspace_id = p_workspace_id AND role <> 'owner';
    IF NOT FOUND THEN RAISE EXCEPTION 'Member not found or owner role cannot be changed.'; END IF;
END;
$$;

CREATE OR REPLACE FUNCTION zuntra_remove_member(p_token TEXT, p_workspace_id TEXT, p_member_id TEXT)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
BEGIN
    PERFORM zuntra_require_workspace(p_token, p_workspace_id, 'owner');
    DELETE FROM zuntra_workspace_members
     WHERE id = p_member_id AND workspace_id = p_workspace_id AND role <> 'owner';
    IF NOT FOUND THEN RAISE EXCEPTION 'Member not found or owner cannot be removed.'; END IF;
END;
$$;

-- ──────────────────────────────────────────────────────────────────────────────
-- 6. WORKSPACE & CARDS RPCs WITH STRICT OWNERSHIP ENFORCEMENT
-- ──────────────────────────────────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION zuntra_get_workspaces(p_token TEXT)
RETURNS TABLE(
    id TEXT, zuntra_owner_id UUID, name TEXT, slug TEXT, purpose TEXT,
    logo_url TEXT, website TEXT, primary_color TEXT, secondary_color TEXT,
    default_bio TEXT, default_theme TEXT, plan_tier TEXT, card_limit INT,
    card_settings JSONB, created_at TIMESTAMPTZ, member_role TEXT
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE v_uid UUID;
BEGIN
    v_uid := zuntra_require_user(p_token);
    RETURN QUERY
      SELECT w.id, w.zuntra_owner_id, w.name, w.slug, w.purpose,
             w.logo_url, w.website, w.primary_color, w.secondary_color,
             w.default_bio, w.default_theme, w.plan_tier, w.card_limit,
             w.card_settings, w.created_at,
             COALESCE(m.role, CASE WHEN w.zuntra_owner_id = v_uid THEN 'owner' ELSE 'member' END) AS member_role
        FROM zuntra_workspaces w
   LEFT JOIN zuntra_workspace_members m ON m.workspace_id = w.id AND m.user_id = v_uid AND m.status = 'active'
       WHERE w.zuntra_owner_id = v_uid OR (m.user_id = v_uid AND m.status = 'active')
    ORDER BY w.created_at, w.id;
END;
$$;

CREATE OR REPLACE FUNCTION zuntra_list_cards(p_token TEXT, p_org_id TEXT)
RETURNS SETOF zuntra_cards
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
BEGIN
    PERFORM zuntra_require_workspace(p_token, p_org_id, 'member');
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
    PERFORM zuntra_require_workspace(p_token, p_org_id, 'member');

    UPDATE zuntra_cards
       SET slug        = COALESCE(p_data->>'slug', slug),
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
    PERFORM zuntra_require_workspace(p_token, p_org_id, 'admin');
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
    PERFORM zuntra_require_workspace(p_token, p_org_id, 'member');
    RETURN QUERY SELECT * FROM zuntra_departments WHERE org_id = p_org_id ORDER BY name;
END;
$$;

CREATE OR REPLACE FUNCTION zuntra_create_department(p_token TEXT, p_org_id TEXT, p_name TEXT)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE v_id TEXT;
BEGIN
    PERFORM zuntra_require_workspace(p_token, p_org_id, 'admin');
    IF length(trim(p_name)) < 1 THEN RAISE EXCEPTION 'Department name is required.'; END IF;

    v_id := gen_random_uuid()::text;
    INSERT INTO zuntra_departments (id, org_id, name)
    VALUES (v_id, p_org_id, trim(p_name));

    RETURN json_build_object('id', v_id, 'org_id', p_org_id, 'name', trim(p_name));
END;
$$;

CREATE OR REPLACE FUNCTION zuntra_delete_department(p_token TEXT, p_dept_id TEXT, p_org_id TEXT)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
BEGIN
    PERFORM zuntra_require_workspace(p_token, p_org_id, 'admin');

    -- Unlink cards using this department
    UPDATE zuntra_cards SET department = ''
     WHERE org_id = p_org_id AND department = (SELECT name FROM zuntra_departments WHERE id = p_dept_id);

    DELETE FROM zuntra_departments WHERE id = p_dept_id AND org_id = p_org_id;
    IF NOT FOUND THEN RAISE EXCEPTION 'Department not found or access denied.'; END IF;
END;
$$;

-- ──────────────────────────────────────────────────────────────────────────────
-- 7. EVENTS, LEADS, AND ANALYTICS ACCESS
-- ──────────────────────────────────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION zuntra_list_events(p_token TEXT, p_org_id TEXT)
RETURNS SETOF zuntra_events
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
BEGIN
    PERFORM zuntra_require_workspace(p_token, p_org_id, 'member');
    RETURN QUERY SELECT * FROM zuntra_events WHERE org_id = p_org_id ORDER BY start_at DESC NULLS LAST;
END;
$$;

CREATE OR REPLACE FUNCTION zuntra_list_registrations(p_token TEXT, p_org_id TEXT, p_event_id TEXT DEFAULT NULL)
RETURNS SETOF zuntra_registrations
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
BEGIN
    PERFORM zuntra_require_workspace(p_token, p_org_id, 'member');
    RETURN QUERY
      SELECT r.* FROM zuntra_registrations r
        JOIN zuntra_events e ON e.id = r.event_id
       WHERE e.org_id = p_org_id
         AND (p_event_id IS NULL OR r.event_id = p_event_id)
       ORDER BY r.created_at DESC;
END;
$$;

CREATE OR REPLACE FUNCTION zuntra_list_leads(p_token TEXT, p_org_id TEXT)
RETURNS SETOF zuntra_leads
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
BEGIN
    PERFORM zuntra_require_workspace(p_token, p_org_id, 'member');
    RETURN QUERY
      SELECT l.* FROM zuntra_leads l
        JOIN zuntra_cards c ON c.id = l.card_id
       WHERE c.org_id = p_org_id
       ORDER BY l.created_at DESC;
END;
$$;

CREATE OR REPLACE FUNCTION zuntra_list_card_events(p_token TEXT, p_org_id TEXT)
RETURNS SETOF zuntra_card_events
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
BEGIN
    PERFORM zuntra_require_workspace(p_token, p_org_id, 'member');
    RETURN QUERY
      SELECT e.* FROM zuntra_card_events e
        JOIN zuntra_cards c ON c.id = e.card_id
       WHERE c.org_id = p_org_id
       ORDER BY e.created_at DESC;
END;
$$;

-- ──────────────────────────────────────────────────────────────────────────────
-- 8. ACCOUNT RECOVERY WITH CRYPTOGRAPHIC SINGLE-USE CODE
-- ──────────────────────────────────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION zuntra_recover_account(
    p_email         TEXT,
    p_recovery_code TEXT,
    p_new_password  TEXT
)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
    v_a zuntra_user_accounts%ROWTYPE;
    v_new_recovery TEXT;
BEGIN
    IF p_new_password IS NULL OR length(p_new_password) < 8 THEN
        RAISE EXCEPTION 'Password must be at least 8 characters.';
    END IF;
    IF octet_length(p_new_password) > 72 THEN
        RAISE EXCEPTION 'Password must be no more than 72 bytes.';
    END IF;

    SELECT * INTO v_a
      FROM zuntra_user_accounts
     WHERE email = lower(trim(p_email))
     FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Account not found.';
    END IF;

    IF v_a.recovery_hash IS NULL OR v_a.recovery_hash != extensions.crypt(p_recovery_code, v_a.recovery_hash) THEN
        RAISE EXCEPTION 'Invalid recovery code.';
    END IF;

    -- Generate a replacement single-use recovery code
    v_new_recovery := upper(encode(extensions.gen_random_bytes(16), 'hex'));

    UPDATE zuntra_user_accounts
       SET password_hash   = extensions.crypt(p_new_password, extensions.gen_salt('bf', 12)),
           recovery_hash   = extensions.crypt(v_new_recovery, extensions.gen_salt('bf', 10)),
           failed_attempts = 0,
           locked_until    = NULL
     WHERE id = v_a.id;

    -- Invalidate existing sessions
    DELETE FROM zuntra_user_sessions WHERE user_id = v_a.id;

    RETURN json_build_object('recovery_code', v_new_recovery);
END;
$$;

-- ──────────────────────────────────────────────────────────────────────────────
-- 9. RPC FUNCTION EXECUTE PERMISSIONS FOR ANON ROLE
-- ──────────────────────────────────────────────────────────────────────────────
GRANT EXECUTE ON FUNCTION zuntra_register            TO anon, authenticated;
GRANT EXECUTE ON FUNCTION zuntra_login               TO anon, authenticated;
GRANT EXECUTE ON FUNCTION zuntra_validate_session    TO anon, authenticated;
GRANT EXECUTE ON FUNCTION zuntra_signout             TO anon, authenticated;
GRANT EXECUTE ON FUNCTION zuntra_signout_all         TO anon, authenticated;
GRANT EXECUTE ON FUNCTION zuntra_change_password     TO anon, authenticated;
GRANT EXECUTE ON FUNCTION zuntra_recover_account     TO anon, authenticated;

GRANT EXECUTE ON FUNCTION zuntra_get_workspaces      TO anon, authenticated;
GRANT EXECUTE ON FUNCTION zuntra_create_workspace    TO anon, authenticated;
GRANT EXECUTE ON FUNCTION zuntra_update_workspace    TO anon, authenticated;

GRANT EXECUTE ON FUNCTION zuntra_list_members        TO anon, authenticated;
GRANT EXECUTE ON FUNCTION zuntra_invite_member       TO anon, authenticated;
GRANT EXECUTE ON FUNCTION zuntra_update_member_role  TO anon, authenticated;
GRANT EXECUTE ON FUNCTION zuntra_remove_member       TO anon, authenticated;

GRANT EXECUTE ON FUNCTION zuntra_list_cards          TO anon, authenticated;
GRANT EXECUTE ON FUNCTION zuntra_create_card         TO anon, authenticated;
GRANT EXECUTE ON FUNCTION zuntra_update_card         TO anon, authenticated;
GRANT EXECUTE ON FUNCTION zuntra_delete_card         TO anon, authenticated;
GRANT EXECUTE ON FUNCTION zuntra_public_card         TO anon, authenticated;

GRANT EXECUTE ON FUNCTION zuntra_list_departments   TO anon, authenticated;
GRANT EXECUTE ON FUNCTION zuntra_create_department   TO anon, authenticated;
GRANT EXECUTE ON FUNCTION zuntra_delete_department   TO anon, authenticated;

GRANT EXECUTE ON FUNCTION zuntra_list_events         TO anon, authenticated;
GRANT EXECUTE ON FUNCTION zuntra_get_event          TO anon, authenticated;
GRANT EXECUTE ON FUNCTION zuntra_public_event        TO anon, authenticated;
GRANT EXECUTE ON FUNCTION zuntra_create_event        TO anon, authenticated;
GRANT EXECUTE ON FUNCTION zuntra_register_event      TO anon, authenticated;
GRANT EXECUTE ON FUNCTION zuntra_list_registrations  TO anon, authenticated;
GRANT EXECUTE ON FUNCTION zuntra_check_in            TO anon, authenticated;
GRANT EXECUTE ON FUNCTION zuntra_toggle_check_in     TO anon, authenticated;

GRANT EXECUTE ON FUNCTION zuntra_list_leads          TO anon, authenticated;
GRANT EXECUTE ON FUNCTION zuntra_exchange_contact    TO anon, authenticated;
GRANT EXECUTE ON FUNCTION zuntra_list_card_events    TO anon, authenticated;
GRANT EXECUTE ON FUNCTION zuntra_log_card_event      TO anon, authenticated;

-- ──────────────────────────────────────────────────────────────────────────────
-- 10. NOTIFY POSTGREST API TO RELOAD SCHEMA CACHE
-- ──────────────────────────────────────────────────────────────────────────────
NOTIFY pgrst, 'reload schema';

COMMIT;
