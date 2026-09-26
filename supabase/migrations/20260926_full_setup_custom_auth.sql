-- ==============================================================================
-- ZUNTRA DIGITAL CARDS — COMPLETE CLEAN RESET + SETUP
-- Run this ONE FILE in your Supabase SQL Editor.
--
-- ⚠ This DROPS all existing zuntra_* tables and functions before rebuilding.
-- Use this when you want a clean slate.
--
-- IMPORTANT: In Supabase, pgcrypto (gen_salt, crypt, gen_random_bytes) lives
-- in the "extensions" schema. Every SECURITY DEFINER function must include
-- "extensions" in its search_path or those functions will not be found.
-- ==============================================================================

BEGIN;

-- ──────────────────────────────────────────────────────────────────────────────
-- 0.  Ensure pgcrypto is installed (already present on most Supabase projects)
-- ──────────────────────────────────────────────────────────────────────────────
CREATE EXTENSION IF NOT EXISTS pgcrypto SCHEMA extensions;

-- ──────────────────────────────────────────────────────────────────────────────
-- 1.  DROP everything so we can recreate cleanly
-- ──────────────────────────────────────────────────────────────────────────────

-- Functions (drop in safe order)
DROP FUNCTION IF EXISTS zuntra_exchange_contact           CASCADE;
DROP FUNCTION IF EXISTS zuntra_list_leads                 CASCADE;
DROP FUNCTION IF EXISTS zuntra_list_card_events           CASCADE;
DROP FUNCTION IF EXISTS zuntra_log_card_event             CASCADE;
DROP FUNCTION IF EXISTS zuntra_toggle_check_in            CASCADE;
DROP FUNCTION IF EXISTS zuntra_check_in                   CASCADE;
DROP FUNCTION IF EXISTS zuntra_list_registrations         CASCADE;
DROP FUNCTION IF EXISTS zuntra_register_event             CASCADE;
DROP FUNCTION IF EXISTS zuntra_get_event                  CASCADE;
DROP FUNCTION IF EXISTS zuntra_create_event               CASCADE;
DROP FUNCTION IF EXISTS zuntra_list_events                CASCADE;
DROP FUNCTION IF EXISTS zuntra_public_event               CASCADE;
DROP FUNCTION IF EXISTS zuntra_delete_department          CASCADE;
DROP FUNCTION IF EXISTS zuntra_create_department          CASCADE;
DROP FUNCTION IF EXISTS zuntra_list_departments           CASCADE;
DROP FUNCTION IF EXISTS zuntra_delete_card                CASCADE;
DROP FUNCTION IF EXISTS zuntra_update_card                CASCADE;
DROP FUNCTION IF EXISTS zuntra_create_card                CASCADE;
DROP FUNCTION IF EXISTS zuntra_public_card                CASCADE;
DROP FUNCTION IF EXISTS zuntra_list_cards                 CASCADE;
DROP FUNCTION IF EXISTS zuntra_update_workspace           CASCADE;
DROP FUNCTION IF EXISTS zuntra_create_workspace           CASCADE;
DROP FUNCTION IF EXISTS zuntra_get_workspaces             CASCADE;
DROP FUNCTION IF EXISTS zuntra_get_analytics              CASCADE;
DROP FUNCTION IF EXISTS zuntra_import_legacy              CASCADE;
DROP FUNCTION IF EXISTS zuntra_change_password            CASCADE;
DROP FUNCTION IF EXISTS zuntra_signout_all                CASCADE;
DROP FUNCTION IF EXISTS zuntra_signout                    CASCADE;
DROP FUNCTION IF EXISTS zuntra_validate_session           CASCADE;
DROP FUNCTION IF EXISTS zuntra_login                      CASCADE;
DROP FUNCTION IF EXISTS zuntra_register                   CASCADE;
DROP FUNCTION IF EXISTS zuntra_require_user               CASCADE;
DROP FUNCTION IF EXISTS zuntra_session_user_id            CASCADE;

-- Tables (cascade removes dependent objects, policies, etc.)
DROP TABLE IF EXISTS zuntra_leads            CASCADE;
DROP TABLE IF EXISTS zuntra_card_events      CASCADE;
DROP TABLE IF EXISTS zuntra_registrations    CASCADE;
DROP TABLE IF EXISTS zuntra_events           CASCADE;
DROP TABLE IF EXISTS zuntra_cards            CASCADE;
DROP TABLE IF EXISTS zuntra_departments      CASCADE;
DROP TABLE IF EXISTS zuntra_workspaces       CASCADE;
DROP TABLE IF EXISTS zuntra_user_sessions    CASCADE;
DROP TABLE IF EXISTS zuntra_user_accounts    CASCADE;

-- ──────────────────────────────────────────────────────────────────────────────
-- 2.  TABLES
-- ──────────────────────────────────────────────────────────────────────────────

