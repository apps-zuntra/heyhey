import { 
  Employee, 
  Department, 
  CardEvent, 
  CompanySettings, 
  CardEventType, 
  AnalyticsSummary, 
  LeadContact, 
  type ChannelVisibility,
  type Organization,
  type UserProfile,
  type WorkspaceMember,
  type MemberRole
} from '../types';
import { supabase, isSupabaseConfigured } from './supabase';

const STORAGE_KEYS = {
  SETTINGS: 'zuntra_company_settings',
  DEPARTMENTS: 'zuntra_departments',
  EMPLOYEES: 'zuntra_employees',
  EVENTS: 'zuntra_card_events',
  VISIBILITY: 'zuntra_channel_visibilities',
  ORGANIZATIONS: 'zuntra_organizations',
  ACTIVE_ORG_ID: 'zuntra_active_org_id',
  USERS: 'zuntra_users',
  CURRENT_USER_ID: 'zuntra_current_user_id',
  MEMBERS: 'zuntra_workspace_members',
};

export const INITIAL_USERS: UserProfile[] = [
  {
    id: 'usr-praneeth',
    email: 'praneeth@zuntradigital.com',
    full_name: 'Praneeth Sivala',
    avatar_url: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?q=80&w=200&auto=format&fit=crop',
    created_at: new Date(Date.now() - 60 * 86400000).toISOString(),
  },
  {
    id: 'usr-samantha',
    email: 'samantha@horizonluxuryestates.com',
    full_name: 'Samantha Vance',
    avatar_url: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?q=80&w=200&auto=format&fit=crop',
    created_at: new Date(Date.now() - 40 * 86400000).toISOString(),
  },
  {
    id: 'usr-julian',
    email: 'julian@studioprism.design',
    full_name: 'Julian Reed',
    avatar_url: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?q=80&w=200&auto=format&fit=crop',
    created_at: new Date(Date.now() - 30 * 86400000).toISOString(),
  }
];

export const INITIAL_ORGANIZATIONS: Organization[] = [
  {
    id: 'org-zuntra',
    owner_id: 'usr-praneeth',
    name: 'Zuntra Digital',
    slug: 'zuntra',
    purpose: 'business',
    logo_url: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?q=80&w=200&auto=format&fit=crop',
    website: 'https://zuntradigital.com',
    primary_color: '#CC785C',
    secondary_color: '#D97706',
    default_bio: 'Engineering high-impact AI systems, resilient cloud platforms, and modern enterprise software.',
    default_theme: 'ivory',
    plan_tier: 'enterprise',
    card_limit: 100,
    created_at: new Date(Date.now() - 60 * 86400000).toISOString(),
  },
  {
    id: 'org-apex-summit',
    owner_id: 'usr-praneeth',
    name: 'Apex AI Summit 2026',
    slug: 'apex-summit',
    purpose: 'event',
    logo_url: 'https://images.unsplash.com/photo-1550745165-9bc0b252726f?q=80&w=200&auto=format&fit=crop',
    website: 'https://apexsummit2026.ai',
    primary_color: '#D97706',
    secondary_color: '#CC785C',
    default_bio: 'The premier global conference for frontier AI architecture, autonomous systems, and neural networks.',
    default_theme: 'obsidian',
    plan_tier: 'pro',
    card_limit: 50,
    created_at: new Date(Date.now() - 40 * 86400000).toISOString(),
  },
  {
    id: 'org-horizon-estates',
    owner_id: 'usr-samantha',
    name: 'Horizon Luxury Estates',
    slug: 'horizon-estates',
    purpose: 'product',
    logo_url: 'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?q=80&w=200&auto=format&fit=crop',
    website: 'https://horizonluxuryestates.com',
    primary_color: '#059669',
    secondary_color: '#10B981',
    default_bio: 'Curating world-class architectural residences, penthouses, and private estates.',
    default_theme: 'emerald',
    plan_tier: 'pro',
    card_limit: 25,
    created_at: new Date(Date.now() - 30 * 86400000).toISOString(),
  },
  {
    id: 'org-studio-prism',
    owner_id: 'usr-julian',
    name: 'Studio Prism & Creators',
    slug: 'studio-prism',
    purpose: 'creator',
    logo_url: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?q=80&w=200&auto=format&fit=crop',
    website: 'https://studioprism.design',
    primary_color: '#6366F1',
    secondary_color: '#818CF8',
    default_bio: 'Independent creative collective designing spatial experiences, generative brand identities, and 3D worlds.',
    default_theme: 'indigo',
    plan_tier: 'starter',
    card_limit: 10,
    created_at: new Date(Date.now() - 15 * 86400000).toISOString(),
  },
];

export const INITIAL_MEMBERS: WorkspaceMember[] = [
  // Zuntra Digital: Praneeth (Owner), Samantha (Admin)
  {
    id: 'mem-1',
    workspace_id: 'org-zuntra',
    user_id: 'usr-praneeth',
    user_email: 'praneeth@zuntradigital.com',
    user_name: 'Praneeth Sivala',
    user_avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?q=80&w=200&auto=format&fit=crop',
    role: 'owner',
    invited_at: new Date(Date.now() - 60 * 86400000).toISOString(),
  },
  {
    id: 'mem-2',
    workspace_id: 'org-zuntra',
    user_id: 'usr-samantha',
    user_email: 'samantha@horizonluxuryestates.com',
    user_name: 'Samantha Vance',
    user_avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?q=80&w=200&auto=format&fit=crop',
    role: 'admin',
    invited_at: new Date(Date.now() - 30 * 86400000).toISOString(),
  },
  // Apex AI Summit: Praneeth (Owner)
  {
    id: 'mem-3',
    workspace_id: 'org-apex-summit',
    user_id: 'usr-praneeth',
    user_email: 'praneeth@zuntradigital.com',
    user_name: 'Praneeth Sivala',
    user_avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?q=80&w=200&auto=format&fit=crop',
    role: 'owner',
    invited_at: new Date(Date.now() - 40 * 86400000).toISOString(),
  },
  // Horizon Luxury Estates: Samantha (Owner), Praneeth (Member)
  {
    id: 'mem-4',
    workspace_id: 'org-horizon-estates',
    user_id: 'usr-samantha',
    user_email: 'samantha@horizonluxuryestates.com',
    user_name: 'Samantha Vance',
    user_avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?q=80&w=200&auto=format&fit=crop',
    role: 'owner',
    invited_at: new Date(Date.now() - 30 * 86400000).toISOString(),
  },
  {
    id: 'mem-5',
    workspace_id: 'org-horizon-estates',
    user_id: 'usr-praneeth',
    user_email: 'praneeth@zuntradigital.com',
    user_name: 'Praneeth Sivala',
    user_avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?q=80&w=200&auto=format&fit=crop',
    role: 'member',
    invited_at: new Date(Date.now() - 15 * 86400000).toISOString(),
  },
  // Studio Prism: Julian (Owner)
  {
    id: 'mem-6',
    workspace_id: 'org-studio-prism',
    user_id: 'usr-julian',
    user_email: 'julian@studioprism.design',
    user_name: 'Julian Reed',
    user_avatar: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?q=80&w=200&auto=format&fit=crop',
    role: 'owner',
    invited_at: new Date(Date.now() - 15 * 86400000).toISOString(),
  }
];

