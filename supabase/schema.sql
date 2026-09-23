-- ==============================================================================
-- ZUNTRA DIGITAL CARDS — FRESH DATABASE RESET & SCHEMA
-- Completely resets all tables, clears all old data, and sets up a clean slate.
-- ==============================================================================

-- 1. CLEAN RESET: Drop existing tables if any
DROP TABLE IF EXISTS card_events CASCADE;
DROP TABLE IF EXISTS leads CASCADE;
DROP TABLE IF EXISTS employees CASCADE;
DROP TABLE IF EXISTS departments CASCADE;
DROP TABLE IF EXISTS company_settings CASCADE;

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ==============================================================================
-- 2. CREATE FRESH TABLES
-- ==============================================================================

-- DEPARTMENTS TABLE
CREATE TABLE departments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL UNIQUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- EMPLOYEES TABLE (Fresh, 0 employees)
CREATE TABLE employees (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    employee_id TEXT NOT NULL UNIQUE,
    full_name TEXT NOT NULL,
    slug TEXT NOT NULL UNIQUE,
    profile_photo_url TEXT,
    job_title TEXT NOT NULL,
    department_id UUID REFERENCES departments(id) ON DELETE SET NULL,
    bio TEXT,
    email TEXT NOT NULL,
    phone TEXT,
    linkedin_url TEXT,
    website_url TEXT,
    whatsapp_number TEXT,
    calendar_url TEXT,
    theme_preference TEXT DEFAULT 'light',
    location TEXT,
    channel_visibility JSONB DEFAULT '{"email": true, "phone": true, "linkedin": true, "whatsapp": true, "calendar": true, "website": true}'::jsonb,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX idx_employees_slug ON employees(slug);
CREATE INDEX idx_employees_active ON employees(is_active);
CREATE INDEX idx_employees_department ON employees(department_id);

-- LEADS TABLE (Contact Exchanges from visiting cards)
CREATE TABLE leads (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    employee_id UUID REFERENCES employees(id) ON DELETE CASCADE,
    full_name TEXT NOT NULL,
    email TEXT NOT NULL,
    phone TEXT,
    company TEXT,
    note TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX idx_leads_employee ON leads(employee_id);
CREATE INDEX idx_leads_created_at ON leads(created_at);

-- CARD EVENTS TABLE (Analytics & Interactions)
CREATE TABLE card_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    employee_id UUID NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
    event_type TEXT NOT NULL CHECK (
        event_type IN (
            'view',
            'qr_scan',
            'save_contact',
            'exchange_contact',
            'share',
            'email_click',
            'phone_click',
            'linkedin_click',
            'website_click',
            'calendar_click'
        )
    ),
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb
);

CREATE INDEX idx_card_events_employee ON card_events(employee_id);
CREATE INDEX idx_card_events_type ON card_events(event_type);
CREATE INDEX idx_card_events_created_at ON card_events(created_at);

-- COMPANY SETTINGS TABLE
CREATE TABLE company_settings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_name TEXT NOT NULL DEFAULT 'Zuntra Digital',
    logo_url TEXT,
    website TEXT DEFAULT 'https://zuntradigital.com',
    primary_color TEXT DEFAULT '#CC785C',
    secondary_color TEXT DEFAULT '#D97706',
    default_bio TEXT DEFAULT 'Building next-generation digital experiences and enterprise platforms.',
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- ==============================================================================
-- 3. ROW LEVEL SECURITY (RLS) POLICIES
-- ==============================================================================

ALTER TABLE departments ENABLE ROW LEVEL SECURITY;
ALTER TABLE employees ENABLE ROW LEVEL SECURITY;
ALTER TABLE leads ENABLE ROW LEVEL SECURITY;
ALTER TABLE card_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE company_settings ENABLE ROW LEVEL SECURITY;

-- DEPARTMENTS POLICIES
CREATE POLICY "Public can view departments" ON departments FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Admins can insert departments" ON departments FOR INSERT TO anon, authenticated WITH CHECK (true);
CREATE POLICY "Admins can update departments" ON departments FOR UPDATE TO anon, authenticated USING (true);
CREATE POLICY "Admins can delete departments" ON departments FOR DELETE TO anon, authenticated USING (true);

-- EMPLOYEES POLICIES
CREATE POLICY "Public can view active cards" ON employees FOR SELECT TO anon USING (is_active = true);
CREATE POLICY "Admins can view all cards" ON employees FOR SELECT TO authenticated USING (true);
CREATE POLICY "Admins can insert employees" ON employees FOR INSERT TO anon, authenticated WITH CHECK (true);
CREATE POLICY "Admins can update employees" ON employees FOR UPDATE TO anon, authenticated USING (true);
CREATE POLICY "Admins can delete employees" ON employees FOR DELETE TO anon, authenticated USING (true);

-- CARD EVENTS POLICIES
CREATE POLICY "Public can insert card events" ON card_events FOR INSERT TO anon, authenticated WITH CHECK (true);
CREATE POLICY "Admins can view card events" ON card_events FOR SELECT TO anon, authenticated USING (true);

-- LEADS POLICIES
CREATE POLICY "Public can insert leads" ON leads FOR INSERT TO anon, authenticated WITH CHECK (true);
CREATE POLICY "Admins can view leads" ON leads FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Admins can delete leads" ON leads FOR DELETE TO anon, authenticated USING (true);

-- COMPANY SETTINGS POLICIES
CREATE POLICY "Public can view company settings" ON company_settings FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Admins can update company settings" ON company_settings FOR UPDATE TO anon, authenticated USING (true);
CREATE POLICY "Admins can insert company settings" ON company_settings FOR INSERT TO anon, authenticated WITH CHECK (true);

-- ==============================================================================
-- 4. CLEAN STARTER CONFIGURATION (Zero Employees)
-- ==============================================================================

-- Base Company Configuration
INSERT INTO company_settings (id, company_name, logo_url, website, primary_color, secondary_color, default_bio)
VALUES (
    'a0000000-0000-0000-0000-000000000001',
    'Zuntra Digital',
    'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?q=80&w=200&auto=format&fit=crop',
    'https://zuntradigital.com',
    '#CC785C',
    '#D97706',
    'Building next-generation digital experiences and enterprise platforms.'
) ON CONFLICT (id) DO NOTHING;

-- Standard Departments
INSERT INTO departments (name) VALUES
    ('Engineering'),
    ('Product & Design'),
    ('Go-To-Market & Sales'),
    ('Operations & Strategy')
ON CONFLICT (name) DO NOTHING;