-- User accounts (no Supabase Auth dependency)
CREATE TABLE zuntra_user_accounts (
    id              UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    email           TEXT        NOT NULL UNIQUE,
    password_hash   TEXT        NOT NULL,
    full_name       TEXT        NOT NULL,
    avatar_url      TEXT,
    failed_attempts INT         NOT NULL DEFAULT 0,
    locked_until    TIMESTAMPTZ,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    last_login_at   TIMESTAMPTZ
);

-- Sessions (256-bit CSPRNG tokens)
CREATE TABLE zuntra_user_sessions (
    token       TEXT        PRIMARY KEY,
    user_id     UUID        NOT NULL REFERENCES zuntra_user_accounts(id) ON DELETE CASCADE,
    expires_at  TIMESTAMPTZ NOT NULL DEFAULT (now() + INTERVAL '30 days'),
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX ON zuntra_user_sessions(user_id);
CREATE INDEX ON zuntra_user_sessions(expires_at);

-- Workspaces (multi-tenant orgs)
CREATE TABLE zuntra_workspaces (
    id              TEXT        PRIMARY KEY DEFAULT gen_random_uuid()::text,
    zuntra_owner_id UUID        NOT NULL REFERENCES zuntra_user_accounts(id) ON DELETE CASCADE,
    name            TEXT        NOT NULL,
    slug            TEXT        NOT NULL UNIQUE,
    purpose         TEXT        NOT NULL DEFAULT 'business',
    logo_url        TEXT        NOT NULL DEFAULT '',
    website         TEXT        NOT NULL DEFAULT '',
    primary_color   TEXT        NOT NULL DEFAULT '#CC785C',
    secondary_color TEXT        NOT NULL DEFAULT '#D97706',
    default_bio     TEXT        NOT NULL DEFAULT '',
    default_theme   TEXT        NOT NULL DEFAULT 'ivory',
    plan_tier       TEXT        NOT NULL DEFAULT 'pro',
    card_limit      INT         NOT NULL DEFAULT 50,
    card_settings   JSONB       NOT NULL DEFAULT '{}',
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX ON zuntra_workspaces(zuntra_owner_id);

-- Departments
CREATE TABLE zuntra_departments (
    id          TEXT        PRIMARY KEY DEFAULT gen_random_uuid()::text,
    org_id      TEXT        NOT NULL REFERENCES zuntra_workspaces(id) ON DELETE CASCADE,
    name        TEXT        NOT NULL,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX ON zuntra_departments(org_id);

-- Cards (digital identity cards / employees)
CREATE TABLE zuntra_cards (
    id              TEXT        PRIMARY KEY DEFAULT gen_random_uuid()::text,
    org_id          TEXT        NOT NULL REFERENCES zuntra_workspaces(id) ON DELETE CASCADE,
    slug            TEXT        NOT NULL UNIQUE,
    template_id     TEXT        NOT NULL DEFAULT 'business',
    is_active       BOOLEAN     NOT NULL DEFAULT true,
    name            TEXT        NOT NULL DEFAULT '',
    title           TEXT        NOT NULL DEFAULT '',
    department      TEXT        NOT NULL DEFAULT '',
    bio             TEXT        NOT NULL DEFAULT '',
    avatar_url      TEXT        NOT NULL DEFAULT '',
    cover_url       TEXT        NOT NULL DEFAULT '',
    theme           TEXT        NOT NULL DEFAULT 'ivory',
    channels        JSONB       NOT NULL DEFAULT '[]',
    meta            JSONB       NOT NULL DEFAULT '{}',
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX ON zuntra_cards(org_id);
CREATE INDEX ON zuntra_cards(slug);

-- Card telemetry events
CREATE TABLE zuntra_card_events (
    id              BIGSERIAL   PRIMARY KEY,
    card_id         TEXT        NOT NULL REFERENCES zuntra_cards(id) ON DELETE CASCADE,
    event_type      TEXT        NOT NULL,
    event_metadata  JSONB       NOT NULL DEFAULT '{}',
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX ON zuntra_card_events(card_id, created_at DESC);

-- Events
CREATE TABLE zuntra_events (
    id              TEXT        PRIMARY KEY DEFAULT gen_random_uuid()::text,
    org_id          TEXT        NOT NULL REFERENCES zuntra_workspaces(id) ON DELETE CASCADE,
    slug            TEXT        NOT NULL UNIQUE,
    title           TEXT        NOT NULL DEFAULT '',
    description     TEXT        NOT NULL DEFAULT '',
    venue           TEXT        NOT NULL DEFAULT '',
    start_at        TIMESTAMPTZ,
    end_at          TIMESTAMPTZ,
    cover_url       TEXT        NOT NULL DEFAULT '',
    is_public       BOOLEAN     NOT NULL DEFAULT true,
    meta            JSONB       NOT NULL DEFAULT '{}',
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX ON zuntra_events(org_id);
CREATE INDEX ON zuntra_events(slug);

-- Event registrations / tickets
CREATE TABLE zuntra_registrations (
    id              TEXT        PRIMARY KEY DEFAULT gen_random_uuid()::text,
    event_id        TEXT        NOT NULL REFERENCES zuntra_events(id) ON DELETE CASCADE,
    ticket_code     TEXT        NOT NULL UNIQUE DEFAULT upper(substring(gen_random_uuid()::text, 1, 8)),
    name            TEXT        NOT NULL DEFAULT '',
    email           TEXT        NOT NULL DEFAULT '',
    company         TEXT        NOT NULL DEFAULT '',
    ticket_type     TEXT        NOT NULL DEFAULT 'general',
    checked_in      BOOLEAN     NOT NULL DEFAULT false,
    checked_in_at   TIMESTAMPTZ,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX ON zuntra_registrations(event_id);
CREATE UNIQUE INDEX ON zuntra_registrations(event_id, email);

-- Leads / contact exchanges
CREATE TABLE zuntra_leads (
    id              BIGSERIAL   PRIMARY KEY,
    card_id         TEXT        NOT NULL REFERENCES zuntra_cards(id) ON DELETE CASCADE,
    contact_name    TEXT        NOT NULL DEFAULT '',
    contact_email   TEXT        NOT NULL DEFAULT '',
    contact_phone   TEXT        NOT NULL DEFAULT '',
    contact_company TEXT        NOT NULL DEFAULT '',
    contact_note    TEXT        NOT NULL DEFAULT '',
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX ON zuntra_leads(card_id, created_at DESC);

-- ──────────────────────────────────────────────────────────────────────────────
-- 3.  ROW LEVEL SECURITY — deny all direct client access
-- ──────────────────────────────────────────────────────────────────────────────

ALTER TABLE zuntra_user_accounts  ENABLE ROW LEVEL SECURITY;
ALTER TABLE zuntra_user_sessions  ENABLE ROW LEVEL SECURITY;
ALTER TABLE zuntra_workspaces     ENABLE ROW LEVEL SECURITY;
ALTER TABLE zuntra_departments    ENABLE ROW LEVEL SECURITY;
ALTER TABLE zuntra_cards          ENABLE ROW LEVEL SECURITY;
ALTER TABLE zuntra_card_events    ENABLE ROW LEVEL SECURITY;
ALTER TABLE zuntra_events         ENABLE ROW LEVEL SECURITY;
ALTER TABLE zuntra_registrations  ENABLE ROW LEVEL SECURITY;
ALTER TABLE zuntra_leads          ENABLE ROW LEVEL SECURITY;

CREATE POLICY deny_all ON zuntra_user_accounts  FOR ALL TO anon, authenticated USING (false) WITH CHECK (false);
CREATE POLICY deny_all ON zuntra_user_sessions  FOR ALL TO anon, authenticated USING (false) WITH CHECK (false);
CREATE POLICY deny_all ON zuntra_workspaces     FOR ALL TO anon, authenticated USING (false) WITH CHECK (false);
CREATE POLICY deny_all ON zuntra_departments    FOR ALL TO anon, authenticated USING (false) WITH CHECK (false);
CREATE POLICY deny_all ON zuntra_cards          FOR ALL TO anon, authenticated USING (false) WITH CHECK (false);
CREATE POLICY deny_all ON zuntra_card_events    FOR ALL TO anon, authenticated USING (false) WITH CHECK (false);
CREATE POLICY deny_all ON zuntra_events         FOR ALL TO anon, authenticated USING (false) WITH CHECK (false);
CREATE POLICY deny_all ON zuntra_registrations  FOR ALL TO anon, authenticated USING (false) WITH CHECK (false);
CREATE POLICY deny_all ON zuntra_leads          FOR ALL TO anon, authenticated USING (false) WITH CHECK (false);

-- ──────────────────────────────────────────────────────────────────────────────
-- 4.  HELPER FUNCTIONS
-- NOTE: search_path MUST include "extensions" so pgcrypto functions resolve.
-- ──────────────────────────────────────────────────────────────────────────────

-- Validate token → return user UUID (NULL if invalid/expired)
CREATE OR REPLACE FUNCTION zuntra_session_user_id(p_token TEXT)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE v_uid UUID;
BEGIN
    SELECT user_id INTO v_uid
      FROM zuntra_user_sessions
     WHERE token = p_token AND expires_at > now();
    RETURN v_uid;
END;
$$;

-- Assert token valid → return UUID (raises exception on failure)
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
        RAISE EXCEPTION 'Session expired or invalid. Please sign in again.';
    END IF;
    RETURN v_uid;
END;
$$;

-- ──────────────────────────────────────────────────────────────────────────────
-- 5.  AUTH RPCs
-- ──────────────────────────────────────────────────────────────────────────────

-- Register new account
CREATE OR REPLACE FUNCTION zuntra_register(
    p_email      TEXT,
    p_password   TEXT,
    p_full_name  TEXT,
    p_avatar_url TEXT DEFAULT NULL
)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
    v_uid   UUID;
    v_token TEXT;
BEGIN
    IF p_email    IS NULL OR length(trim(p_email))    < 3 THEN RAISE EXCEPTION 'Invalid email address.'; END IF;
    IF p_password IS NULL OR length(p_password)       < 6 THEN RAISE EXCEPTION 'Password must be at least 6 characters.'; END IF;
    IF p_full_name IS NULL OR length(trim(p_full_name)) < 1 THEN RAISE EXCEPTION 'Full name is required.'; END IF;

    IF EXISTS (SELECT 1 FROM zuntra_user_accounts WHERE email = lower(trim(p_email))) THEN
        RAISE EXCEPTION 'An account with this email already exists.';
    END IF;

    INSERT INTO zuntra_user_accounts (email, password_hash, full_name, avatar_url)
    VALUES (
        lower(trim(p_email)),
        extensions.crypt(p_password, extensions.gen_salt('bf', 12)),
        trim(p_full_name),
        p_avatar_url
    )
    RETURNING id INTO v_uid;

    v_token := encode(extensions.gen_random_bytes(32), 'hex');
    INSERT INTO zuntra_user_sessions (token, user_id) VALUES (v_token, v_uid);

    RETURN json_build_object(
        'token',      v_token,
        'id',         v_uid,
        'email',      lower(trim(p_email)),
        'full_name',  trim(p_full_name),
        'avatar_url', p_avatar_url,
        'created_at', now()
    );
END;
$$;

-- Login
CREATE OR REPLACE FUNCTION zuntra_login(p_email TEXT, p_password TEXT)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
    v_acct zuntra_user_accounts%ROWTYPE;
    v_token TEXT;
BEGIN
    SELECT * INTO v_acct FROM zuntra_user_accounts WHERE email = lower(trim(p_email)) LIMIT 1;

    -- Constant-time dummy compare when email not found (prevent timing attacks)
    IF NOT FOUND THEN
        PERFORM extensions.crypt(p_password, '$2a$12$aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa');
        RAISE EXCEPTION 'Incorrect email or password.';
    END IF;

    -- Brute-force lockout
    IF v_acct.locked_until IS NOT NULL AND v_acct.locked_until > now() THEN
        RAISE EXCEPTION 'Account locked. Try again after 15 minutes.';
    END IF;

    -- Verify password
    IF v_acct.password_hash != extensions.crypt(p_password, v_acct.password_hash) THEN
        UPDATE zuntra_user_accounts
           SET failed_attempts = failed_attempts + 1,
               locked_until    = CASE WHEN failed_attempts + 1 >= 5 THEN now() + INTERVAL '15 minutes' ELSE locked_until END
         WHERE id = v_acct.id;
        RAISE EXCEPTION 'Incorrect email or password.';
    END IF;

    -- Reset lockout on success
    UPDATE zuntra_user_accounts
       SET failed_attempts = 0, locked_until = NULL, last_login_at = now()
     WHERE id = v_acct.id;

    v_token := encode(extensions.gen_random_bytes(32), 'hex');
    INSERT INTO zuntra_user_sessions (token, user_id) VALUES (v_token, v_acct.id);

    RETURN json_build_object(
        'token',      v_token,
        'id',         v_acct.id,
        'email',      v_acct.email,
        'full_name',  v_acct.full_name,
        'avatar_url', v_acct.avatar_url,
        'created_at', v_acct.created_at
    );
END;
$$;

-- Validate existing session (called on app load)
CREATE OR REPLACE FUNCTION zuntra_validate_session(p_token TEXT)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
    v_s zuntra_user_sessions%ROWTYPE;
    v_a zuntra_user_accounts%ROWTYPE;
BEGIN
    IF p_token IS NULL OR length(p_token) < 10 THEN RETURN NULL; END IF;

    SELECT * INTO v_s FROM zuntra_user_sessions WHERE token = p_token AND expires_at > now() LIMIT 1;
    IF NOT FOUND THEN RETURN NULL; END IF;

    SELECT * INTO v_a FROM zuntra_user_accounts WHERE id = v_s.user_id LIMIT 1;
    IF NOT FOUND THEN RETURN NULL; END IF;

    -- Slide expiry on active sessions
    UPDATE zuntra_user_sessions
       SET expires_at = now() + INTERVAL '30 days'
     WHERE token = p_token;

    RETURN json_build_object(
        'token',      p_token,
        'id',         v_a.id,
        'email',      v_a.email,
        'full_name',  v_a.full_name,
        'avatar_url', v_a.avatar_url,
        'created_at', v_a.created_at,
        'expires_at', (now() + INTERVAL '30 days')
    );
END;
$$;

-- Sign out (revoke this session)
CREATE OR REPLACE FUNCTION zuntra_signout(p_token TEXT)
RETURNS VOID
LANGUAGE sql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
    DELETE FROM zuntra_user_sessions WHERE token = p_token;
$$;

-- Sign out all devices
CREATE OR REPLACE FUNCTION zuntra_signout_all(p_token TEXT)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE v_uid UUID;
BEGIN
    v_uid := zuntra_require_user(p_token);
    DELETE FROM zuntra_user_sessions WHERE user_id = v_uid;
END;
$$;

-- Change password (invalidates all other sessions)
CREATE OR REPLACE FUNCTION zuntra_change_password(
    p_token        TEXT,
    p_old_password TEXT,
    p_new_password TEXT
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE v_a zuntra_user_accounts%ROWTYPE;
BEGIN
    SELECT ua.* INTO v_a
      FROM zuntra_user_accounts ua
      JOIN zuntra_user_sessions us ON us.user_id = ua.id
     WHERE us.token = p_token AND us.expires_at > now()
     LIMIT 1;
    IF NOT FOUND THEN RAISE EXCEPTION 'Session expired. Please sign in again.'; END IF;

    IF p_new_password IS NULL OR length(p_new_password) < 6 THEN
        RAISE EXCEPTION 'New password must be at least 6 characters.';
    END IF;
    IF v_a.password_hash != extensions.crypt(p_old_password, v_a.password_hash) THEN
        RAISE EXCEPTION 'Current password is incorrect.';
    END IF;

    UPDATE zuntra_user_accounts
       SET password_hash = extensions.crypt(p_new_password, extensions.gen_salt('bf', 12))
     WHERE id = v_a.id;

    -- Revoke all OTHER sessions
    DELETE FROM zuntra_user_sessions WHERE user_id = v_a.id AND token != p_token;
END;
$$;

-- ──────────────────────────────────────────────────────────────────────────────
-- 6.  WORKSPACE RPCs
-- ──────────────────────────────────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION zuntra_get_workspaces(p_token TEXT)
RETURNS SETOF zuntra_workspaces
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
BEGIN
    RETURN QUERY
      SELECT * FROM zuntra_workspaces
       WHERE zuntra_owner_id = zuntra_require_user(p_token)
       ORDER BY created_at, id;
END;
$$;

CREATE OR REPLACE FUNCTION zuntra_create_workspace(
    p_token           TEXT,
    p_name            TEXT,
    p_slug            TEXT,
    p_purpose         TEXT DEFAULT 'business',
    p_primary_color   TEXT DEFAULT '#CC785C',
    p_secondary_color TEXT DEFAULT '#D97706',
    p_default_theme   TEXT DEFAULT 'ivory'
)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
    v_uid UUID;
    v_id  TEXT;
BEGIN
    v_uid := zuntra_require_user(p_token);
    IF length(trim(p_name)) < 1 THEN RAISE EXCEPTION 'Workspace name is required.'; END IF;

    v_id := gen_random_uuid()::text;
    INSERT INTO zuntra_workspaces (id, zuntra_owner_id, name, slug, purpose, primary_color, secondary_color, default_theme)
    VALUES (v_id, v_uid, trim(p_name), p_slug, p_purpose, p_primary_color, p_secondary_color, p_default_theme);

    RETURN json_build_object('id', v_id, 'name', trim(p_name));
END;
$$;

CREATE OR REPLACE FUNCTION zuntra_update_workspace(
    p_token        TEXT,
    p_workspace_id TEXT,
    p_changes      JSONB
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
BEGIN
    UPDATE zuntra_workspaces
       SET name            = COALESCE((p_changes->>'name'),            name),
           logo_url        = COALESCE((p_changes->>'logo_url'),        logo_url),
           website         = COALESCE((p_changes->>'website'),         website),
           primary_color   = COALESCE((p_changes->>'primary_color'),   primary_color),
           secondary_color = COALESCE((p_changes->>'secondary_color'), secondary_color),
           default_bio     = COALESCE((p_changes->>'default_bio'),     default_bio),
           default_theme   = COALESCE((p_changes->>'default_theme'),   default_theme),
           purpose         = COALESCE((p_changes->>'purpose'),         purpose),
           card_settings   = COALESCE((p_changes->'card_settings'),    card_settings)
     WHERE id = p_workspace_id AND zuntra_owner_id = zuntra_require_user(p_token);

    IF NOT FOUND THEN RAISE EXCEPTION 'Workspace not found or access denied.'; END IF;
END;
$$;

-- ──────────────────────────────────────────────────────────────────────────────
-- 7.  CARD RPCs
-- ──────────────────────────────────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION zuntra_list_cards(p_token TEXT, p_org_id TEXT)
RETURNS SETOF zuntra_cards
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
BEGIN
    PERFORM zuntra_require_user(p_token);
    RETURN QUERY SELECT * FROM zuntra_cards WHERE org_id = p_org_id ORDER BY created_at;
END;
$$;

CREATE OR REPLACE FUNCTION zuntra_create_card(p_token TEXT, p_org_id TEXT, p_data JSONB)
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
    v_uid  UUID;
    v_id   TEXT;
    v_slug TEXT;
BEGIN
    v_uid := zuntra_require_user(p_token);

    -- Verify ownership
    IF NOT EXISTS (SELECT 1 FROM zuntra_workspaces WHERE id = p_org_id AND zuntra_owner_id = v_uid) THEN
        RAISE EXCEPTION 'Workspace not found or access denied.';
    END IF;

    v_id   := COALESCE(p_data->>'id',   gen_random_uuid()::text);
    v_slug := COALESCE(p_data->>'slug', v_id);

    INSERT INTO zuntra_cards (id, org_id, slug, template_id, is_active, name, title, department, bio, avatar_url, cover_url, theme, channels, meta, created_at, updated_at)
    VALUES (
        v_id, p_org_id,
        v_slug,
        COALESCE(p_data->>'template_id', 'business'),
        COALESCE((p_data->>'is_active')::boolean, true),
        COALESCE(p_data->>'name',        ''),
        COALESCE(p_data->>'title',       ''),
        COALESCE(p_data->>'department',  ''),
        COALESCE(p_data->>'bio',         ''),
        COALESCE(p_data->>'avatar_url',  ''),
        COALESCE(p_data->>'cover_url',   ''),
        COALESCE(p_data->>'theme',       'ivory'),
        COALESCE(p_data->'channels',     '[]'::jsonb),
        COALESCE(p_data->'meta',         '{}'::jsonb),
        COALESCE((p_data->>'created_at')::timestamptz, now()),
        now()
    )
    ON CONFLICT (id) DO NOTHING;

    RETURN v_id;
END;
$$;

CREATE OR REPLACE FUNCTION zuntra_update_card(p_token TEXT, p_card_id TEXT, p_org_id TEXT, p_data JSONB)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
BEGIN
    PERFORM zuntra_require_user(p_token);

    UPDATE zuntra_cards
       SET template_id = COALESCE(p_data->>'template_id', template_id),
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
    PERFORM zuntra_require_user(p_token);
    DELETE FROM zuntra_cards WHERE id = p_card_id AND org_id = p_org_id;
    IF NOT FOUND THEN RAISE EXCEPTION 'Card not found or access denied.'; END IF;
END;
$$;

-- Public card lookup (no auth required)
CREATE OR REPLACE FUNCTION zuntra_public_card(card_slug TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
    v_card  zuntra_cards%ROWTYPE;
    v_ws    zuntra_workspaces%ROWTYPE;
    v_chans JSONB;
BEGIN
    SELECT * INTO v_card FROM zuntra_cards WHERE slug = card_slug AND is_active = true LIMIT 1;
    IF NOT FOUND THEN RETURN NULL; END IF;

    SELECT * INTO v_ws FROM zuntra_workspaces WHERE id = v_card.org_id LIMIT 1;

    -- Strip channels marked hidden
    SELECT jsonb_agg(ch)
      INTO v_chans
      FROM jsonb_array_elements(v_card.channels) AS ch
     WHERE (ch->>'hidden')::boolean IS NOT TRUE;

    RETURN jsonb_build_object(
        'id',             v_card.id,
        'slug',           v_card.slug,
        'template_id',    v_card.template_id,
        'name',           v_card.name,
        'title',          v_card.title,
        'department',     v_card.department,
        'bio',            v_card.bio,
        'avatar_url',     v_card.avatar_url,
        'cover_url',      v_card.cover_url,
        'theme',          v_card.theme,
        'channels',       COALESCE(v_chans, '[]'::jsonb),
        'meta',           v_card.meta,
        'org_name',       v_ws.name,
        'org_logo',       v_ws.logo_url,
        'org_website',    v_ws.website,
        'primary_color',  v_ws.primary_color,
        'secondary_color',v_ws.secondary_color
    );
END;
$$;

-- ──────────────────────────────────────────────────────────────────────────────
-- 8.  DEPARTMENT RPCs
-- ──────────────────────────────────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION zuntra_list_departments(p_token TEXT, p_org_id TEXT)
RETURNS SETOF zuntra_departments
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
BEGIN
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
    PERFORM zuntra_require_user(p_token);
    DELETE FROM zuntra_departments WHERE id = p_dept_id AND org_id = p_org_id;
    IF NOT FOUND THEN RAISE EXCEPTION 'Department not found.'; END IF;
END;
$$;

-- ──────────────────────────────────────────────────────────────────────────────
-- 9.  EVENT RPCs
-- ──────────────────────────────────────────────────────────────────────────────

-- Public event lookup
CREATE OR REPLACE FUNCTION zuntra_public_event(event_slug TEXT)
RETURNS JSONB
LANGUAGE sql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
    SELECT to_jsonb(e) FROM zuntra_events e WHERE slug = event_slug AND is_public = true LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION zuntra_list_events(p_token TEXT, p_org_id TEXT)
RETURNS SETOF zuntra_events
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
BEGIN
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
        updated_at  = now();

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
    PERFORM zuntra_require_user(p_token);
    SELECT * INTO v_e FROM zuntra_events WHERE id = p_event_id LIMIT 1;
    IF NOT FOUND THEN RETURN NULL; END IF;
    RETURN to_jsonb(v_e);
END;
$$;

-- ──────────────────────────────────────────────────────────────────────────────
-- 10. REGISTRATION / CHECK-IN RPCs
-- ──────────────────────────────────────────────────────────────────────────────

-- Public: anyone can register for a public event
CREATE OR REPLACE FUNCTION zuntra_register_event(
    event_id        TEXT,
    attendee_name   TEXT,
    attendee_email  TEXT,
    attendee_company TEXT DEFAULT '',
    ticket_type     TEXT DEFAULT 'general'
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
    v_ev  zuntra_events%ROWTYPE;
    v_reg zuntra_registrations%ROWTYPE;
    v_id  TEXT;
    v_code TEXT;
BEGIN
    SELECT * INTO v_ev FROM zuntra_events WHERE zuntra_events.id = zuntra_register_event.event_id AND is_public = true LIMIT 1;
    IF NOT FOUND THEN RAISE EXCEPTION 'Event not found or registration closed.'; END IF;

    -- Idempotent: return existing registration for same email
    SELECT * INTO v_reg FROM zuntra_registrations WHERE zuntra_registrations.event_id = zuntra_register_event.event_id AND email = lower(trim(attendee_email)) LIMIT 1;
    IF FOUND THEN
        RETURN to_jsonb(v_reg);
    END IF;

    v_id   := gen_random_uuid()::text;
    v_code := upper(substring(encode(extensions.gen_random_bytes(4), 'hex'), 1, 8));

    INSERT INTO zuntra_registrations (id, event_id, ticket_code, name, email, company, ticket_type)
    VALUES (v_id, zuntra_register_event.event_id, v_code, trim(attendee_name), lower(trim(attendee_email)), trim(attendee_company), ticket_type)
    RETURNING * INTO v_reg;

    RETURN to_jsonb(v_reg);
END;
$$;

CREATE OR REPLACE FUNCTION zuntra_list_registrations(p_token TEXT, p_org_id TEXT, p_event_id TEXT DEFAULT NULL)
RETURNS SETOF zuntra_registrations
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
BEGIN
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

-- Staff check-in via QR code / ticket code / email
CREATE OR REPLACE FUNCTION zuntra_check_in(p_token TEXT, event_id TEXT, ticket TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
    v_uid UUID;
    v_ev  zuntra_events%ROWTYPE;
    r     zuntra_registrations%ROWTYPE;
BEGIN
    v_uid := zuntra_require_user(p_token);

    SELECT * INTO v_ev FROM zuntra_events WHERE zuntra_events.id = zuntra_check_in.event_id LIMIT 1;
    IF NOT FOUND THEN RAISE EXCEPTION 'Event not found.'; END IF;

    -- Verify the user owns the event's workspace
    IF NOT EXISTS (SELECT 1 FROM zuntra_workspaces WHERE id = v_ev.org_id AND zuntra_owner_id = v_uid) THEN
        RAISE EXCEPTION 'You do not have permission to check in for this event.';
    END IF;

    SELECT * INTO r FROM zuntra_registrations
     WHERE zuntra_registrations.event_id = zuntra_check_in.event_id
       AND (lower(ticket_code) = lower(ticket) OR lower(email) = lower(ticket))
     FOR UPDATE LIMIT 1;

    IF NOT FOUND THEN RAISE EXCEPTION 'Ticket not found.'; END IF;
    IF r.checked_in THEN RAISE EXCEPTION 'Attendee already checked in.'; END IF;

    UPDATE zuntra_registrations
       SET checked_in = true, checked_in_at = now()
     WHERE id = r.id
    RETURNING * INTO r;

    RETURN to_jsonb(r);
END;
$$;

CREATE OR REPLACE FUNCTION zuntra_toggle_check_in(p_token TEXT, registration_id TEXT)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
BEGIN
    PERFORM zuntra_require_user(p_token);
    UPDATE zuntra_registrations
       SET checked_in    = NOT checked_in,
           checked_in_at = CASE WHEN NOT checked_in THEN now() ELSE NULL END
     WHERE id = registration_id;
    IF NOT FOUND THEN RAISE EXCEPTION 'Registration not found.'; END IF;
END;
$$;

-- ──────────────────────────────────────────────────────────────────────────────
-- 11. ANALYTICS / LEAD RPCs
-- ──────────────────────────────────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION zuntra_log_card_event(
    card_id        TEXT,
    event_type     TEXT,
    event_metadata JSONB DEFAULT '{}'
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
BEGIN
    -- Only log if card is active; silently ignore otherwise
    IF EXISTS (SELECT 1 FROM zuntra_cards WHERE id = card_id AND is_active = true) THEN
        INSERT INTO zuntra_card_events (card_id, event_type, event_metadata) VALUES (card_id, event_type, event_metadata);
    END IF;
END;
$$;

CREATE OR REPLACE FUNCTION zuntra_list_card_events(p_token TEXT, p_org_id TEXT)
RETURNS SETOF zuntra_card_events
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
BEGIN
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
    PERFORM zuntra_require_user(p_token);
    RETURN QUERY SELECT l.* FROM zuntra_leads l
        JOIN zuntra_cards c ON c.id = l.card_id
       WHERE c.org_id = p_org_id
       ORDER BY l.created_at DESC;
END;
$$;

-- Public: submit contact info via a card (no auth required)
CREATE OR REPLACE FUNCTION zuntra_exchange_contact(
    card_id         TEXT,
    contact_name    TEXT,
    contact_email   TEXT,
    contact_phone   TEXT   DEFAULT '',
    contact_company TEXT   DEFAULT '',
    contact_note    TEXT   DEFAULT ''
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM zuntra_cards WHERE id = card_id AND is_active = true) THEN
        RAISE EXCEPTION 'This card is not currently accepting contact exchanges.';
    END IF;

    INSERT INTO zuntra_leads (card_id, contact_name, contact_email, contact_phone, contact_company, contact_note)
    VALUES (card_id, trim(contact_name), lower(trim(contact_email)), trim(contact_phone), trim(contact_company), trim(contact_note));
END;
$$;

-- ──────────────────────────────────────────────────────────────────────────────
-- 12. GRANTS — allow the anon key to call these RPCs
-- ──────────────────────────────────────────────────────────────────────────────

GRANT EXECUTE ON FUNCTION zuntra_session_user_id     TO anon;
GRANT EXECUTE ON FUNCTION zuntra_require_user        TO anon;
GRANT EXECUTE ON FUNCTION zuntra_register            TO anon;
GRANT EXECUTE ON FUNCTION zuntra_login               TO anon;
GRANT EXECUTE ON FUNCTION zuntra_validate_session    TO anon;
GRANT EXECUTE ON FUNCTION zuntra_signout             TO anon;
GRANT EXECUTE ON FUNCTION zuntra_signout_all         TO anon;
GRANT EXECUTE ON FUNCTION zuntra_change_password     TO anon;
GRANT EXECUTE ON FUNCTION zuntra_get_workspaces      TO anon;
GRANT EXECUTE ON FUNCTION zuntra_create_workspace    TO anon;
GRANT EXECUTE ON FUNCTION zuntra_update_workspace    TO anon;
GRANT EXECUTE ON FUNCTION zuntra_list_cards          TO anon;
GRANT EXECUTE ON FUNCTION zuntra_create_card         TO anon;
GRANT EXECUTE ON FUNCTION zuntra_update_card         TO anon;
GRANT EXECUTE ON FUNCTION zuntra_delete_card         TO anon;
GRANT EXECUTE ON FUNCTION zuntra_public_card         TO anon;
GRANT EXECUTE ON FUNCTION zuntra_list_departments    TO anon;
GRANT EXECUTE ON FUNCTION zuntra_create_department   TO anon;
GRANT EXECUTE ON FUNCTION zuntra_delete_department   TO anon;
GRANT EXECUTE ON FUNCTION zuntra_public_event        TO anon;
GRANT EXECUTE ON FUNCTION zuntra_list_events         TO anon;
GRANT EXECUTE ON FUNCTION zuntra_create_event        TO anon;
GRANT EXECUTE ON FUNCTION zuntra_get_event           TO anon;
GRANT EXECUTE ON FUNCTION zuntra_register_event      TO anon;
GRANT EXECUTE ON FUNCTION zuntra_list_registrations  TO anon;
GRANT EXECUTE ON FUNCTION zuntra_check_in            TO anon;
GRANT EXECUTE ON FUNCTION zuntra_toggle_check_in     TO anon;
GRANT EXECUTE ON FUNCTION zuntra_log_card_event      TO anon;
GRANT EXECUTE ON FUNCTION zuntra_list_card_events    TO anon;
GRANT EXECUTE ON FUNCTION zuntra_list_leads          TO anon;
GRANT EXECUTE ON FUNCTION zuntra_exchange_contact    TO anon;

-- Service role full access (Supabase dashboard, backups, admin)
GRANT ALL ON ALL TABLES IN SCHEMA public TO service_role;

-- ──────────────────────────────────────────────────────────────────────────────
-- 13. Reload PostgREST so new functions are immediately available
-- ──────────────────────────────────────────────────────────────────────────────
NOTIFY pgrst, 'reload schema';

COMMIT;
