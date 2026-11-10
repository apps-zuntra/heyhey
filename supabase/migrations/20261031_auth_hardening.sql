-- Migration: 20261031_auth_hardening.sql
-- Auth Hardening (fixes M1):
-- 1. Uniform response messages for unknown vs wrong credentials to prevent enumeration.
-- 2. Per-source throttling table to deter credential stuffing and cheap distributed lockouts.
-- 3. Failed attempt counting and 5-attempt lockout on account recovery.

CREATE TABLE IF NOT EXISTS zuntra_auth_attempts (
    id         BIGSERIAL PRIMARY KEY,
    source_ip  TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE zuntra_auth_attempts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "deny_all" ON zuntra_auth_attempts FOR ALL TO anon, authenticated USING (false) WITH CHECK (false);
CREATE INDEX IF NOT EXISTS idx_zuntra_auth_attempts_source ON zuntra_auth_attempts(source_ip, created_at DESC);

-- ──────────────────────────────────────────────────────────────────────────────
-- zuntra_recover_account
-- ──────────────────────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION zuntra_recover_account(p_email TEXT, p_recovery_code TEXT, p_new_password TEXT)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
    v_a            zuntra_user_accounts%ROWTYPE;
    v_new_code     TEXT;
    v_headers      TEXT;
    v_source_ip    TEXT := NULL;
    v_ip_attempts  INT;
BEGIN
    IF length(p_new_password) < 8 THEN
        RETURN json_build_object('error', 'Password must be at least 8 characters.');
    END IF;
    IF octet_length(p_new_password) > 72 THEN
        RETURN json_build_object('error', 'Password must be no more than 72 bytes.');
    END IF;

    -- Extract client source IP for network-level throttling
    v_headers := current_setting('request.headers', true);
    IF v_headers IS NOT NULL AND v_headers <> '' THEN
        BEGIN
            v_source_ip := (v_headers::json->>'x-forwarded-for');
            IF v_source_ip IS NOT NULL THEN
                v_source_ip := trim(split_part(v_source_ip, ',', 1));
            END IF;
        EXCEPTION WHEN OTHERS THEN
            v_source_ip := NULL;
        END;
    END IF;

    IF v_source_ip IS NOT NULL AND v_source_ip <> '' THEN
        SELECT count(*) INTO v_ip_attempts
        FROM zuntra_auth_attempts
        WHERE source_ip = v_source_ip AND created_at > now() - INTERVAL '15 minutes';

        IF v_ip_attempts >= 30 THEN
            RETURN json_build_object('error', 'Too many attempts from this network. Please wait 15 minutes.');
        END IF;
    END IF;

    SELECT * INTO v_a FROM zuntra_user_accounts WHERE email = lower(trim(p_email)) LIMIT 1;
    IF NOT FOUND THEN
        -- Dummy work to equalize timing
        PERFORM extensions.digest(upper(trim(coalesce(p_recovery_code, ''))), 'sha256');
        IF v_source_ip IS NOT NULL AND v_source_ip <> '' THEN
            INSERT INTO zuntra_auth_attempts (source_ip) VALUES (v_source_ip);
        END IF;
        RETURN json_build_object('error', 'The email or recovery code is incorrect.');
    END IF;

    IF v_a.locked_until IS NOT NULL AND v_a.locked_until > now() THEN
        RETURN json_build_object('error', 'Account locked. Try again after 15 minutes.');
    END IF;

    IF v_a.recovery_hash <> encode(extensions.digest(upper(trim(coalesce(p_recovery_code, ''))), 'sha256'), 'hex') THEN
        IF v_source_ip IS NOT NULL AND v_source_ip <> '' THEN
            INSERT INTO zuntra_auth_attempts (source_ip) VALUES (v_source_ip);
        END IF;

        UPDATE zuntra_user_accounts
           SET failed_attempts = failed_attempts + 1,
               locked_until    = CASE WHEN failed_attempts + 1 >= 5 THEN now() + INTERVAL '15 minutes' ELSE locked_until END
         WHERE id = v_a.id;

        RETURN json_build_object('error', CASE WHEN v_a.failed_attempts + 1 >= 5 THEN 'Account locked. Try again after 15 minutes.' ELSE 'The email or recovery code is incorrect.' END);
    END IF;

    v_new_code := upper(encode(extensions.gen_random_bytes(16), 'hex'));
    UPDATE zuntra_user_accounts
       SET password_hash   = extensions.crypt(p_new_password, extensions.gen_salt('bf', 12)),
           recovery_hash   = encode(extensions.digest(v_new_code, 'sha256'), 'hex'),
           failed_attempts = 0,
           locked_until    = NULL
     WHERE id = v_a.id;

    DELETE FROM zuntra_user_sessions WHERE user_id = v_a.id;

    RETURN json_build_object('recovery_code', v_new_code);
END;
$$;

-- ──────────────────────────────────────────────────────────────────────────────
-- zuntra_login
-- ──────────────────────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION zuntra_login(p_email TEXT, p_password TEXT)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
    v_acct        zuntra_user_accounts%ROWTYPE;
    v_token       TEXT;
    v_headers     TEXT;
    v_source_ip   TEXT := NULL;
    v_ip_attempts INT;
BEGIN
    -- Extract client source IP for network-level throttling
    v_headers := current_setting('request.headers', true);
    IF v_headers IS NOT NULL AND v_headers <> '' THEN
        BEGIN
            v_source_ip := (v_headers::json->>'x-forwarded-for');
            IF v_source_ip IS NOT NULL THEN
                v_source_ip := trim(split_part(v_source_ip, ',', 1));
            END IF;
        EXCEPTION WHEN OTHERS THEN
            v_source_ip := NULL;
        END;
    END IF;

    IF v_source_ip IS NOT NULL AND v_source_ip <> '' THEN
        SELECT count(*) INTO v_ip_attempts
        FROM zuntra_auth_attempts
        WHERE source_ip = v_source_ip AND created_at > now() - INTERVAL '15 minutes';

        IF v_ip_attempts >= 30 THEN
            RETURN json_build_object('error', 'Too many login attempts from this network. Please wait 15 minutes.');
        END IF;
    END IF;

    SELECT * INTO v_acct FROM zuntra_user_accounts WHERE email = lower(trim(p_email)) LIMIT 1;

    -- Constant-time dummy compare when email not found (prevent timing attacks)
    IF NOT FOUND THEN
        PERFORM extensions.crypt(p_password, '$2a$12$aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa');
        IF v_source_ip IS NOT NULL AND v_source_ip <> '' THEN
            INSERT INTO zuntra_auth_attempts (source_ip) VALUES (v_source_ip);
        END IF;
        RETURN json_build_object('error', 'Incorrect email or password.');
    END IF;

    -- Brute-force lockout
    IF v_acct.locked_until IS NOT NULL AND v_acct.locked_until > now() THEN
        RETURN json_build_object('error', 'Account locked. Try again after 15 minutes.');
    END IF;

    -- Verify password
    IF v_acct.password_hash != extensions.crypt(p_password, v_acct.password_hash) THEN
        IF v_source_ip IS NOT NULL AND v_source_ip <> '' THEN
            INSERT INTO zuntra_auth_attempts (source_ip) VALUES (v_source_ip);
        END IF;

        UPDATE zuntra_user_accounts
           SET failed_attempts = failed_attempts + 1,
               locked_until    = CASE WHEN failed_attempts + 1 >= 5 THEN now() + INTERVAL '15 minutes' ELSE locked_until END
         WHERE id = v_acct.id;

        RETURN json_build_object('error', CASE WHEN v_acct.failed_attempts + 1 >= 5 THEN 'Account locked. Try again after 15 minutes.' ELSE 'Incorrect email or password.' END);
    END IF;

    -- Reset lockout on success
    UPDATE zuntra_user_accounts
       SET failed_attempts = 0, locked_until = NULL, last_login_at = now()
     WHERE id = v_acct.id;

    v_token := encode(extensions.gen_random_bytes(32), 'hex');
    INSERT INTO zuntra_user_sessions (token, user_id) VALUES (encode(extensions.digest(v_token, 'sha256'), 'hex'), v_acct.id);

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

REVOKE ALL ON FUNCTION zuntra_recover_account(TEXT, TEXT, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION zuntra_recover_account(TEXT, TEXT, TEXT) TO anon, authenticated, service_role;

REVOKE ALL ON FUNCTION zuntra_login(TEXT, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION zuntra_login(TEXT, TEXT) TO anon, authenticated, service_role;
