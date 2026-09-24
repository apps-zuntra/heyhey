import {
  UserProfile,
  CompanySettings,
  AnalyticsSummary,
  Employee,
  Department,
  WorkspaceMember,
  EventItem,
  EventRegistration,
  LeadContact,
  CardEvent,
  Organization,
} from '../types';

// ──────────────────────────────────────────────────────────────────
// Storage keys
// ──────────────────────────────────────────────────────────────────
const KEYS = {
  EMPLOYEES: 'zuntra_db_employees',
  DEPARTMENTS: 'zuntra_db_departments',
  COMPANY: 'zuntra_db_company_settings',
  EVENTS: 'zuntra_db_event_items',
  REGISTRATIONS: 'zuntra_db_event_registrations',
  LEADS: 'zuntra_db_leads',
  CARD_EVENTS: 'zuntra_db_card_events',
  SESSION: 'zuntra_auth_session',
  USER_ACCOUNTS: 'zuntra_db_user_accounts',
  CURRENT_USER_ID: 'zuntra_current_user_id',
  ACTIVE_ORG_ID: 'zuntra_active_org_id',
};

// ──────────────────────────────────────────────────────────────────
// Generic localStorage helpers
// ──────────────────────────────────────────────────────────────────
function ls_get<T>(key: string): T[] {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function ls_get_obj<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return { ...fallback, ...JSON.parse(raw) };
  } catch {
    return fallback;
  }
}

function ls_set(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (e) {
    console.warn('localStorage write failed:', e);
  }
}

// ──────────────────────────────────────────────────────────────────
// Default values
// ──────────────────────────────────────────────────────────────────
export const INITIAL_COMPANY_SETTINGS: CompanySettings = {
  id: 'company-default',
  company_name: 'Your Company',
  logo_url: '',
  website: '',
  primary_color: '#CC785C',
  secondary_color: '#D97706',
  default_bio: '',
  default_theme: 'ivory',
};

