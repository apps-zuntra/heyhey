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

-- 2. Ensure Row Level Security Allows Direct Application Access
ALTER TABLE user_accounts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public select user_accounts" ON user_accounts;
CREATE POLICY "Public select user_accounts" ON user_accounts 
    FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "Public insert user_accounts" ON user_accounts;
CREATE POLICY "Public insert user_accounts" ON user_accounts 
    FOR INSERT TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "Public update user_accounts" ON user_accounts;
CREATE POLICY "Public update user_accounts" ON user_accounts 
    FOR UPDATE TO anon, authenticated USING (true);

-- 3. Reload PostgREST API schema
NOTIFY pgrst, 'reload schema';