export const INITIAL_COMPANY_SETTINGS: CompanySettings = {
  id: 'a0000000-0000-0000-0000-000000000001',
  company_name: 'Zuntra Digital',
  logo_url: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?q=80&w=200&auto=format&fit=crop',
  website: 'https://zuntradigital.com',
  primary_color: '#CC785C',
  secondary_color: '#D97706',
  default_bio: 'Engineering high-impact AI systems, resilient cloud platforms, and modern enterprise software.',
  default_theme: 'ivory',
};

export const INITIAL_ANALYTICS: AnalyticsSummary = {
  totalViews: 0,
  totalQrScans: 0,
  totalContactSaves: 0,
  totalShares: 0,
  totalLinkClicks: 0,
  eventsByDate: [],
  eventsByType: {
    view: 0,
    qr_scan: 0,
    save_contact: 0,
    exchange_contact: 0,
    share: 0,
    email_click: 0,
    phone_click: 0,
    linkedin_click: 0,
    website_click: 0,
    calendar_click: 0,
    showcase_click: 0,
  },
};

const INITIAL_DEPARTMENTS: Department[] = [
  { id: 'b0000000-0000-0000-0000-000000000001', organization_id: 'org-zuntra', name: 'Engineering', created_at: new Date(Date.now() - 30 * 86400000).toISOString() },
  { id: 'b0000000-0000-0000-0000-000000000002', organization_id: 'org-zuntra', name: 'Product & Design', created_at: new Date(Date.now() - 30 * 86400000).toISOString() },
  { id: 'b0000000-0000-0000-0000-000000000003', organization_id: 'org-zuntra', name: 'Go-To-Market & Sales', created_at: new Date(Date.now() - 30 * 86400000).toISOString() },
  { id: 'b0000000-0000-0000-0000-000000000004', organization_id: 'org-zuntra', name: 'Operations & Strategy', created_at: new Date(Date.now() - 30 * 86400000).toISOString() },
  { id: 'b0000000-0000-0000-0000-000000000005', organization_id: 'org-apex-summit', name: 'Keynote Speakers', created_at: new Date(Date.now() - 20 * 86400000).toISOString() },
  { id: 'b0000000-0000-0000-0000-000000000006', organization_id: 'org-apex-summit', name: 'VIP Delegates', created_at: new Date(Date.now() - 20 * 86400000).toISOString() },
  { id: 'b0000000-0000-0000-0000-000000000007', organization_id: 'org-horizon-estates', name: 'Penthouses & Villas', created_at: new Date(Date.now() - 15 * 86400000).toISOString() },
  { id: 'b0000000-0000-0000-0000-000000000008', organization_id: 'org-studio-prism', name: 'Featured Works', created_at: new Date(Date.now() - 10 * 86400000).toISOString() },
];