export const DEFAULT_ORGANIZATION: Organization = {
  id: 'org-default',
  name: 'Default Organization',
  slug: 'default-organization',
  purpose: undefined,
  owner_id: 'usr-default',
  logo_url: '',
  website: '',
  primary_color: '#CC785C',
  secondary_color: '#D97706',
  default_bio: '',
  default_theme: 'ivory',
  plan_tier: 'starter',
  card_limit: 10,
  created_at: new Date().toISOString(),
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

// ──────────────────────────────────────────────────────────────────
// Data store — localStorage-backed CRUD
// ──────────────────────────────────────────────────────────────────
export const dataStore = {
  // ── User & Org ──────────────────────────────────────────────────
  async getCurrentUser(): Promise<UserProfile> {
    try {
      const sessRaw = localStorage.getItem(KEYS.SESSION);
      if (sessRaw) {
        const sess = JSON.parse(sessRaw);
        if (sess?.user?.email) return sess.user;
      }
      const currentUserId = localStorage.getItem(KEYS.CURRENT_USER_ID);
      const accountsRaw = localStorage.getItem(KEYS.USER_ACCOUNTS);
      if (accountsRaw) {
        const accounts = JSON.parse(accountsRaw);
        if (Array.isArray(accounts) && accounts.length > 0) {
          const match = currentUserId
            ? accounts.find((a: any) => a.id === currentUserId)
            : accounts[0];
          if (match) {
            return {
              id: match.id,
              email: match.email,
              full_name: match.full_name,
              avatar_url: match.avatar_url,
              created_at: match.created_at || new Date().toISOString(),
            };
          }
        }
      }
    } catch (e) {
      console.warn('getCurrentUser error:', e);
    }
    return {
      id: 'usr-default',
      email: 'user@company.com',
      full_name: 'Workspace User',
      created_at: new Date().toISOString(),
    };
  },

  async getActiveOrganization(): Promise<Organization | null> {
    return DEFAULT_ORGANIZATION;
  },

  // ── Workspace members (single-tenant — noops) ────────────────────
  async getWorkspaceMembers(_workspaceId?: string): Promise<WorkspaceMember[]> { return []; },
  async inviteWorkspaceMember(_workspaceId?: string, _email?: string, _role?: string, _name?: string): Promise<void> { /* noop */ },
  async updateWorkspaceMemberRole(_memberId?: string, _newRole?: string): Promise<void> { /* noop */ },
  async removeWorkspaceMember(_memberId?: string): Promise<void> { /* noop */ },

  // ── Employees ───────────────────────────────────────────────────
  async getEmployees(): Promise<Employee[]> {
    return ls_get<Employee>(KEYS.EMPLOYEES);
  },

  async getEmployeeBySlug(slug: string): Promise<Employee | null> {
    const list = ls_get<Employee>(KEYS.EMPLOYEES);
    return list.find((e) => e.slug === slug) || null;
  },

  async createEmployee(data: Partial<Employee>): Promise<void> {
    const list = ls_get<Employee>(KEYS.EMPLOYEES);
    const now = new Date().toISOString();
    const newEmployee: Employee = {
      id: `emp-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      organization_id: DEFAULT_ORGANIZATION.id,
      employee_id: data.employee_id || `EMP-${Date.now()}`,
      card_type: data.card_type || 'business',
      full_name: data.full_name || '',
      slug: data.slug || `emp-${Date.now()}`,
      profile_photo_url: data.profile_photo_url || '',
      cover_photo_url: data.cover_photo_url || '',
      job_title: data.job_title || '',
      department_id: data.department_id || '',
      department_name: data.department_name || '',
      bio: data.bio || '',
      location: data.location || '',
      email: data.email || '',
      phone: data.phone || '',
      linkedin_url: data.linkedin_url || '',
      website_url: data.website_url || '',
      whatsapp_number: data.whatsapp_number || '',
      calendar_url: data.calendar_url || '',
      channel_visibility: data.channel_visibility,
      theme_preference: data.theme_preference || 'ivory',
      card_template: data.card_template || 'minimal',
      is_active: data.is_active !== undefined ? data.is_active : true,
      created_at: now,
      updated_at: now,
      event_details: data.event_details,
      product_details: data.product_details,
      creator_details: data.creator_details,
    } as Employee;
    list.push(newEmployee);
    ls_set(KEYS.EMPLOYEES, list);
  },

  async updateEmployee(id: string, updates: Partial<Employee>): Promise<void> {
    const list = ls_get<Employee>(KEYS.EMPLOYEES);
    const idx = list.findIndex((e) => e.id === id);
    if (idx !== -1) {
      list[idx] = { ...list[idx], ...updates, updated_at: new Date().toISOString() };
      ls_set(KEYS.EMPLOYEES, list);
    }
  },

  async deleteEmployee(id: string): Promise<void> {
    const list = ls_get<Employee>(KEYS.EMPLOYEES).filter((e) => e.id !== id);
    ls_set(KEYS.EMPLOYEES, list);
  },

  // ── Departments ─────────────────────────────────────────────────
  async getDepartments(): Promise<Department[]> {
    const list = ls_get<Department>(KEYS.DEPARTMENTS);
    if (list.length === 0) {
      const initial: Department[] = [
        { id: 'dept-eng', organization_id: DEFAULT_ORGANIZATION.id, name: 'Engineering', created_at: new Date().toISOString() },
        { id: 'dept-exec', organization_id: DEFAULT_ORGANIZATION.id, name: 'Executive Leadership', created_at: new Date().toISOString() },
        { id: 'dept-sales', organization_id: DEFAULT_ORGANIZATION.id, name: 'Sales & Growth', created_at: new Date().toISOString() },
        { id: 'dept-design', organization_id: DEFAULT_ORGANIZATION.id, name: 'Product & Design', created_at: new Date().toISOString() },
      ];
      ls_set(KEYS.DEPARTMENTS, initial);
      return initial;
    }
    return list;
  },

  async createDepartment(name: string, orgId?: string): Promise<void> {
    const trimmed = name.trim();
    if (!trimmed) {
      throw new Error('Please enter a department name');
    }
    const list = await dataStore.getDepartments();
    // Check duplicate
    if (list.some((d) => d.name.toLowerCase() === trimmed.toLowerCase())) {
      throw new Error(`Department "${trimmed}" already exists.`);
    }
    list.push({
      id: `dept-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      organization_id: orgId || DEFAULT_ORGANIZATION.id,
      name: trimmed,
      created_at: new Date().toISOString(),
    });
    ls_set(KEYS.DEPARTMENTS, list);
  },

  async deleteDepartment(id: string): Promise<void> {
    const list = ls_get<Department>(KEYS.DEPARTMENTS).filter((d) => d.id !== id);
    ls_set(KEYS.DEPARTMENTS, list);
  },

  // ── Company settings ────────────────────────────────────────────
  async getCompanySettings(): Promise<CompanySettings> {
    return ls_get_obj<CompanySettings>(KEYS.COMPANY, INITIAL_COMPANY_SETTINGS);
  },

  async getCompanySettingsForEmployee(_emp?: Employee | null): Promise<CompanySettings> {
    return ls_get_obj<CompanySettings>(KEYS.COMPANY, INITIAL_COMPANY_SETTINGS);
  },

  async updateCompanySettings(updates: Partial<CompanySettings>, _orgId?: string): Promise<void> {
    const current = ls_get_obj<CompanySettings>(KEYS.COMPANY, INITIAL_COMPANY_SETTINGS);
    ls_set(KEYS.COMPANY, { ...current, ...updates });
  },

  async getAnalytics(_timeframe = '30d', _empId?: string): Promise<AnalyticsSummary> {
    // Derive analytics from persisted card events
    const events = ls_get<CardEvent>(KEYS.CARD_EVENTS);
    const summary = { ...INITIAL_ANALYTICS };
    for (const ev of events) {
      const t = ev.event_type;
      if (t === 'view') summary.totalViews++;
      else if (t === 'qr_scan') summary.totalQrScans++;
      else if (t === 'save_contact') summary.totalContactSaves++;
      else if (t === 'share') summary.totalShares++;
      else if (['email_click','phone_click','linkedin_click','website_click','calendar_click'].includes(t)) summary.totalLinkClicks++;
      if (summary.eventsByType[t] !== undefined) summary.eventsByType[t]++;
    }
    return summary;
  },

  // ── Event Items ─────────────────────────────────────────────────
  async getEventItems(): Promise<EventItem[]> {
    return ls_get<EventItem>(KEYS.EVENTS);
  },

  async getEvents(): Promise<CardEvent[]> {
    return ls_get<CardEvent>(KEYS.CARD_EVENTS);
  },

  async createEventItem(data: Partial<EventItem>): Promise<void> {
    const list = ls_get<EventItem>(KEYS.EVENTS);
    const now = new Date().toISOString();
    list.push({
      id: `evt-${Date.now()}`,
      organization_id: DEFAULT_ORGANIZATION.id,
      created_at: now,
      updated_at: now,
      ...data,
    } as EventItem);
    ls_set(KEYS.EVENTS, list);
  },

  async getEventRegistrations(): Promise<EventRegistration[]> {
    return ls_get<EventRegistration>(KEYS.REGISTRATIONS);
  },

  async addEventRegistration(data: Partial<EventRegistration>): Promise<void> {
    const list = ls_get<EventRegistration>(KEYS.REGISTRATIONS);
    list.push({
      id: `reg-${Date.now()}`,
      checked_in: false,
      created_at: new Date().toISOString(),
      ...data,
    } as EventRegistration);
    ls_set(KEYS.REGISTRATIONS, list);
  },

  async toggleEventCheckIn(regId: string): Promise<void> {
    const list = ls_get<EventRegistration>(KEYS.REGISTRATIONS);
    const idx = list.findIndex((r) => r.id === regId);
    if (idx !== -1) {
      list[idx].checked_in = !list[idx].checked_in;
      if (list[idx].checked_in) list[idx].checked_in_at = new Date().toISOString();
      ls_set(KEYS.REGISTRATIONS, list);
    }
  },

  // ── Leads ────────────────────────────────────────────────────────
  async getLeads(): Promise<LeadContact[]> {
    return ls_get<LeadContact>(KEYS.LEADS);
  },

  // ── Logging ──────────────────────────────────────────────────────
  async logEvent(employeeId: string, type: string, metadata?: Record<string, unknown>): Promise<void> {
    const list = ls_get<CardEvent>(KEYS.CARD_EVENTS);
    list.push({
      id: `cev-${Date.now()}`,
      organization_id: DEFAULT_ORGANIZATION.id,
      employee_id: employeeId,
      event_type: type as CardEvent['event_type'],
      created_at: new Date().toISOString(),
      metadata,
    });
    // Keep at most 5000 events to avoid storage bloat
    if (list.length > 5000) list.splice(0, list.length - 5000);
    ls_set(KEYS.CARD_EVENTS, list);
  },

  async exchangeContact(employeeId: string, payload?: Record<string, any>): Promise<void> {
    const list = ls_get<LeadContact>(KEYS.LEADS);
    list.push({
      id: `lead-${Date.now()}`,
      employee_id: employeeId,
      created_at: new Date().toISOString(),
      ...payload,
    } as LeadContact);
    ls_set(KEYS.LEADS, list);
  },

  // ── Billing / Org updates ────────────────────────────────────────
  async updateOrganization(_id: string, updates: Partial<Organization>): Promise<void> {
    Object.assign(DEFAULT_ORGANIZATION, updates);
  },

  // ── Admin helpers ────────────────────────────────────────────────
  async createWorkspace(_data: Partial<Organization>, _userId?: string): Promise<void> { /* noop */ },
  async initStore(): Promise<void> { /* handled by top-level initStore() */ },
};

export default DEFAULT_ORGANIZATION;

// Named export used by app bootstrap
export async function initStore(): Promise<void> {
  try {
    const SESSION_KEY = KEYS.SESSION;
    const CURRENT_USER_KEY = KEYS.CURRENT_USER_ID;
    const ACTIVE_ORG_KEY = KEYS.ACTIVE_ORG_ID;

    let currentUserId = localStorage.getItem(CURRENT_USER_KEY) || '';
    if (!currentUserId) {
      try {
        const sessRaw = localStorage.getItem(SESSION_KEY);
        if (sessRaw) {
          const sess = JSON.parse(sessRaw);
          if (sess?.user?.id) currentUserId = sess.user.id;
        }
      } catch { /* ignore */ }
    }

    if (currentUserId) DEFAULT_ORGANIZATION.owner_id = currentUserId;
    try {
      localStorage.setItem(ACTIVE_ORG_KEY, DEFAULT_ORGANIZATION.id);
    } catch { /* ignore */ }
  } catch (err) {
    console.warn('initStore failed:', err);
  }
}
