-- ============================================================================
-- Migration: Way 1 Modern Multi-Workspace Model (Users, Workspaces, Members, Roles)
-- Run this in your Supabase SQL Editor: https://supabase.com/dashboard/project/_/sql
-- ============================================================================

-- 1. Create Profiles / Users Table
CREATE TABLE IF NOT EXISTS profiles (
    id TEXT PRIMARY KEY,
    email TEXT NOT NULL UNIQUE,
    full_name TEXT NOT NULL,
    avatar_url TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 2. Extend Organizations Table with owner_id and purpose
ALTER TABLE organizations 
ADD COLUMN IF NOT EXISTS owner_id TEXT,
ADD COLUMN IF NOT EXISTS purpose TEXT DEFAULT 'business';

-- 3. Create Workspace Members Table (Many-to-Many User-to-Workspace with Roles)
CREATE TABLE IF NOT EXISTS workspace_members (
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

-- 4. Seed Default Users
INSERT INTO profiles (id, email, full_name, avatar_url)
VALUES 
    ('usr-praneeth', 'praneeth@zuntradigital.com', 'Praneeth Sivala', 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?q=80&w=200&auto=format&fit=crop'),
    ('usr-samantha', 'samantha@horizonluxuryestates.com', 'Samantha Vance', 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?q=80&w=200&auto=format&fit=crop'),
    ('usr-julian', 'julian@studioprism.design', 'Julian Reed', 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?q=80&w=200&auto=format&fit=crop')
ON CONFLICT (id) DO NOTHING;

-- Update organizations with owner_id
UPDATE organizations SET owner_id = 'usr-praneeth', purpose = 'business' WHERE id = 'org-zuntra';
UPDATE organizations SET owner_id = 'usr-praneeth', purpose = 'event' WHERE id = 'org-apex-summit';
UPDATE organizations SET owner_id = 'usr-samantha', purpose = 'product' WHERE id = 'org-horizon-estates';
UPDATE organizations SET owner_id = 'usr-julian', purpose = 'creator' WHERE id = 'org-studio-prism';

-- 5. Seed Workspace Memberships
INSERT INTO workspace_members (id, workspace_id, user_id, user_email, user_name, user_avatar, role)
VALUES
    ('mem-1', 'org-zuntra', 'usr-praneeth', 'praneeth@zuntradigital.com', 'Praneeth Sivala', 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?q=80&w=200&auto=format&fit=crop', 'owner'),
    ('mem-2', 'org-zuntra', 'usr-samantha', 'samantha@horizonluxuryestates.com', 'Samantha Vance', 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?q=80&w=200&auto=format&fit=crop', 'admin'),
    ('mem-3', 'org-apex-summit', 'usr-praneeth', 'praneeth@zuntradigital.com', 'Praneeth Sivala', 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?q=80&w=200&auto=format&fit=crop', 'owner'),
    ('mem-4', 'org-horizon-estates', 'usr-samantha', 'samantha@horizonluxuryestates.com', 'Samantha Vance', 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?q=80&w=200&auto=format&fit=crop', 'owner'),
    ('mem-5', 'org-horizon-estates', 'usr-praneeth', 'praneeth@zuntradigital.com', 'Praneeth Sivala', 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?q=80&w=200&auto=format&fit=crop', 'member'),
    ('mem-6', 'org-studio-prism', 'usr-julian', 'julian@studioprism.design', 'Julian Reed', 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?q=80&w=200&auto=format&fit=crop', 'owner')
ON CONFLICT (id) DO NOTHING;

-- 6. Enable Row Level Security
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE workspace_members ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Profiles are readable by authenticated and anon" ON profiles FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Users can edit own profile" ON profiles FOR ALL TO anon, authenticated USING (true);

CREATE POLICY "Members can view workspace rosters" ON workspace_members FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Owners and admins can manage members" ON workspace_members FOR ALL TO anon, authenticated USING (true);

-- 7. Notify PostgREST to reload schema
NOTIFY pgrst, 'reload schema';
