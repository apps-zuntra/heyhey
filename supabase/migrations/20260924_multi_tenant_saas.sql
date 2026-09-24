-- ============================================================================
-- Migration: Multi-Tenant SaaS Architecture & Card Archetypes
-- Run this in your Supabase SQL Editor: https://supabase.com/dashboard/project/_/sql
-- ============================================================================

-- 1. Create Organizations Table (Tenants / Workspaces)
CREATE TABLE IF NOT EXISTS organizations (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    slug TEXT NOT NULL UNIQUE,
    logo_url TEXT,
    website TEXT,
    primary_color TEXT DEFAULT '#CC785C',
    secondary_color TEXT DEFAULT '#D97706',
    default_bio TEXT,
    default_theme TEXT DEFAULT 'ivory',
    plan_tier TEXT DEFAULT 'pro',
    card_limit INTEGER DEFAULT 50,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);



-- 2. Extend Employees Table for SaaS Multi-Tenancy & Card Archetypes
ALTER TABLE employees 
ADD COLUMN IF NOT EXISTS organization_id TEXT,
ADD COLUMN IF NOT EXISTS card_type TEXT DEFAULT 'business',
ADD COLUMN IF NOT EXISTS channel_visibility JSONB DEFAULT '{"email": true, "phone": true, "linkedin": true, "whatsapp": true, "calendar": true, "website": true}'::jsonb,
ADD COLUMN IF NOT EXISTS event_details JSONB,
ADD COLUMN IF NOT EXISTS product_details JSONB,
ADD COLUMN IF NOT EXISTS creator_details JSONB;

-- 3. Extend Departments & Leads Tables with Organization Scoping
ALTER TABLE departments 
ADD COLUMN IF NOT EXISTS organization_id TEXT;

ALTER TABLE leads 
ADD COLUMN IF NOT EXISTS organization_id TEXT,
ADD COLUMN IF NOT EXISTS card_type TEXT DEFAULT 'business';

-- 4. Enable RLS on Organizations
ALTER TABLE organizations ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public can view organizations" ON organizations FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Admins can manage organizations" ON organizations FOR ALL TO anon, authenticated USING (true);

-- 5. Instruct PostgREST to reload schema cache
NOTIFY pgrst, 'reload schema';
