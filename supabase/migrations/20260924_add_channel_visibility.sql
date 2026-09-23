-- ============================================================================
-- Migration: Add channel_visibility column to employees table
-- Run this in your Supabase SQL Editor: https://supabase.com/dashboard/project/_/sql
-- ============================================================================

ALTER TABLE employees 
ADD COLUMN IF NOT EXISTS channel_visibility JSONB DEFAULT '{"email": true, "phone": true, "linkedin": true, "whatsapp": true, "calendar": true, "website": true}'::jsonb;

-- Instruct PostgREST to reload its schema cache immediately
NOTIFY pgrst, 'reload schema';
