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

-- Seed Initial Organizations if not present
INSERT INTO organizations (id, name, slug, logo_url, website, primary_color, secondary_color, default_bio, default_theme, plan_tier, card_limit)
VALUES 
    ('org-zuntra', 'Zuntra Digital', 'zuntra', 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?q=80&w=200&auto=format&fit=crop', 'https://zuntradigital.com', '#CC785C', '#D97706', 'Engineering high-impact AI systems, resilient cloud platforms, and modern enterprise software.', 'ivory', 'enterprise', 100),
    ('org-apex-summit', 'Apex AI Summit 2026', 'apex-summit', 'https://images.unsplash.com/photo-1550745165-9bc0b252726f?q=80&w=200&auto=format&fit=crop', 'https://apexsummit2026.ai', '#D97706', '#CC785C', 'The premier global conference for frontier AI architecture and autonomous systems.', 'obsidian', 'pro', 50),
    ('org-horizon-estates', 'Horizon Luxury Estates', 'horizon-estates', 'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?q=80&w=200&auto=format&fit=crop', 'https://horizonluxuryestates.com', '#059669', '#10B981', 'Curating world-class architectural residences, penthouses, and private estates.', 'emerald', 'pro', 25),
    ('org-studio-prism', 'Studio Prism & Creators', 'studio-prism', 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?q=80&w=200&auto=format&fit=crop', 'https://studioprism.design', '#6366F1', '#818CF8', 'Independent creative collective designing spatial experiences and generative brand identities.', 'indigo', 'starter', 10)
ON CONFLICT (id) DO NOTHING;

-- 2. Extend Employees Table for SaaS Multi-Tenancy & Card Archetypes
ALTER TABLE employees 
ADD COLUMN IF NOT EXISTS organization_id TEXT DEFAULT 'org-zuntra',
ADD COLUMN IF NOT EXISTS card_type TEXT DEFAULT 'business',
ADD COLUMN IF NOT EXISTS channel_visibility JSONB DEFAULT '{"email": true, "phone": true, "linkedin": true, "whatsapp": true, "calendar": true, "website": true}'::jsonb,
ADD COLUMN IF NOT EXISTS event_details JSONB,
ADD COLUMN IF NOT EXISTS product_details JSONB,
ADD COLUMN IF NOT EXISTS creator_details JSONB;

-- 3. Extend Departments & Leads Tables with Organization Scoping
ALTER TABLE departments 
ADD COLUMN IF NOT EXISTS organization_id TEXT DEFAULT 'org-zuntra';

ALTER TABLE leads 
ADD COLUMN IF NOT EXISTS organization_id TEXT DEFAULT 'org-zuntra',
ADD COLUMN IF NOT EXISTS card_type TEXT DEFAULT 'business';

-- 4. Enable RLS on Organizations
ALTER TABLE organizations ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public can view organizations" ON organizations FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Admins can manage organizations" ON organizations FOR ALL TO anon, authenticated USING (true);

-- 5. Instruct PostgREST to reload schema cache
NOTIFY pgrst, 'reload schema';
