-- ==============================================================================
-- ZUNTRA DIGITAL CARDS — TOP SECURED CUSTOM AUTH
-- Run this once in: https://supabase.com/dashboard/project/_/sql/new
-- SAFE to run multiple times (all statements are idempotent).
-- Does NOT drop or touch any existing data tables.
-- ==============================================================================

-- 0. Enable pgcrypto for bcrypt password hashing
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. User Accounts Table (passwords hashed server-side with bcrypt, cost 12)
CREATE TABLE IF NOT EXISTS zuntra_user_accounts (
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

-- 2. Sessions Table (256-bit cryptosecure tokens, server-generated)
CREATE TABLE IF NOT EXISTS zuntra_user_sessions (
    token       TEXT        PRIMARY KEY,
    user_id     UUID        NOT NULL REFERENCES zuntra_user_accounts(id) ON DELETE CASCADE,
    expires_at  TIMESTAMPTZ NOT NULL DEFAULT (now() + INTERVAL '30 days'),
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_zuntra_sessions_user_id ON zuntra_user_sessions(user_id);

-- 3. Add zuntra_owner_id to workspaces if it doesn't exist
ALTER TABLE zuntra_workspaces ADD COLUMN IF NOT EXISTS zuntra_owner_id UUID REFERENCES zuntra_user_accounts(id) ON DELETE SET NULL;

-- 4. Full RLS Lockdown
ALTER TABLE zuntra_user_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE zuntra_user_sessions  ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public select user_accounts" ON user_accounts;
DROP POLICY IF EXISTS "Public insert user_accounts" ON user_accounts;
DROP POLICY IF EXISTS "Public update user_accounts" ON user_accounts;

DROP POLICY IF EXISTS "deny_all_user_accounts" ON zuntra_user_accounts;
DROP POLICY IF EXISTS "deny_all_user_sessions"  ON zuntra_user_sessions;

CREATE POLICY "deny_all_user_accounts"
    ON zuntra_user_accounts FOR ALL TO anon, authenticated USING (false) WITH CHECK (false);

CREATE POLICY "deny_all_user_sessions"
    ON zuntra_user_sessions FOR ALL TO anon, authenticated USING (false) WITH CHECK (false);

-- 5a. Register
CREATE OR REPLACE FUNCTION zuntra_register(
    p_email      TEXT,
    p_password   TEXT,
    p_full_name  TEXT,
    p_avatar_url TEXT DEFAULT NULL
)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_user_id UUID;
    v_token   TEXT;
BEGIN
    IF p_email IS NULL OR length(trim(p_email)) < 3 THEN
        RAISE EXCEPTION 'Invalid email address.';
    END IF;
    IF p_password IS NULL OR length(p_password) < 6 THEN
        RAISE EXCEPTION 'Password must be at least 6 characters.';
    END IF;
    IF p_full_name IS NULL OR length(trim(p_full_name)) < 1 THEN
        RAISE EXCEPTION 'Full name is required.';
    END IF;
    IF EXISTS (SELECT 1 FROM zuntra_user_accounts WHERE email = lower(trim(p_email))) THEN
        RAISE EXCEPTION 'An account with this email already exists. Please sign in instead.';
    END IF;
    INSERT INTO zuntra_user_accounts (email, password_hash, full_name, avatar_url)
    VALUES (lower(trim(p_email)), crypt(p_password, gen_salt('bf', 12)), trim(p_full_name), p_avatar_url)
    RETURNING id INTO v_user_id;
    v_token := encode(gen_random_bytes(32), 'hex');
    INSERT INTO zuntra_user_sessions (token, user_id) VALUES (v_token, v_user_id);
    RETURN json_build_object(
        'token', v_token, 'id', v_user_id,
        'email', lower(trim(p_email)), 'full_name', trim(p_full_name),
        'avatar_url', p_avatar_url, 'created_at', now()
    );
END;
$$;

-- 5b. Login
CREATE OR REPLACE FUNCTION zuntra_login(p_email TEXT, p_password TEXT)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_account zuntra_user_accounts%ROWTYPE;
    v_token   TEXT;
BEGIN
    SELECT * INTO v_account FROM zuntra_user_accounts WHERE email = lower(trim(p_email)) LIMIT 1;
    IF NOT FOUND THEN
        PERFORM crypt(p_password, '$2a$12$aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa');
        RAISE EXCEPTION 'Incorrect email or password.';
    END IF;
    IF v_account.locked_until IS NOT NULL AND v_account.locked_until > now() THEN
        RAISE EXCEPTION 'Account temporarily locked due to too many failed attempts. Try again in 15 minutes.';
    END IF;
    IF v_account.password_hash != crypt(p_password, v_account.password_hash) THEN
        UPDATE zuntra_user_accounts
        SET failed_attempts = failed_attempts + 1,
            locked_until = CASE WHEN failed_attempts + 1 >= 5 THEN now() + INTERVAL '15 minutes' ELSE locked_until END
        WHERE id = v_account.id;
        RAISE EXCEPTION 'Incorrect email or password.';
    END IF;
    UPDATE zuntra_user_accounts
    SET failed_attempts = 0, locked_until = NULL, last_login_at = now()
    WHERE id = v_account.id;
    v_token := encode(gen_random_bytes(32), 'hex');
    INSERT INTO zuntra_user_sessions (token, user_id) VALUES (v_token, v_account.id);
    RETURN json_build_object(
        'token', v_token, 'id', v_account.id,
        'email', v_account.email, 'full_name', v_account.full_name,
        'avatar_url', v_account.avatar_url, 'created_at', v_account.created_at
    );
END;
$$;

-- 5c. Validate Session
CREATE OR REPLACE FUNCTION zuntra_validate_session(p_token TEXT)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_session zuntra_user_sessions%ROWTYPE;
    v_account zuntra_user_accounts%ROWTYPE;
BEGIN
    IF p_token IS NULL OR length(p_token) < 10 THEN RETURN NULL; END IF;
    SELECT * INTO v_session FROM zuntra_user_sessions WHERE token = p_token AND expires_at > now() LIMIT 1;
    IF NOT FOUND THEN RETURN NULL; END IF;
    SELECT * INTO v_account FROM zuntra_user_accounts WHERE id = v_session.user_id LIMIT 1;
    IF NOT FOUND THEN RETURN NULL; END IF;
    RETURN json_build_object(
        'token', p_token, 'id', v_account.id,
        'email', v_account.email, 'full_name', v_account.full_name,
        'avatar_url', v_account.avatar_url, 'created_at', v_account.created_at,
        'expires_at', v_session.expires_at
    );
END;
$$;

-- 5d. Sign Out
CREATE OR REPLACE FUNCTION zuntra_signout(p_token TEXT)
RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
    DELETE FROM zuntra_user_sessions WHERE token = p_token;
END;
$$;

-- 5e. Sign Out All Devices
CREATE OR REPLACE FUNCTION zuntra_signout_all(p_token TEXT)
RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE v_user_id UUID;
BEGIN
    SELECT user_id INTO v_user_id FROM zuntra_user_sessions WHERE token = p_token;
    IF FOUND THEN DELETE FROM zuntra_user_sessions WHERE user_id = v_user_id; END IF;
END;
$$;

-- 5f. Change Password
CREATE OR REPLACE FUNCTION zuntra_change_password(p_token TEXT, p_old_password TEXT, p_new_password TEXT)
RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
    v_session zuntra_user_sessions%ROWTYPE;
    v_account zuntra_user_accounts%ROWTYPE;
BEGIN
    SELECT * INTO v_session FROM zuntra_user_sessions WHERE token = p_token AND expires_at > now();
    IF NOT FOUND THEN RAISE EXCEPTION 'Invalid or expired session. Please sign in again.'; END IF;
    SELECT * INTO v_account FROM zuntra_user_accounts WHERE id = v_session.user_id;
    IF NOT FOUND THEN RAISE EXCEPTION 'Account not found.'; END IF;
    IF v_account.password_hash != crypt(p_old_password, v_account.password_hash) THEN
        RAISE EXCEPTION 'Current password is incorrect.';
    END IF;
    IF length(p_new_password) < 6 THEN RAISE EXCEPTION 'New password must be at least 6 characters.'; END IF;
    UPDATE zuntra_user_accounts SET password_hash = crypt(p_new_password, gen_salt('bf', 12)) WHERE id = v_account.id;
    DELETE FROM zuntra_user_sessions WHERE user_id = v_account.id AND token != p_token;
END;
$$;

-- 5g. Get user ID from token
CREATE OR REPLACE FUNCTION zuntra_session_user_id(p_token TEXT)
RETURNS UUID LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE v_user_id UUID;
BEGIN
    SELECT user_id INTO v_user_id FROM zuntra_user_sessions WHERE token = p_token AND expires_at > now();
    RETURN v_user_id;
END;
$$;

-- 5h. Get workspaces by session token
CREATE OR REPLACE FUNCTION zuntra_workspaces_by_token(p_token TEXT)
RETURNS SETOF zuntra_workspaces LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE v_user_id UUID;
BEGIN
    SELECT zuntra_session_user_id(p_token) INTO v_user_id;
    IF v_user_id IS NULL THEN RAISE EXCEPTION 'Invalid or expired session. Please sign in again.'; END IF;
    RETURN QUERY SELECT * FROM zuntra_workspaces WHERE zuntra_owner_id = v_user_id ORDER BY created_at, id;
END;
$$;

-- 5i. Cleanup expired sessions
CREATE OR REPLACE FUNCTION zuntra_cleanup_sessions()
RETURNS VOID LANGUAGE sql SECURITY DEFINER SET search_path = public
AS $$ DELETE FROM zuntra_user_sessions WHERE expires_at < now(); $$;

-- 6. Grant execute to anon role
GRANT EXECUTE ON FUNCTION zuntra_register          TO anon;
GRANT EXECUTE ON FUNCTION zuntra_login             TO anon;
GRANT EXECUTE ON FUNCTION zuntra_validate_session  TO anon;
GRANT EXECUTE ON FUNCTION zuntra_signout           TO anon;
GRANT EXECUTE ON FUNCTION zuntra_signout_all       TO anon;
GRANT EXECUTE ON FUNCTION zuntra_change_password   TO anon;
GRANT EXECUTE ON FUNCTION zuntra_session_user_id   TO anon;
GRANT EXECUTE ON FUNCTION zuntra_workspaces_by_token TO anon;
GRANT EXECUTE ON FUNCTION zuntra_cleanup_sessions  TO anon;

-- 7. Reload PostgREST
NOTIFY pgrst, 'reload schema';