const INITIAL_EMPLOYEES: Employee[] = [
  // Zuntra Digital: Business Cards
  {
    id: 'c0000000-0000-0000-0000-000000000001',
    organization_id: 'org-zuntra',
    employee_id: 'ZD-1001',
    card_type: 'business',
    full_name: 'Praneeth Sivala',
    slug: 'praneeth-sivala',
    profile_photo_url: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?q=80&w=600&auto=format&fit=crop',
    job_title: 'Forward Deployed Engineer',
    department_id: 'b0000000-0000-0000-0000-000000000001',
    bio: 'Architecting resilient distributed systems, mission-critical AI pipelines, and high-throughput cloud infrastructure at Zuntra Digital.',
    email: 'praneeth.sivala@zuntradigital.com',
    phone: '+1 (415) 890-4210',
    linkedin_url: 'https://linkedin.com/in/praneeth-sivala',
    website_url: 'https://zuntradigital.com/team/praneeth',
    whatsapp_number: '+14158904210',
    calendar_url: 'https://cal.com/praneeth-sivala',
    theme_preference: 'ivory',
    location: 'San Francisco, CA',
    is_active: true,
    created_at: new Date(Date.now() - 25 * 86400000).toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 'c0000000-0000-0000-0000-000000000002',
    organization_id: 'org-zuntra',
    employee_id: 'ZD-1002',
    card_type: 'business',
    full_name: 'Elena Rostova',
    slug: 'elena-rostova',
    profile_photo_url: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?q=80&w=600&auto=format&fit=crop',
    job_title: 'Head of Product Architecture',
    department_id: 'b0000000-0000-0000-0000-000000000002',
    bio: 'Leading human-centered software architecture, design systems, and developer ergonomics across global enterprise products.',
    email: 'elena.rostova@zuntradigital.com',
    phone: '+1 (415) 890-4211',
    linkedin_url: 'https://linkedin.com/in/elena-rostova',
    website_url: 'https://zuntradigital.com',
    whatsapp_number: '+14158904211',
    calendar_url: 'https://cal.com/elena-rostova',
    theme_preference: 'frost',
    location: 'New York, NY',
    is_active: true,
    created_at: new Date(Date.now() - 20 * 86400000).toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 'c0000000-0000-0000-0000-000000000003',
    organization_id: 'org-zuntra',
    employee_id: 'ZD-1003',
    card_type: 'business',
    full_name: 'Marcus Vance',
    slug: 'marcus-vance',
    profile_photo_url: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?q=80&w=600&auto=format&fit=crop',
    job_title: 'VP of Enterprise Partnerships',
    department_id: 'b0000000-0000-0000-0000-000000000003',
    bio: 'Advising Fortune 500 leadership on AI transformation, modern data infrastructure, and strategic digital capabilities.',
    email: 'marcus.vance@zuntradigital.com',
    phone: '+1 (415) 890-4212',
    linkedin_url: 'https://linkedin.com/in/marcus-vance',
    website_url: 'https://zuntradigital.com',
    whatsapp_number: '+14158904212',
    location: 'London, UK',
    is_active: true,
    created_at: new Date(Date.now() - 15 * 86400000).toISOString(),
    updated_at: new Date().toISOString(),
  },

  // Apex AI Summit: Event & Speaker Passes
  {
    id: 'c0000000-0000-0000-0000-000000000010',
    organization_id: 'org-apex-summit',
    employee_id: 'APEX-KEY-01',
    card_type: 'event_pass',
    full_name: 'Dr. Aris Thorne',
    slug: 'dr-aris-thorne',
    profile_photo_url: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?q=80&w=600&auto=format&fit=crop',
    job_title: 'Keynote Speaker & AI Research Lead',
    department_id: 'b0000000-0000-0000-0000-000000000005',
    bio: 'Presenting: "Next-Generation Autonomous Reasoning in Complex Multi-Agent Systems" at Main Stage A.',
    email: 'aris.thorne@deepintel.org',
    phone: '+1 (415) 890-9901',
    linkedin_url: 'https://linkedin.com',
    website_url: 'https://apexsummit2026.ai',
    whatsapp_number: '+14158909901',
    calendar_url: 'https://apexsummit2026.ai/schedule',
    theme_preference: 'obsidian',
    location: 'Moscone Center, SF',
    is_active: true,
    event_details: {
      event_name: 'Apex AI Summit 2026',
      pass_role: 'Keynote Speaker',
      ticket_code: 'APEX-KEY-908',
      event_dates: 'Oct 14-16, 2026',
      venue: 'Moscone Center, San Francisco',
      schedule_url: 'https://apexsummit2026.ai/schedule',
    },
    created_at: new Date(Date.now() - 10 * 86400000).toISOString(),
    updated_at: new Date().toISOString(),
  },

  // Horizon Luxury Estates: Product / Property Showcase Cards
  {
    id: 'c0000000-0000-0000-0000-000000000020',
    organization_id: 'org-horizon-estates',
    employee_id: 'PROP-9901',
    card_type: 'product_showcase',
    full_name: 'Villa Bellagio Penthouse',
    slug: 'villa-bellagio',
    profile_photo_url: 'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?q=80&w=600&auto=format&fit=crop',
    job_title: 'Ultra-Luxury Waterfront Residence',
    department_id: 'b0000000-0000-0000-0000-000000000007',
    bio: 'A timeless architectural masterpiece offering panoramic ocean views, private rooftop infinity pool, and dedicated private concierge.',
    email: 'inquiries@horizonluxuryestates.com',
    phone: '+1 (305) 991-8840',
    linkedin_url: '',
    website_url: 'https://horizonluxuryestates.com/bellagio',
    whatsapp_number: '+13059918840',
    calendar_url: 'https://horizonluxuryestates.com/schedule-tour',
    theme_preference: 'emerald',
    location: 'Miami Beach, FL',
    is_active: true,
    product_details: {
      item_name: 'Villa Bellagio Penthouse',
      tagline: 'Ultra-Luxury 5-Bedroom Panoramic Oceanfront Penthouse',
      price_label: '$4,850,000',
      highlights: ['5 Beds • 6.5 Baths', 'Private Rooftop Pool', 'Helipad Access', 'Smart Automation'],
      brochure_url: 'https://horizonluxuryestates.com/brochure.pdf',
      cta_label: 'Inquire & Book Private Tour',
    },
    created_at: new Date(Date.now() - 5 * 86400000).toISOString(),
    updated_at: new Date().toISOString(),
  },

  // Studio Prism: Creator & Portfolio Cards
  {
    id: 'c0000000-0000-0000-0000-000000000030',
    organization_id: 'org-studio-prism',
    employee_id: 'CREATOR-01',
    card_type: 'creator',
    full_name: 'Julian Vance',
    slug: 'julian-vance',
    profile_photo_url: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?q=80&w=600&auto=format&fit=crop',
    job_title: 'Spatial & 3D Visual Director',
    department_id: 'b0000000-0000-0000-0000-000000000008',
    bio: 'Crafting futuristic interactive media, spatial computing UI systems, and algorithmic generative visuals.',
    email: 'julian@studioprism.design',
    phone: '+1 (415) 772-9900',
    linkedin_url: 'https://linkedin.com',
    website_url: 'https://studioprism.design',
    whatsapp_number: '+14157729900',
    calendar_url: 'https://cal.com/julianvance',
    theme_preference: 'indigo',
    location: 'Berlin / San Francisco',
    is_active: true,
    creator_details: {
      creator_badge: 'Spatial Designer & 3D Artist',
      featured_project_title: 'Aura Spatial Design System 2.0',
      featured_project_url: 'https://studioprism.design/aura',
      portfolio_url: 'https://studioprism.design',
      github_url: 'https://github.com',
      youtube_url: 'https://youtube.com',
    },
    created_at: new Date(Date.now() - 3 * 86400000).toISOString(),
    updated_at: new Date().toISOString(),
  },
];

// Seed initial events for realistic analytics
function generateInitialEvents(): CardEvent[] {
  const events: CardEvent[] = [];

  for (let i = 0; i < 95; i++) {
    const randomDaysAgo = Math.floor(Math.random() * 28);
    const date = new Date(Date.now() - randomDaysAgo * 86400000 - Math.random() * 36000000);
    const emp = INITIAL_EMPLOYEES[Math.floor(Math.random() * INITIAL_EMPLOYEES.length)];
    const typeRoll = Math.random();
    let type: CardEventType = 'view';
    if (typeRoll < 0.45) type = 'view';
    else if (typeRoll < 0.65) type = 'qr_scan';
    else if (typeRoll < 0.78) type = 'save_contact';
    else if (typeRoll < 0.88) type = 'share';
    else if (typeRoll < 0.94) type = 'email_click';
    else type = 'linkedin_click';

    events.push({
      id: `ev-${i}-${Math.random().toString(36).substring(2, 6)}`,
      organization_id: emp.organization_id || 'org-zuntra',
      employee_id: emp.id,
      event_type: type,
      created_at: date.toISOString(),
    });
  }

  // Seed sample leads
  events.push(
    {
      id: 'lead-seed-1',
      organization_id: 'org-zuntra',
      employee_id: INITIAL_EMPLOYEES[0].id,
      event_type: 'exchange_contact',
      created_at: new Date(Date.now() - 2 * 86400000).toISOString(),
      metadata: {
        name: 'David Chen',
        email: 'david.chen@nexusai.com',
        phone: '+1 (650) 412-9981',
        company: 'Nexus AI Ventures',
        note: 'Met at SF Builders Summit. Interested in enterprise cards.',
      }
    },
    {
      id: 'lead-seed-2',
      organization_id: 'org-horizon-estates',
      employee_id: INITIAL_EMPLOYEES[4].id, // Villa Bellagio
      event_type: 'exchange_contact',
      created_at: new Date(Date.now() - 1 * 86400000).toISOString(),
      metadata: {
        name: 'Alexander Sterling',
        email: 'alex.sterling@sovereigncapital.ch',
        phone: '+41 22 819 0900',
        company: 'Sterling Family Office',
        note: 'Requesting private helicopter tour and penthouse prospectus for Villa Bellagio.',
      }
    }
  );

  return events;
}

