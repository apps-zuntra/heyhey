-- ==============================================================================
-- ZUNTRA DIGITAL CARDS — BUILT-IN DATABASE AUTH SCHEMA
-- Run this in your Supabase SQL Editor if using cloud database:
-- https://supabase.com/dashboard/project/_/sql
-- ==============================================================================

-- 1. Create Dedicated User Accounts Table with Salted Cryptographic Hash
CREATE TABLE IF NOT EXISTS user_accounts (
    id TEXT PRIMARY KEY,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    password_salt TEXT NOT NULL,
    full_name TEXT NOT NULL,
    avatar_url TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    last_login_at TIMESTAMPTZ
);

-- 2. Lock Down Row Level Security (Direct table access denied; access via SECURITY DEFINER RPCs only)
-- NOTE: Obsoleted by 20260926_full_setup_custom_auth.sql (zuntra_user_accounts)
ALTER TABLE user_accounts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public select user_accounts" ON user_accounts;
DROP POLICY IF EXISTS "Public insert user_accounts" ON user_accounts;
DROP POLICY IF EXISTS "Public update user_accounts" ON user_accounts;
DROP POLICY IF EXISTS "deny_all_user_accounts" ON user_accounts;

CREATE POLICY "deny_all_user_accounts" ON user_accounts
    FOR ALL TO anon, authenticated USING (false) WITH CHECK (false);

-- 3. Reload PostgREST API schema
NOTIFY pgrst, 'reload schema';
