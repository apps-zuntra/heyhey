-- ==============================================================================
-- Run this in your Supabase SQL Editor: https://supabase.com/dashboard/project/_/sql
-- ==============================================================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ------------------------------------------------------------------------------
-- 1. DROP EXISTING TABLES (Clean Slate Migration)
-- ------------------------------------------------------------------------------
DROP TABLE IF EXISTS card_events CASCADE;
DROP TABLE IF EXISTS leads CASCADE;
DROP TABLE IF EXISTS employees CASCADE;
DROP TABLE IF EXISTS departments CASCADE;
DROP TABLE IF EXISTS workspace_members CASCADE;
DROP TABLE IF EXISTS organizations CASCADE;
DROP TABLE IF EXISTS profiles CASCADE;
DROP TABLE IF EXISTS company_settings CASCADE;

-- ------------------------------------------------------------------------------
-- 2. CREATE MASTER TABLES
-- ------------------------------------------------------------------------------

-- Table: profiles (User Accounts)
CREATE TABLE profiles (
    id TEXT PRIMARY KEY,
    email TEXT NOT NULL UNIQUE,
    full_name TEXT NOT NULL,
    avatar_url TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- Table: organizations (Tenants / Workspaces)
CREATE TABLE organizations (
    id TEXT PRIMARY KEY,
    owner_id TEXT REFERENCES profiles(id) ON DELETE SET NULL,
    name TEXT NOT NULL,
    slug TEXT NOT NULL UNIQUE,
    purpose TEXT DEFAULT 'business', -- 'business' | 'event' | 'product' | 'creator'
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

-- Table: workspace_members (Many-to-Many Collaborators & Roles)
CREATE TABLE workspace_members (
    id TEXT PRIMARY KEY,
    workspace_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    user_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    user_email TEXT NOT NULL,
    user_name TEXT,
    user_avatar TEXT,
    role TEXT NOT NULL DEFAULT 'member' CHECK (role IN ('owner', 'admin', 'member')),
    invited_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    UNIQUE(workspace_id, user_id)
);

-- Table: departments (Categories / Teams scoped to Workspace)
CREATE TABLE departments (
    id TEXT PRIMARY KEY,
    organization_id TEXT REFERENCES organizations(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- Table: employees (Cards, Passes, Products, Creator Portfolios)
CREATE TABLE employees (
    id TEXT PRIMARY KEY,
    organization_id TEXT REFERENCES organizations(id) ON DELETE CASCADE,
    employee_id TEXT NOT NULL,
    card_type TEXT DEFAULT 'business', -- 'business' | 'event_pass' | 'product_showcase' | 'creator'
    full_name TEXT NOT NULL,
    slug TEXT NOT NULL UNIQUE,
    profile_photo_url TEXT,
    job_title TEXT NOT NULL,
    department_id TEXT REFERENCES departments(id) ON DELETE SET NULL,
    bio TEXT,
    email TEXT NOT NULL,
    phone TEXT,
    linkedin_url TEXT,
    website_url TEXT,
    whatsapp_number TEXT,
    calendar_url TEXT,
    theme_preference TEXT DEFAULT 'ivory',
    channel_visibility JSONB DEFAULT '{"email": true, "phone": true, "linkedin": true, "whatsapp": true, "calendar": true, "website": true}'::jsonb,
    location TEXT,
    is_active BOOLEAN NOT NULL DEFAULT true,
    event_details JSONB,
    product_details JSONB,
    creator_details JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- Table: leads (Inbound Contact Exchanges & Inquiries)
CREATE TABLE leads (
    id TEXT PRIMARY KEY,
    organization_id TEXT REFERENCES organizations(id) ON DELETE CASCADE,
    employee_id TEXT REFERENCES employees(id) ON DELETE CASCADE,
    card_type TEXT DEFAULT 'business',
    full_name TEXT NOT NULL,
    email TEXT NOT NULL,
    phone TEXT,
    company TEXT,
    note TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- Table: card_events (Analytics & Telemetry)
CREATE TABLE card_events (
    id TEXT PRIMARY KEY,
    organization_id TEXT REFERENCES organizations(id) ON DELETE CASCADE,
    employee_id TEXT REFERENCES employees(id) ON DELETE CASCADE,
    event_type TEXT NOT NULL,
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- Indexes for lightning fast queries
CREATE INDEX idx_employees_slug ON employees(slug);
CREATE INDEX idx_employees_org ON employees(organization_id);
CREATE INDEX idx_leads_org ON leads(organization_id);
CREATE INDEX idx_events_org ON card_events(organization_id);
CREATE INDEX idx_events_emp ON card_events(employee_id);
CREATE INDEX idx_members_workspace ON workspace_members(workspace_id);
CREATE INDEX idx_members_user ON workspace_members(user_id);

-- ------------------------------------------------------------------------------
-- ------------------------------------------------------------------------------















-- ------------------------------------------------------------------------------
-- 4. ENABLE ROW LEVEL SECURITY & POLICIES
-- ------------------------------------------------------------------------------
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE workspace_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE departments ENABLE ROW LEVEL SECURITY;
ALTER TABLE employees ENABLE ROW LEVEL SECURITY;
ALTER TABLE leads ENABLE ROW LEVEL SECURITY;
ALTER TABLE card_events ENABLE ROW LEVEL SECURITY;

-- Permissive public policies for instant client reads and card interactions
CREATE POLICY "Public read profiles" ON profiles FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Public manage profiles" ON profiles FOR ALL TO anon, authenticated USING (true);

CREATE POLICY "Public read organizations" ON organizations FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Public manage organizations" ON organizations FOR ALL TO anon, authenticated USING (true);

CREATE POLICY "Public read workspace members" ON workspace_members FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Public manage workspace members" ON workspace_members FOR ALL TO anon, authenticated USING (true);

CREATE POLICY "Public read departments" ON departments FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Public manage departments" ON departments FOR ALL TO anon, authenticated USING (true);

CREATE POLICY "Public read employees" ON employees FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Public manage employees" ON employees FOR ALL TO anon, authenticated USING (true);

CREATE POLICY "Public insert leads" ON leads FOR ALL TO anon, authenticated USING (true);
CREATE POLICY "Public insert events" ON card_events FOR ALL TO anon, authenticated USING (true);

-- ------------------------------------------------------------------------------
-- 5. RELOAD POSTGREST SCHEMA CACHE
-- ------------------------------------------------------------------------------
NOTIFY pgrst, 'reload schema';