// Local Storage helpers
function getLocal<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function setLocal<T>(key: string, data: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(data));
  } catch (err) {
    console.error('LocalStorage write failed:', err);
  }
}

// Initialize store if empty
export function initStore() {
  if (!localStorage.getItem(STORAGE_KEYS.USERS)) {
    setLocal(STORAGE_KEYS.USERS, INITIAL_USERS);
  }
  if (!localStorage.getItem(STORAGE_KEYS.CURRENT_USER_ID)) {
    setLocal(STORAGE_KEYS.CURRENT_USER_ID, 'usr-praneeth');
  }
  if (!localStorage.getItem(STORAGE_KEYS.MEMBERS)) {
    setLocal(STORAGE_KEYS.MEMBERS, INITIAL_MEMBERS);
  }
  if (!localStorage.getItem(STORAGE_KEYS.ORGANIZATIONS)) {
    setLocal(STORAGE_KEYS.ORGANIZATIONS, INITIAL_ORGANIZATIONS);
  }
  if (!localStorage.getItem(STORAGE_KEYS.ACTIVE_ORG_ID)) {
    setLocal(STORAGE_KEYS.ACTIVE_ORG_ID, 'org-zuntra');
  }
  if (!localStorage.getItem(STORAGE_KEYS.SETTINGS)) {
    setLocal(STORAGE_KEYS.SETTINGS, INITIAL_COMPANY_SETTINGS);
  }
  if (!localStorage.getItem(STORAGE_KEYS.DEPARTMENTS)) {
    setLocal(STORAGE_KEYS.DEPARTMENTS, INITIAL_DEPARTMENTS);
  }
  if (!localStorage.getItem(STORAGE_KEYS.EMPLOYEES)) {
    setLocal(STORAGE_KEYS.EMPLOYEES, INITIAL_EMPLOYEES);
  }
  if (!localStorage.getItem(STORAGE_KEYS.EVENTS)) {
    setLocal(STORAGE_KEYS.EVENTS, generateInitialEvents());
  }
}

// Auto-run init
initStore();

// ============================================================================
// DATA STORE REPOSITORY API (User & Multi-Workspace SaaS)
// ============================================================================

