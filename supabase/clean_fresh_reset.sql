-- ==============================================================================
-- ZUNTRA DIGITAL CARDS — CLEAN SLATE RESET SCRIPT
-- Clears all dummy data from all tables, ready for fresh user signups.
-- Run in Supabase SQL Editor if you ever want to wipe everything clean again:
-- https://supabase.com/dashboard/project/_/sql
-- ==============================================================================

TRUNCATE TABLE card_events CASCADE;
TRUNCATE TABLE leads CASCADE;
TRUNCATE TABLE employees CASCADE;
TRUNCATE TABLE departments CASCADE;
TRUNCATE TABLE workspace_members CASCADE;
TRUNCATE TABLE organizations CASCADE;
TRUNCATE TABLE profiles CASCADE;

-- Delete all registered auth accounts from Supabase Auth
DELETE FROM auth.users CASCADE;

NOTIFY pgrst, 'reload schema';
