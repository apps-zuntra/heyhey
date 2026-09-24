-- ==============================================================================
-- ZUNTRA DIGITAL CARDS — MASTER SUPABASE SETUP & DUMMY SEED SCRIPT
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
-- 3. SEED COMPLETE DUMMY DATA
-- ------------------------------------------------------------------------------

-- Seed Profiles (Users)
INSERT INTO profiles (id, email, full_name, avatar_url)
VALUES 
    ('usr-praneeth', 'praneeth@zuntradigital.com', 'Praneeth Sivala', 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?q=80&w=200&auto=format&fit=crop'),
    ('usr-samantha', 'samantha@horizonluxuryestates.com', 'Samantha Vance', 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?q=80&w=200&auto=format&fit=crop'),
    ('usr-julian', 'julian@studioprism.design', 'Julian Reed', 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?q=80&w=200&auto=format&fit=crop');

-- Seed Organizations (Workspaces)
INSERT INTO organizations (id, owner_id, name, slug, purpose, logo_url, website, primary_color, secondary_color, default_bio, default_theme, plan_tier, card_limit)
VALUES 
    ('org-zuntra', 'usr-praneeth', 'Zuntra Digital', 'zuntra', 'business', 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?q=80&w=200&auto=format&fit=crop', 'https://zuntradigital.com', '#CC785C', '#D97706', 'Engineering high-impact AI systems, resilient cloud platforms, and modern enterprise software.', 'ivory', 'enterprise', 100),
    ('org-apex-summit', 'usr-praneeth', 'Apex AI Summit 2026', 'apex-summit', 'event', 'https://images.unsplash.com/photo-1550745165-9bc0b252726f?q=80&w=200&auto=format&fit=crop', 'https://apexsummit2026.ai', '#D97706', '#CC785C', 'The premier global conference for frontier AI architecture and autonomous systems.', 'obsidian', 'pro', 50),
    ('org-horizon-estates', 'usr-samantha', 'Horizon Luxury Estates', 'horizon-estates', 'product', 'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?q=80&w=200&auto=format&fit=crop', 'https://horizonluxuryestates.com', '#059669', '#10B981', 'Curating world-class architectural residences, penthouses, and private estates.', 'emerald', 'pro', 25),
    ('org-studio-prism', 'usr-julian', 'Studio Prism & Creators', 'studio-prism', 'creator', 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?q=80&w=200&auto=format&fit=crop', 'https://studioprism.design', '#6366F1', '#818CF8', 'Independent creative collective designing spatial experiences and generative brand identities.', 'indigo', 'starter', 10);

-- Seed Workspace Memberships (Roles: Owner, Admin, Member)
INSERT INTO workspace_members (id, workspace_id, user_id, user_email, user_name, user_avatar, role)
VALUES 
    ('mem-1', 'org-zuntra', 'usr-praneeth', 'praneeth@zuntradigital.com', 'Praneeth Sivala', 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?q=80&w=200&auto=format&fit=crop', 'owner'),
    ('mem-2', 'org-zuntra', 'usr-samantha', 'samantha@horizonluxuryestates.com', 'Samantha Vance', 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?q=80&w=200&auto=format&fit=crop', 'admin'),
    ('mem-3', 'org-apex-summit', 'usr-praneeth', 'praneeth@zuntradigital.com', 'Praneeth Sivala', 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?q=80&w=200&auto=format&fit=crop', 'owner'),
    ('mem-4', 'org-horizon-estates', 'usr-samantha', 'samantha@horizonluxuryestates.com', 'Samantha Vance', 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?q=80&w=200&auto=format&fit=crop', 'owner'),
    ('mem-5', 'org-horizon-estates', 'usr-praneeth', 'praneeth@zuntradigital.com', 'Praneeth Sivala', 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?q=80&w=200&auto=format&fit=crop', 'member'),
    ('mem-6', 'org-studio-prism', 'usr-julian', 'julian@studioprism.design', 'Julian Reed', 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?q=80&w=200&auto=format&fit=crop', 'owner');

-- Seed Departments / Categories
INSERT INTO departments (id, organization_id, name)
VALUES 
    ('dept-1', 'org-zuntra', 'Engineering'),
    ('dept-2', 'org-zuntra', 'Product Architecture'),
    ('dept-3', 'org-zuntra', 'Enterprise Partnerships'),
    ('dept-4', 'org-apex-summit', 'Keynote Speakers'),
    ('dept-5', 'org-apex-summit', 'VIP Delegates'),
    ('dept-6', 'org-horizon-estates', 'Waterfront Penthouses'),
    ('dept-7', 'org-studio-prism', 'Generative Design & 3D');

-- Seed Employees across all 4 Multi-Purpose Archetypes
INSERT INTO employees (
    id, organization_id, employee_id, card_type, full_name, slug, profile_photo_url, 
    job_title, department_id, bio, email, phone, linkedin_url, website_url, 
    whatsapp_number, calendar_url, theme_preference, location, is_active, 
    event_details, product_details, creator_details
)
VALUES 
    -- 1. Zuntra Digital: Business Card (Praneeth Sivala)
    (
        'emp-1', 'org-zuntra', 'ZD-1001', 'business', 'Praneeth Sivala', 'praneeth-sivala',
        'https://images.unsplash.com/photo-1534528741775-53994a69daeb?q=80&w=600&auto=format&fit=crop',
        'Forward Deployed Engineer', 'dept-1',
        'Architecting resilient distributed systems, mission-critical AI pipelines, and high-throughput cloud infrastructure at Zuntra Digital.',
        'praneeth.sivala@zuntradigital.com', '+1 (415) 890-4210', 'https://linkedin.com/in/praneeth-sivala',
        'https://zuntradigital.com/team/praneeth', '+14158904210', 'https://cal.com/praneeth-sivala',
        'ivory', 'San Francisco, CA', true, NULL, NULL, NULL
    ),
    -- 2. Zuntra Digital: Business Card (Elena Rostova)
    (
        'emp-2', 'org-zuntra', 'ZD-1002', 'business', 'Elena Rostova', 'elena-rostova',
        'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?q=80&w=600&auto=format&fit=crop',
        'Head of Product Architecture', 'dept-2',
        'Leading human-centered software architecture, design systems, and developer ergonomics across global enterprise products.',
        'elena.rostova@zuntradigital.com', '+1 (415) 890-4211', 'https://linkedin.com/in/elena-rostova',
        'https://zuntradigital.com', '+14158904211', 'https://cal.com/elena-rostova',
        'frost', 'New York, NY', true, NULL, NULL, NULL
    ),
    -- 3. Apex AI Summit: Event Pass (Dr. Aris Thorne)
    (
        'emp-3', 'org-apex-summit', 'APEX-KEY-01', 'event_pass', 'Dr. Aris Thorne', 'dr-aris-thorne',
        'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?q=80&w=600&auto=format&fit=crop',
        'Keynote Speaker & AI Research Lead', 'dept-4',
        'Presenting: "Next-Generation Autonomous Reasoning in Complex Multi-Agent Systems" at Main Stage A.',
        'aris.thorne@deepintel.org', '+1 (415) 890-9901', 'https://linkedin.com',
        'https://apexsummit2026.ai', '+14158909901', 'https://apexsummit2026.ai/schedule',
        'obsidian', 'Moscone Center, SF', true,
        '{"event_name": "Apex AI Summit 2026", "pass_role": "Keynote Speaker", "ticket_code": "APEX-KEY-908", "event_dates": "Oct 14-16, 2026", "venue": "Moscone Center, San Francisco", "schedule_url": "https://apexsummit2026.ai/schedule"}'::jsonb,
        NULL, NULL
    ),
    -- 4. Horizon Luxury Estates: Product / Real Estate Showcase (Villa Bellagio)
    (
        'emp-4', 'org-horizon-estates', 'PROP-9901', 'product_showcase', 'Villa Bellagio Penthouse', 'villa-bellagio',
        'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?q=80&w=600&auto=format&fit=crop',
        'Ultra-Luxury Waterfront Residence', 'dept-6',
        'A timeless architectural masterpiece offering panoramic ocean views, private rooftop infinity pool, and dedicated private concierge.',
        'inquiries@horizonluxuryestates.com', '+1 (305) 991-8840', '',
        'https://horizonluxuryestates.com/bellagio', '+13059918840', 'https://horizonluxuryestates.com/schedule-tour',
        'emerald', 'Miami Beach, FL', true, NULL,
        '{"item_name": "Villa Bellagio Penthouse", "tagline": "Ultra-Luxury 5-Bedroom Panoramic Oceanfront Penthouse", "price_label": "$4,850,000", "highlights": ["5 Beds • 6.5 Baths", "Private Rooftop Pool", "Helipad Access", "Smart Automation"], "brochure_url": "https://horizonluxuryestates.com/brochure.pdf", "cta_label": "Inquire & Book Private Tour"}'::jsonb,
        NULL
    ),
    -- 5. Studio Prism: Creator & Portfolio Card (Julian Reed)
    (
        'emp-5', 'org-studio-prism', 'CREATOR-01', 'creator', 'Julian Reed', 'julian-reed',
        'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?q=80&w=600&auto=format&fit=crop',
        'Spatial Designer & Generative Artist', 'dept-7',
        'Directing generative identity systems, interactive 3D web environments, and spatial computing interfaces.',
        'julian@studioprism.design', '+1 (310) 992-1049', 'https://linkedin.com',
        'https://studioprism.design', '+13109921049', 'https://studioprism.design/work',
        'indigo', 'Los Angeles, CA', true, NULL, NULL,
        '{"creator_badge": "3D & Spatial Designer", "featured_project_title": "Neural Glass UI v3 — Realtime WebGL Shaders", "featured_project_url": "https://studioprism.design/neural-glass", "portfolio_url": "https://studioprism.design", "github_url": "https://github.com", "youtube_url": "https://youtube.com"}'::jsonb
    );

-- Seed Inbound Captured Leads
INSERT INTO leads (id, organization_id, employee_id, card_type, full_name, email, phone, company, note)
VALUES 
    ('lead-1', 'org-zuntra', 'emp-1', 'business', 'Marcus Vance', 'marcus.v@sequoiahorizons.com', '+1 (415) 302-8819', 'Sequoia Horizons', 'Met at SF Tech Week. Interested in enterprise AI platform rollout for 250 engineers.'),
    ('lead-2', 'org-zuntra', 'emp-1', 'business', 'Sarah Lin', 'sarah@vertexcloud.io', '+1 (408) 551-9920', 'Vertex Cloud', 'Requested demo of team digital cards & API lead routing.'),
    ('lead-3', 'org-horizon-estates', 'emp-4', 'product_showcase', 'Charlotte Dupond', 'c.dupond@genevacapital.ch', '+41 22 819 0422', 'Geneva Private Wealth', 'Interested in booking private helicopter viewing for Villa Bellagio Penthouse next month.'),
    ('lead-4', 'org-apex-summit', 'emp-3', 'event_pass', 'David Kim', 'david.kim@neuralfoundry.ai', '+1 (650) 441-2098', 'Neural Foundry', 'Wants to schedule backstage meeting with Dr. Aris Thorne regarding autonomous agents.'),
    ('lead-5', 'org-studio-prism', 'emp-5', 'creator', 'Sophia Laurent', 'sophia@atelierluxury.fr', '+33 1 42 68 55 00', 'Atelier Moderne', 'Commission request for spatial 3D brand launch experience.');

-- Seed Analytics Telemetry Events (Simulating active traffic & engagement)
INSERT INTO card_events (id, organization_id, employee_id, event_type, metadata, created_at)
VALUES 
    -- Recent Views
    ('evt-1', 'org-zuntra', 'emp-1', 'view', '{"referrer": "qr_scan", "device": "iPhone 15 Pro"}'::jsonb, now() - interval '1 hour'),
    ('evt-2', 'org-zuntra', 'emp-1', 'qr_scan', '{"source": "physical_nfc"}'::jsonb, now() - interval '1 hour'),
    ('evt-3', 'org-zuntra', 'emp-1', 'save_contact', '{}'::jsonb, now() - interval '50 minutes'),
    ('evt-4', 'org-zuntra', 'emp-1', 'linkedin_click', '{}'::jsonb, now() - interval '45 minutes'),
    ('evt-5', 'org-zuntra', 'emp-2', 'view', '{"referrer": "email_sig"}'::jsonb, now() - interval '3 hours'),
    ('evt-6', 'org-zuntra', 'emp-2', 'website_click', '{}'::jsonb, now() - interval '2 hours'),
    ('evt-7', 'org-apex-summit', 'emp-3', 'view', '{"pass_code": "APEX-KEY-908"}'::jsonb, now() - interval '4 hours'),
    ('evt-8', 'org-apex-summit', 'emp-3', 'qr_scan', '{}'::jsonb, now() - interval '4 hours'),
    ('evt-9', 'org-apex-summit', 'emp-3', 'calendar_click', '{}'::jsonb, now() - interval '3 hours'),
    ('evt-10', 'org-horizon-estates', 'emp-4', 'view', '{"product": "villa-bellagio"}'::jsonb, now() - interval '6 hours'),
    ('evt-11', 'org-horizon-estates', 'emp-4', 'showcase_click', '{}'::jsonb, now() - interval '5 hours'),
    ('evt-12', 'org-horizon-estates', 'emp-4', 'save_contact', '{}'::jsonb, now() - interval '5 hours'),
    ('evt-13', 'org-studio-prism', 'emp-5', 'view', '{"creator": "julian-reed"}'::jsonb, now() - interval '8 hours'),
    ('evt-14', 'org-studio-prism', 'emp-5', 'share', '{}'::jsonb, now() - interval '7 hours'),
    -- Historical Analytics for Graph Trends
    ('evt-15', 'org-zuntra', 'emp-1', 'view', '{}'::jsonb, now() - interval '1 day'),
    ('evt-16', 'org-zuntra', 'emp-1', 'qr_scan', '{}'::jsonb, now() - interval '1 day'),
    ('evt-17', 'org-zuntra', 'emp-1', 'view', '{}'::jsonb, now() - interval '2 days'),
    ('evt-18', 'org-zuntra', 'emp-1', 'save_contact', '{}'::jsonb, now() - interval '2 days'),
    ('evt-19', 'org-zuntra', 'emp-1', 'view', '{}'::jsonb, now() - interval '3 days'),
    ('evt-20', 'org-zuntra', 'emp-1', 'view', '{}'::jsonb, now() - interval '4 days'),
    ('evt-21', 'org-zuntra', 'emp-1', 'qr_scan', '{}'::jsonb, now() - interval '4 days'),
    ('evt-22', 'org-zuntra', 'emp-1', 'view', '{}'::jsonb, now() - interval '5 days');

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