export const dataStore = {
  // --- User Profiles & Session ---
  async getUsers(): Promise<UserProfile[]> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase.from('profiles').select('*').order('created_at', { ascending: true });
      if (!error && data && data.length > 0) {
        setLocal(STORAGE_KEYS.USERS, data);
        return data;
      }
    }
    return getLocal<UserProfile[]>(STORAGE_KEYS.USERS, INITIAL_USERS);
  },

  async getCurrentUser(): Promise<UserProfile> {
    const users = await this.getUsers();
    const currentId = getLocal<string>(STORAGE_KEYS.CURRENT_USER_ID, 'usr-praneeth');
    return users.find(u => u.id === currentId) || users[0] || INITIAL_USERS[0];
  },

  async setCurrentUser(userId: string): Promise<UserProfile> {
    const users = await this.getUsers();
    const user = users.find(u => u.id === userId);
    if (!user) throw new Error('User not found');
    setLocal(STORAGE_KEYS.CURRENT_USER_ID, userId);

    // Switch active workspace to one the user has access to
    const userWorkspaces = await this.getWorkspacesForUser(userId);
    if (userWorkspaces.length > 0) {
      setLocal(STORAGE_KEYS.ACTIVE_ORG_ID, userWorkspaces[0].id);
    }

    return user;
  },

  async registerOrLogin(email: string, fullName?: string): Promise<UserProfile> {
    const trimmedEmail = email.trim().toLowerCase();
    const users = await this.getUsers();
    let user = users.find(u => u.email.toLowerCase() === trimmedEmail);

    if (!user) {
      user = {
        id: `usr-${Date.now()}`,
        email: trimmedEmail,
        full_name: fullName?.trim() || trimmedEmail.split('@')[0],
        avatar_url: `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(trimmedEmail)}`,
        created_at: new Date().toISOString(),
      };
      users.push(user);
      setLocal(STORAGE_KEYS.USERS, users);

      // Create default personal workspace for the new user
      const slug = user.full_name.toLowerCase().replace(/[^a-z0-9]/g, '-') || `workspace-${Date.now()}`;
      await this.createWorkspace({
        name: `${user.full_name}'s Workspace`,
        slug,
        purpose: 'business',
        logo_url: '',
        website: 'https://example.com',
        primary_color: '#CC785C',
        secondary_color: '#D97706',
        plan_tier: 'starter',
        card_limit: 10,
      }, user.id);
    }

    await this.setCurrentUser(user.id);
    return user;
  },

  // --- Workspaces & Multi-Tenancy ---
  async getOrganizations(): Promise<Organization[]> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase.from('organizations').select('*').order('created_at', { ascending: true });
      if (!error && data && data.length > 0) {
        setLocal(STORAGE_KEYS.ORGANIZATIONS, data);
        return data;
      }
    }
    return getLocal<Organization[]>(STORAGE_KEYS.ORGANIZATIONS, INITIAL_ORGANIZATIONS);
  },

  async getWorkspacesForUser(userId?: string): Promise<Organization[]> {
    const targetUserId = userId || (await this.getCurrentUser()).id;
    const allWorkspaces = await this.getOrganizations();
    const allMembers = getLocal<WorkspaceMember[]>(STORAGE_KEYS.MEMBERS, INITIAL_MEMBERS);

    // Find workspace IDs where user is member or owner
    const memberWorkspaceIds = new Set(
      allMembers.filter(m => m.user_id === targetUserId).map(m => m.workspace_id)
    );

    return allWorkspaces.filter(w => w.owner_id === targetUserId || memberWorkspaceIds.has(w.id));
  },

  async getActiveOrganizationId(): Promise<string> {
    return getLocal<string>(STORAGE_KEYS.ACTIVE_ORG_ID, 'org-zuntra');
  },

  async getActiveOrganization(): Promise<Organization> {
    const activeId = await this.getActiveOrganizationId();
    const orgs = await this.getOrganizations();
    return orgs.find(o => o.id === activeId) || orgs[0] || INITIAL_ORGANIZATIONS[0];
  },

  async setActiveOrganization(orgId: string): Promise<Organization> {
    const orgs = await this.getOrganizations();
    const target = orgs.find(o => o.id === orgId);
    if (!target) throw new Error('Workspace not found');
    setLocal(STORAGE_KEYS.ACTIVE_ORG_ID, orgId);
    return target;
  },

  async createWorkspace(
    workspaceData: Omit<Organization, 'id' | 'created_at'>, 
    creatorUserId?: string
  ): Promise<Organization> {
    const orgs = await this.getOrganizations();
    const slug = workspaceData.slug.toLowerCase().trim().replace(/[^a-z0-9-]/g, '');
    if (orgs.some(o => o.slug === slug)) {
      throw new Error(`The workspace slug "${slug}" is already taken.`);
    }

    const currentUser = creatorUserId 
      ? (await this.getUsers()).find(u => u.id === creatorUserId) || (await this.getCurrentUser())
      : await this.getCurrentUser();

    const newOrg: Organization = {
      ...workspaceData,
      slug,
      owner_id: currentUser.id,
      purpose: workspaceData.purpose || 'business',
      id: `org-${Date.now()}`,
      created_at: new Date().toISOString(),
    };

    orgs.push(newOrg);
    setLocal(STORAGE_KEYS.ORGANIZATIONS, orgs);
    setLocal(STORAGE_KEYS.ACTIVE_ORG_ID, newOrg.id);

    // Add creator as Workspace Owner in members table
    const members = getLocal<WorkspaceMember[]>(STORAGE_KEYS.MEMBERS, INITIAL_MEMBERS);
    members.push({
      id: `mem-${Date.now()}`,
      workspace_id: newOrg.id,
      user_id: currentUser.id,
      user_email: currentUser.email,
      user_name: currentUser.full_name,
      user_avatar: currentUser.avatar_url,
      role: 'owner',
      invited_at: new Date().toISOString(),
    });
    setLocal(STORAGE_KEYS.MEMBERS, members);

    // Create default category
    await this.createDepartment('General', newOrg.id);

    return newOrg;
  },

  // Alias for backward compatibility
  async createOrganization(orgData: Omit<Organization, 'id' | 'created_at'>): Promise<Organization> {
    return this.createWorkspace(orgData);
  },

  async updateOrganization(id: string, updates: Partial<Organization>): Promise<Organization> {
    const orgs = await this.getOrganizations();
    const idx = orgs.findIndex(o => o.id === id);
    if (idx === -1) throw new Error('Workspace not found');
    
    const updated: Organization = {
      ...orgs[idx],
      ...updates,
    };
    orgs[idx] = updated;
    setLocal(STORAGE_KEYS.ORGANIZATIONS, orgs);

    const activeId = await this.getActiveOrganizationId();
    if (activeId === id) {
      await this.updateCompanySettings({
        company_name: updated.name,
        logo_url: updated.logo_url,
        website: updated.website,
        primary_color: updated.primary_color,
        secondary_color: updated.secondary_color,
        default_bio: updated.default_bio || '',
        default_theme: updated.default_theme,
      }, id);
    }

    return updated;
  },

  async deleteOrganization(id: string): Promise<void> {
    const orgs = await this.getOrganizations();
    if (orgs.length <= 1) {
      throw new Error('Cannot delete the last remaining organization workspace.');
    }
    const filtered = orgs.filter(o => o.id !== id);
    setLocal(STORAGE_KEYS.ORGANIZATIONS, filtered);
    const activeId = await this.getActiveOrganizationId();
    if (activeId === id) {
      setLocal(STORAGE_KEYS.ACTIVE_ORG_ID, filtered[0].id);
    }
  },

  // --- Team Members & Collaboration ---
  async getWorkspaceMembers(workspaceId?: string): Promise<WorkspaceMember[]> {
    const targetId = workspaceId || await this.getActiveOrganizationId();
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase.from('workspace_members').select('*');
      if (!error && data && data.length > 0) {
        setLocal(STORAGE_KEYS.MEMBERS, data);
        return data.filter(m => m.workspace_id === targetId);
      }
    }
    const allMembers = getLocal<WorkspaceMember[]>(STORAGE_KEYS.MEMBERS, INITIAL_MEMBERS);
    return allMembers.filter(m => m.workspace_id === targetId);
  },

  async inviteWorkspaceMember(
    workspaceId: string, 
    email: string, 
    role: MemberRole = 'member',
    name?: string
  ): Promise<WorkspaceMember> {
    const trimmedEmail = email.trim().toLowerCase();
    const members = getLocal<WorkspaceMember[]>(STORAGE_KEYS.MEMBERS, INITIAL_MEMBERS);

    if (members.some(m => m.workspace_id === workspaceId && m.user_email.toLowerCase() === trimmedEmail)) {
      throw new Error(`User with email "${trimmedEmail}" is already a member of this workspace.`);
    }

    // Check if user already exists
    const users = await this.getUsers();
    let user = users.find(u => u.email.toLowerCase() === trimmedEmail);
    if (!user) {
      user = {
        id: `usr-${Date.now()}`,
        email: trimmedEmail,
        full_name: name?.trim() || trimmedEmail.split('@')[0],
        avatar_url: `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(trimmedEmail)}`,
        created_at: new Date().toISOString(),
      };
      users.push(user);
      setLocal(STORAGE_KEYS.USERS, users);
    }

    const newMember: WorkspaceMember = {
      id: `mem-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      workspace_id: workspaceId,
      user_id: user.id,
      user_email: user.email,
      user_name: user.full_name,
      user_avatar: user.avatar_url,
      role,
      invited_at: new Date().toISOString(),
    };

    members.push(newMember);
    setLocal(STORAGE_KEYS.MEMBERS, members);
    return newMember;
  },

  async updateWorkspaceMemberRole(memberId: string, role: MemberRole): Promise<void> {
    const members = getLocal<WorkspaceMember[]>(STORAGE_KEYS.MEMBERS, INITIAL_MEMBERS);
    const idx = members.findIndex(m => m.id === memberId);
    if (idx === -1) throw new Error('Member not found');
    members[idx].role = role;
    setLocal(STORAGE_KEYS.MEMBERS, members);
  },

  async removeWorkspaceMember(memberId: string): Promise<void> {
    const members = getLocal<WorkspaceMember[]>(STORAGE_KEYS.MEMBERS, INITIAL_MEMBERS);
    const target = members.find(m => m.id === memberId);
    if (target?.role === 'owner') {
      throw new Error('Cannot remove the workspace owner.');
    }
    const filtered = members.filter(m => m.id !== memberId);
    setLocal(STORAGE_KEYS.MEMBERS, filtered);
  },

  // --- Company Settings (Mapped to Active Organization) ---
  async getCompanySettings(orgId?: string): Promise<CompanySettings> {
    const targetOrgId = orgId || await this.getActiveOrganizationId();
    const orgs = await this.getOrganizations();
    const org = orgs.find(o => o.id === targetOrgId) || orgs[0] || INITIAL_ORGANIZATIONS[0];

    return {
      id: org.id,
      company_name: org.name,
      logo_url: org.logo_url,
      website: org.website,
      primary_color: org.primary_color,
      secondary_color: org.secondary_color,
      default_bio: org.default_bio || '',
      default_theme: org.default_theme || 'ivory',
    };
  },

  async updateCompanySettings(updates: Partial<CompanySettings>, orgId?: string): Promise<CompanySettings> {
    const targetOrgId = orgId || await this.getActiveOrganizationId();
    const orgs = await this.getOrganizations();
    const idx = orgs.findIndex(o => o.id === targetOrgId);
    if (idx !== -1) {
      orgs[idx] = {
        ...orgs[idx],
        name: updates.company_name ?? orgs[idx].name,
        logo_url: updates.logo_url ?? orgs[idx].logo_url,
        website: updates.website ?? orgs[idx].website,
        primary_color: updates.primary_color ?? orgs[idx].primary_color,
        secondary_color: updates.secondary_color ?? orgs[idx].secondary_color,
        default_bio: updates.default_bio ?? orgs[idx].default_bio,
        default_theme: updates.default_theme ?? orgs[idx].default_theme,
      };
      setLocal(STORAGE_KEYS.ORGANIZATIONS, orgs);
    }

    const current = getLocal<CompanySettings>(STORAGE_KEYS.SETTINGS, INITIAL_COMPANY_SETTINGS);
    const updated = { ...current, ...updates };
    setLocal(STORAGE_KEYS.SETTINGS, updated);
    return updated;
  },

  // --- Departments (Scoped by Organization) ---
  async getDepartments(orgId?: string): Promise<Department[]> {
    const targetOrgId = orgId || await this.getActiveOrganizationId();
    let depts: Department[] = [];

    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase.from('departments').select('*').order('name');
      if (!error && data) {
        depts = data;
      }
    }
    if (depts.length === 0) {
      depts = getLocal<Department[]>(STORAGE_KEYS.DEPARTMENTS, INITIAL_DEPARTMENTS);
    }

    const filtered = depts.filter(d => !d.organization_id || d.organization_id === targetOrgId);
    const localEmps = getLocal<Employee[]>(STORAGE_KEYS.EMPLOYEES, INITIAL_EMPLOYEES);
    const empDeptIds = localEmps
      .filter(e => !e.organization_id || e.organization_id === targetOrgId)
      .map(e => e.department_id);

    return filtered.map((d: Department) => ({
      ...d,
      employee_count: empDeptIds.filter(id => id === d.id).length
    }));
  },

  async createDepartment(name: string, orgId?: string): Promise<Department> {
    const trimmed = name.trim();
    if (!trimmed) throw new Error('Department name cannot be empty');
    const targetOrgId = orgId || await this.getActiveOrganizationId();

    const depts = getLocal<Department[]>(STORAGE_KEYS.DEPARTMENTS, INITIAL_DEPARTMENTS);
    if (depts.some(d => d.organization_id === targetOrgId && d.name.toLowerCase() === trimmed.toLowerCase())) {
      throw new Error('Department already exists in this workspace');
    }
    const newDept: Department = {
      id: `dept-${Date.now()}`,
      organization_id: targetOrgId,
      name: trimmed,
      created_at: new Date().toISOString(),
      employee_count: 0
    };
    depts.push(newDept);
    setLocal(STORAGE_KEYS.DEPARTMENTS, depts);
    return newDept;
  },

  async deleteDepartment(id: string): Promise<void> {
    const depts = getLocal<Department[]>(STORAGE_KEYS.DEPARTMENTS, INITIAL_DEPARTMENTS);
    setLocal(STORAGE_KEYS.DEPARTMENTS, depts.filter(d => d.id !== id));
  },

  // --- Employees / Cards (Scoped by Workspace) ---
  async getEmployees(orgId?: string): Promise<Employee[]> {
    const targetOrgId = orgId || await this.getActiveOrganizationId();
    let list: Employee[] = [];

    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase.from('employees').select('*').order('created_at', { ascending: false });
      if (!error && data) {
        list = data;
      }
    }
    if (list.length === 0) {
      list = getLocal<Employee[]>(STORAGE_KEYS.EMPLOYEES, INITIAL_EMPLOYEES);
    }

    const orgFiltered = list.filter(e => {
      const empOrg = e.organization_id || 'org-zuntra';
      return empOrg === targetOrgId;
    });

    const depts = await this.getDepartments(targetOrgId);
    const deptMap = new Map(depts.map(d => [d.id, d.name]));
    const visMap = getLocal<Record<string, ChannelVisibility>>(STORAGE_KEYS.VISIBILITY, {});

    return orgFiltered.map(emp => ({
      ...emp,
      card_type: emp.card_type || 'business',
      channel_visibility: emp.channel_visibility || visMap[emp.id] || visMap[emp.slug] || undefined,
      department_name: deptMap.get(emp.department_id) || 'General'
    }));
  },

  async getEmployeeBySlug(slug: string): Promise<Employee | null> {
    const normalized = slug.trim().toLowerCase();
    let emp: Employee | null = null;

    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('employees')
        .select('*')
        .eq('slug', normalized)
        .maybeSingle();
      if (!error && data) {
        emp = data;
      }
    }
    if (!emp) {
      const list = getLocal<Employee[]>(STORAGE_KEYS.EMPLOYEES, INITIAL_EMPLOYEES);
      emp = list.find(e => e.slug.toLowerCase() === normalized) || null;
    }

    if (!emp) return null;

    const orgId = emp.organization_id || 'org-zuntra';
    const depts = await this.getDepartments(orgId);
    const dept = depts.find(d => d.id === emp?.department_id);
    const visMap = getLocal<Record<string, ChannelVisibility>>(STORAGE_KEYS.VISIBILITY, {});
    const resolvedVis = emp.channel_visibility || visMap[emp.id] || visMap[emp.slug] || undefined;

    return { 
      ...emp,
      card_type: emp.card_type || 'business',
      channel_visibility: resolvedVis,
      department_name: dept?.name || 'General' 
    };
  },

  async getCompanySettingsForEmployee(emp: Employee): Promise<CompanySettings> {
    const orgId = emp.organization_id || 'org-zuntra';
    return this.getCompanySettings(orgId);
  },

  async createEmployee(employeeData: Omit<Employee, 'id' | 'created_at' | 'updated_at'>): Promise<Employee> {
    const existing = await this.getEmployeeBySlug(employeeData.slug);
    if (existing) {
      throw new Error(`The card URL slug "${employeeData.slug}" is already taken. Please choose another.`);
    }

    const activeOrgId = employeeData.organization_id || await this.getActiveOrganizationId();
    const dataWithOrg = {
      ...employeeData,
      organization_id: activeOrgId,
      card_type: employeeData.card_type || 'business',
    };

    if (isSupabaseConfigured && supabase) {
      const insertPayload = {
        ...dataWithOrg,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };

      let { data, error } = await supabase
        .from('employees')
        .insert([insertPayload])
        .select()
        .single();

      if (error && error.message.includes('channel_visibility')) {
        const { channel_visibility, ...payloadWithoutCol } = insertPayload;
        const retryResult = await supabase
          .from('employees')
          .insert([payloadWithoutCol])
          .select()
          .single();

        if (!retryResult.error && retryResult.data) {
          if (dataWithOrg.channel_visibility) {
            const visMap = getLocal<Record<string, ChannelVisibility>>(STORAGE_KEYS.VISIBILITY, {});
            visMap[retryResult.data.id] = dataWithOrg.channel_visibility;
            visMap[retryResult.data.slug] = dataWithOrg.channel_visibility;
            setLocal(STORAGE_KEYS.VISIBILITY, visMap);
          }
          return {
            ...retryResult.data,
            card_type: dataWithOrg.card_type,
            channel_visibility: dataWithOrg.channel_visibility
          };
        }
        error = retryResult.error;
      }

      if (!error && data) {
        if (dataWithOrg.channel_visibility) {
          const visMap = getLocal<Record<string, ChannelVisibility>>(STORAGE_KEYS.VISIBILITY, {});
          visMap[data.id] = dataWithOrg.channel_visibility;
          visMap[data.slug] = dataWithOrg.channel_visibility;
          setLocal(STORAGE_KEYS.VISIBILITY, visMap);
        }
        return data;
      }
    }

    const list = getLocal<Employee[]>(STORAGE_KEYS.EMPLOYEES, INITIAL_EMPLOYEES);
    const newEmp: Employee = {
      ...dataWithOrg,
      id: `emp-${Date.now()}`,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };
    list.unshift(newEmp);
    setLocal(STORAGE_KEYS.EMPLOYEES, list);
    if (dataWithOrg.channel_visibility) {
      const visMap = getLocal<Record<string, ChannelVisibility>>(STORAGE_KEYS.VISIBILITY, {});
      visMap[newEmp.id] = dataWithOrg.channel_visibility;
      visMap[newEmp.slug] = dataWithOrg.channel_visibility;
      setLocal(STORAGE_KEYS.VISIBILITY, visMap);
    }
    return newEmp;
  },

  async updateEmployee(id: string, updates: Partial<Employee>): Promise<Employee> {
    if (updates.slug) {
      const slugCheck = await this.getEmployeeBySlug(updates.slug);
      if (slugCheck && slugCheck.id !== id) {
        throw new Error(`The card URL slug "${updates.slug}" is already in use by another card.`);
      }
    }

    if (isSupabaseConfigured && supabase) {
      const updatePayload = {
        ...updates,
        updated_at: new Date().toISOString()
      };

      let { data, error } = await supabase
        .from('employees')
        .update(updatePayload)
        .eq('id', id)
        .select()
        .single();

      if (error && error.message.includes('channel_visibility')) {
        const { channel_visibility, ...payloadWithoutCol } = updatePayload;
        const retryResult = await supabase
          .from('employees')
          .update(payloadWithoutCol)
          .eq('id', id)
          .select()
          .single();

        if (!retryResult.error && retryResult.data) {
          if (updates.channel_visibility) {
            const visMap = getLocal<Record<string, ChannelVisibility>>(STORAGE_KEYS.VISIBILITY, {});
            visMap[id] = updates.channel_visibility;
            visMap[retryResult.data.slug] = updates.channel_visibility;
            setLocal(STORAGE_KEYS.VISIBILITY, visMap);
          }
          return {
            ...retryResult.data,
            channel_visibility: updates.channel_visibility
          };
        }
        error = retryResult.error;
      }

      if (!error && data) {
        if (updates.channel_visibility) {
          const visMap = getLocal<Record<string, ChannelVisibility>>(STORAGE_KEYS.VISIBILITY, {});
          visMap[id] = updates.channel_visibility;
          visMap[data.slug] = updates.channel_visibility;
          setLocal(STORAGE_KEYS.VISIBILITY, visMap);
        }
        return data;
      }
    }

    const list = getLocal<Employee[]>(STORAGE_KEYS.EMPLOYEES, INITIAL_EMPLOYEES);
    const index = list.findIndex(e => e.id === id);
    if (index === -1) throw new Error('Employee not found');
    const updated = {
      ...list[index],
      ...updates,
      updated_at: new Date().toISOString()
    };
    list[index] = updated;
    setLocal(STORAGE_KEYS.EMPLOYEES, list);
    if (updates.channel_visibility) {
      const visMap = getLocal<Record<string, ChannelVisibility>>(STORAGE_KEYS.VISIBILITY, {});
      visMap[id] = updates.channel_visibility;
      visMap[updated.slug] = updates.channel_visibility;
      setLocal(STORAGE_KEYS.VISIBILITY, visMap);
    }
    return updated;
  },

  async deleteEmployee(id: string): Promise<void> {
    if (isSupabaseConfigured && supabase) {
      await supabase.from('employees').delete().eq('id', id);
    }
    const list = getLocal<Employee[]>(STORAGE_KEYS.EMPLOYEES, INITIAL_EMPLOYEES);
    setLocal(STORAGE_KEYS.EMPLOYEES, list.filter(e => e.id !== id));
    const visMap = getLocal<Record<string, ChannelVisibility>>(STORAGE_KEYS.VISIBILITY, {});
    delete visMap[id];
    setLocal(STORAGE_KEYS.VISIBILITY, visMap);
  },

  // --- Card Events & Analytics (Scoped by Organization) ---
  async logEvent(employeeId: string, eventType: CardEventType, metadata: Record<string, unknown> = {}): Promise<void> {
    if (eventType === 'view') {
      const sessionKey = `viewed_${employeeId}`;
      if (sessionStorage.getItem(sessionKey)) return;
      sessionStorage.setItem(sessionKey, '1');
    }

    const allEmps = getLocal<Employee[]>(STORAGE_KEYS.EMPLOYEES, INITIAL_EMPLOYEES);
    const currentEmp = allEmps.find(e => e.id === employeeId);
    const orgId = currentEmp?.organization_id || 'org-zuntra';

    const eventRecord: CardEvent = {
      id: `ev-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      organization_id: orgId,
      employee_id: employeeId,
      event_type: eventType,
      created_at: new Date().toISOString(),
      metadata
    };

    if (isSupabaseConfigured && supabase) {
      supabase.from('card_events').insert([{
        employee_id: employeeId,
        event_type: eventType,
        metadata
      }]).then();
    }

    const events = getLocal<CardEvent[]>(STORAGE_KEYS.EVENTS, []);
    events.push(eventRecord);
    setLocal(STORAGE_KEYS.EVENTS, events);
  },

  // --- Lead Capture (Scoped by Organization) ---
  async exchangeContact(employeeId: string, leadData: Omit<LeadContact, 'id' | 'created_at'>): Promise<void> {
    const allEmps = getLocal<Employee[]>(STORAGE_KEYS.EMPLOYEES, INITIAL_EMPLOYEES);
    const currentEmp = allEmps.find(e => e.id === employeeId);
    const orgId = currentEmp?.organization_id || 'org-zuntra';

    const eventRecord: CardEvent = {
      id: `lead-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      organization_id: orgId,
      employee_id: employeeId,
      event_type: 'exchange_contact',
      created_at: new Date().toISOString(),
      metadata: {
        ...leadData,
        card_type: currentEmp?.card_type || 'business',
      }
    };

    if (isSupabaseConfigured && supabase) {
      supabase.from('leads').insert([{
        employee_id: employeeId,
        full_name: leadData.name,
        email: leadData.email,
        phone: leadData.phone || '',
        company: leadData.company || '',
        note: leadData.note || '',
      }]).then();
    }

    const events = getLocal<CardEvent[]>(STORAGE_KEYS.EVENTS, []);
    events.push(eventRecord);
    setLocal(STORAGE_KEYS.EVENTS, events);
  },

  async getEvents(orgId?: string): Promise<CardEvent[]> {
    const targetOrgId = orgId || await this.getActiveOrganizationId();
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase.from('card_events').select('*').order('created_at', { ascending: false });
      if (!error && data && data.length > 0) {
        setLocal(STORAGE_KEYS.EVENTS, data);
        return data.filter(e => !e.organization_id || e.organization_id === targetOrgId);
      }
    }
    const allEvents = getLocal<CardEvent[]>(STORAGE_KEYS.EVENTS, generateInitialEvents());
    return allEvents.filter(e => !e.organization_id || e.organization_id === targetOrgId);
  },

  async getLeads(orgId?: string): Promise<LeadContact[]> {
    const targetOrgId = orgId || await this.getActiveOrganizationId();
    const emps = await this.getEmployees(targetOrgId);
    const empMap = new Map(emps.map(e => [e.id, e]));

    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase.from('leads').select('*').order('created_at', { ascending: false });
      if (!error && data && data.length > 0) {
        return data
          .filter(l => !l.organization_id || l.organization_id === targetOrgId)
          .map(l => {
            const emp = empMap.get(l.employee_id);
            return {
              id: l.id,
              organization_id: l.organization_id || targetOrgId,
              employee_id: l.employee_id,
              employee_name: emp?.full_name || 'Team Member',
              card_type: l.card_type || emp?.card_type || 'business',
              name: l.full_name || 'Anonymous Contact',
              email: l.email || '',
              phone: l.phone || '',
              company: l.company || '',
              note: l.note || '',
              created_at: l.created_at,
            };
          });
      }
    }

    const events = await this.getEvents(targetOrgId);
    return events
      .filter(e => e.event_type === 'exchange_contact' && e.metadata)
      .map(e => {
        const meta = e.metadata as Record<string, string>;
        const emp = empMap.get(e.employee_id);
        return {
          id: e.id,
          organization_id: e.organization_id || targetOrgId,
          employee_id: e.employee_id,
          employee_name: emp?.full_name || 'Team Member',
          card_type: emp?.card_type || 'business',
          name: meta.name || 'Anonymous Contact',
          email: meta.email || '',
          phone: meta.phone || '',
          company: meta.company || '',
          note: meta.note || '',
          created_at: e.created_at,
        };
      })
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  },

  async getAnalytics(timeframe: '7d' | '30d' | '90d' | 'all' = '30d', orgId?: string): Promise<AnalyticsSummary> {
    const targetOrgId = orgId || await this.getActiveOrganizationId();
    const events = await this.getEvents(targetOrgId);

    const days = timeframe === '7d' ? 7 : timeframe === '30d' ? 30 : timeframe === '90d' ? 90 : 365;
    const cutoff = new Date(Date.now() - days * 86400000);

    const filtered = events.filter(e => new Date(e.created_at) >= cutoff);

    let totalViews = 0;
    let totalQrScans = 0;
    let totalContactSaves = 0;
    let totalShares = 0;
    let totalLinkClicks = 0;

    const eventsByType: Record<CardEventType, number> = {
      view: 0,
      qr_scan: 0,
      save_contact: 0,
      exchange_contact: 0,
      share: 0,
      email_click: 0,
      phone_click: 0,
      linkedin_click: 0,
      website_click: 0,
      calendar_click: 0,
      showcase_click: 0,
    };

    const dateMap = new Map<string, { views: number; interactions: number }>();

    for (let i = days - 1; i >= 0; i--) {
      const d = new Date(Date.now() - i * 86400000);
      const key = d.toISOString().split('T')[0];
      dateMap.set(key, { views: 0, interactions: 0 });
    }

    filtered.forEach(e => {
      const dateKey = e.created_at.split('T')[0];
      const entry = dateMap.get(dateKey) || { views: 0, interactions: 0 };

      if (e.event_type in eventsByType) {
        eventsByType[e.event_type]++;
      }

      if (e.event_type === 'view') {
        totalViews++;
        entry.views++;
      } else {
        entry.interactions++;
        if (e.event_type === 'qr_scan') totalQrScans++;
        else if (e.event_type === 'save_contact') totalContactSaves++;
        else if (e.event_type === 'share') totalShares++;
        else if (e.event_type.endsWith('_click') || e.event_type === 'exchange_contact') {
          totalLinkClicks++;
        }
      }

      dateMap.set(dateKey, entry);
    });

    const eventsByDate = Array.from(dateMap.entries()).map(([date, counts]) => ({
      date,
      views: counts.views,
      interactions: counts.interactions,
    }));

    return {
      totalViews,
      totalQrScans,
      totalContactSaves,
      totalShares,
      totalLinkClicks,
      eventsByDate,
      eventsByType,
    };
  }
};
