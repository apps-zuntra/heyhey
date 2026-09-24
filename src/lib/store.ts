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

// Minimal in-memory data store used by UI components. Replace with real backend integration.
export const dataStore = {
  // User & org
  async getCurrentUser(): Promise<UserProfile> {
    return {
      id: 'usr-default',
      email: 'admin@example.com',
      full_name: 'Admin',
      created_at: new Date().toISOString(),
    };
  },
  async getActiveOrganization(): Promise<Organization | null> {
    return null;
  },

  // Workspace members
  async getWorkspaceMembers(_workspaceId?: string): Promise<WorkspaceMember[]> { return []; },
  async inviteWorkspaceMember(_workspaceId?: string, _email?: string, _role?: string, _name?: string): Promise<void> { /* noop */ },
  async updateWorkspaceMemberRole(_memberId?: string, _newRole?: string): Promise<void> { /* noop */ },
  async removeWorkspaceMember(_memberId?: string): Promise<void> { /* noop */ },

  // Employees
  async getEmployees(): Promise<Employee[]> { return []; },
  async getEmployeeBySlug(_slug: string): Promise<Employee | null> { return null; },
  async createEmployee(_data: Partial<Employee>): Promise<void> { /* noop */ },
  async updateEmployee(_id: string, _updates: Partial<Employee>): Promise<void> { /* noop */ },
  async deleteEmployee(_id: string): Promise<void> { /* noop */ },

  // Departments
  async getDepartments(): Promise<Department[]> { return []; },
  async createDepartment(_name: string, _orgId?: string): Promise<void> { /* noop */ },
  async deleteDepartment(_id: string): Promise<void> { /* noop */ },

  // Company settings & analytics
  async getCompanySettings(): Promise<CompanySettings> { return INITIAL_COMPANY_SETTINGS; },
  async getCompanySettingsForEmployee(_emp?: Employee | null): Promise<CompanySettings> { return INITIAL_COMPANY_SETTINGS; },
  async updateCompanySettings(_updates: Partial<CompanySettings>, _orgId?: string): Promise<void> { /* noop */ },
  async getAnalytics(_timeframe = '30d', _empId?: string): Promise<AnalyticsSummary> { return INITIAL_ANALYTICS; },

  // Events
  async getEventItems(): Promise<EventItem[]> { return []; },
  async getEvents(): Promise<CardEvent[]> { return []; },
  async createEventItem(_data: Partial<EventItem>): Promise<void> { /* noop */ },
  async getEventRegistrations(): Promise<EventRegistration[]> { return []; },
  async addEventRegistration(_data: Partial<EventRegistration>): Promise<void> { /* noop */ },
  async toggleEventCheckIn(_regId: string): Promise<void> { /* noop */ },

  // Leads
  async getLeads(): Promise<LeadContact[]> { return []; },

  // Logging / misc
  async logEvent(_employeeId: string, _type: string, _metadata?: Record<string, unknown>): Promise<void> { /* noop */ },
  async exchangeContact(_employeeId: string, _payload?: Record<string, any>): Promise<void> { /* noop */ },

  // Billing / org updates
  async updateOrganization(_id: string, _updates: Partial<Organization>): Promise<void> { /* noop */ },

  // Admin helpers
  async createWorkspace(_data: Partial<Organization>, _userId?: string): Promise<void> { /* noop */ },
  async initStore(): Promise<void> { /* noop, used by app bootstrap */ },
};

// Named export used by app bootstrap
export async function initStore(): Promise<void> {
  return dataStore.initStore();
}
