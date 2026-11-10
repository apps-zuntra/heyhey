-- ==============================================================================
-- ZUNTRA FRESH START: WIPE ALL DATA & RESET CLEAN SLATE
-- Run this in your Supabase SQL Editor:
-- https://supabase.com/dashboard/project/qjqfbwddbienjalumseq/sql
-- ==============================================================================

BEGIN;

-- 1. Truncate all live Zuntra tables (deleting all accounts, cards, and data)
DO $$
DECLARE
    tbl text;
    live_tables text[] := ARRAY[
        'zuntra_card_events',
        'zuntra_event_registrations',
        'zuntra_registrations',
        'zuntra_leads',
        'zuntra_cards',
        'zuntra_events',
        'zuntra_departments',
        'zuntra_workspace_members',
        'zuntra_user_sessions',
        'zuntra_sessions',
        'zuntra_workspaces',
        'zuntra_user_accounts',
        'zuntra_login_attempts'
    ];
BEGIN
    FOREACH tbl IN ARRAY live_tables LOOP
        IF to_regclass('public.' || tbl) IS NOT NULL THEN
            EXECUTE format('TRUNCATE TABLE public.%I RESTART IDENTITY CASCADE;', tbl);
        END IF;
    END LOOP;
END $$;

-- 2. Drop legacy v1 tables completely so old data is eradicated
DROP TABLE IF EXISTS public.card_events CASCADE;
DROP TABLE IF EXISTS public.leads CASCADE;
DROP TABLE IF EXISTS public.employees CASCADE;
DROP TABLE IF EXISTS public.departments CASCADE;
DROP TABLE IF EXISTS public.workspace_members CASCADE;
DROP TABLE IF EXISTS public.organizations CASCADE;
DROP TABLE IF EXISTS public.profiles CASCADE;
DROP TABLE IF EXISTS public.user_accounts CASCADE;
DROP TABLE IF EXISTS public.company_settings CASCADE;
DROP TABLE IF EXISTS public.event_items CASCADE;
DROP TABLE IF EXISTS public.event_registrations CASCADE;

COMMIT;

-- Reload PostgREST schema cache
NOTIFY pgrst, 'reload schema';
