import React, { useState, useEffect } from 'react';
import { 
  LayoutDashboard, 
  Building2, 
  CreditCard, 
  BarChart3, 
  Settings, 
  ExternalLink, 
  Menu, 
  X, 
  UserPlus, 
  Sparkles, 
  Users, 
  LogOut,
  Receipt,
  Share2,
  ShieldCheck,
  Calendar
} from 'lucide-react';
import { 
  Employee, 
  Department, 
  CompanySettings, 
  AnalyticsSummary, 
  LeadContact, 
  Organization,
  UserProfile,
  WorkspaceMember,
  EventItem,
  EventRegistration
} from '../../types';
import { CardEvent } from '../../types';
import { dataStore, INITIAL_COMPANY_SETTINGS, INITIAL_ANALYTICS, DEFAULT_ORGANIZATION } from '../../lib/store';
import { useAuth } from '../../lib/auth';
import { OverviewView } from './OverviewView';
import { EmployeesView } from './EmployeesView';
import { DepartmentsView } from './DepartmentsView';
import { AnalyticsView } from './AnalyticsView';
import { CompanySettingsView } from './CompanySettingsView';
import { CardSettingsView } from './CardSettingsView';
import { EmployeeEditorModal } from './EmployeeEditorModal';
import { LeadsView } from './LeadsView';
import { BillingView } from './BillingView';
import { TeamMembersView } from './TeamMembersView';
import { EventsView } from '../events/EventsView';
import { CreateEventModal } from '../events/CreateEventModal';
import { EventDetailModal } from '../events/EventDetailModal';
import { AssetsHubView } from './AssetsHubView';
import { EnterpriseGovernanceView } from './EnterpriseGovernanceView';

const DEFAULT_USER: UserProfile = {
  id: 'usr-admin',
  email: 'admin@company.com',
  full_name: 'Workspace Admin',
  created_at: new Date().toISOString()
};

export const AdminLayout: React.FC = () => {
  const { user: authUser, signOut: authSignOut } = useAuth();
  const [activeTab, setActiveTab] = useState<string>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // User Identity & Session State
  const [currentUser, setCurrentUser] = useState<UserProfile>(authUser || DEFAULT_USER);

  // Scoped Organization State
  const [currentOrg, setCurrentOrg] = useState<Organization | null>(null);
  const [workspaceMembers, setWorkspaceMembers] = useState<WorkspaceMember[]>([]);

  // Core Scoped Workspace Data
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [company, setCompany] = useState<CompanySettings>(INITIAL_COMPANY_SETTINGS);
  const [analytics, setAnalytics] = useState<AnalyticsSummary>(INITIAL_ANALYTICS);
  const [leads, setLeads] = useState<LeadContact[]>([]);
  const [eventCounts, setEventCounts] = useState<Record<string, number>>({});
  const [eventItems, setEventItems] = useState<EventItem[]>([]);
  const [eventRegistrations, setEventRegistrations] = useState<EventRegistration[]>([]);
  const [createEventModalOpen, setCreateEventModalOpen] = useState(false);
  const [selectedEventForDetail, setSelectedEventForDetail] = useState<EventItem | null>(null);
  const [loading, setLoading] = useState(true);

  // Editor Modal State
  const [modalOpen, setModalOpen] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState<Employee | null>(null);

  // Load all admin data for the active organization & user
  const refreshData = async () => {
    try {
      const user = await dataStore.getCurrentUser();
      setCurrentUser(user);
      setCurrentOrg(await dataStore.getActiveOrganization());

      const [
        membersList,
        empList, 
        deptList, 
        compSettings, 
        analyticsData, 
        events, 
        leadsList,
        hubEvents,
        regsList
      ] = await Promise.all([
        dataStore.getWorkspaceMembers(),
        dataStore.getEmployees(),
        dataStore.getDepartments(),
        dataStore.getCompanySettings(),
        dataStore.getAnalytics('30d'),
        dataStore.getEvents(),
        dataStore.getLeads(),
        dataStore.getEventItems(),
        dataStore.getEventRegistrations(),
      ]);

      setWorkspaceMembers(membersList || []);
      setEmployees(empList || []);
      setDepartments(deptList || []);
      setCompany(compSettings || INITIAL_COMPANY_SETTINGS);
      setAnalytics(analyticsData);
      setLeads(leadsList || []);
      setEventItems(hubEvents || []);
      setEventRegistrations(regsList || []);

      // Calculate view counts per employee
      const counts: Record<string, number> = {};
      (events || []).forEach((e: CardEvent) => {
        if (e.event_type === 'view') {
          counts[e.employee_id] = (counts[e.employee_id] || 0) + 1;
        }
      });
      setEventCounts(counts);
    } catch (err) {
      console.error('Failed to load admin data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refreshData();
  }, []);

  const handleSignOut = async () => {
    try {
      await authSignOut();
      window.location.href = '/login';
    } catch (err) {
      console.error('Sign out error:', err);
    }
  };

  const handleOpenAdd = () => {
    setEditingEmployee(null);
    setModalOpen(true);
  };

  const handleOpenEdit = (emp: Employee) => {
    setEditingEmployee(emp);
    setModalOpen(true);
  };

  const handleSaveEmployee = async (data: Partial<Employee>) => {
    if (editingEmployee) {
      await dataStore.updateEmployee(editingEmployee.id, data);
    } else {
      await dataStore.createEmployee({
        ...data,
        organization_id: DEFAULT_ORGANIZATION.id,
      } as Omit<Employee, 'id' | 'created_at' | 'updated_at'>);
    }
    await refreshData();
  };

  const handleToggleStatus = async (emp: Employee) => {
    await dataStore.updateEmployee(emp.id, { is_active: !emp.is_active });
    await refreshData();
  };

  const handleDeleteEmployee = async (emp: Employee) => {
    const confirmDelete = window.confirm(
      `Are you sure you want to permanently delete "${emp.full_name}"? This cannot be undone.`
    );
    if (!confirmDelete) return;
    await dataStore.deleteEmployee(emp.id);
    await refreshData();
  };

  const handleCreateDepartment = async (name: string) => {
    await dataStore.createDepartment(name, currentOrg?.id);
    await dataStore.createDepartment(name, DEFAULT_ORGANIZATION.id);
    await refreshData();
  };

  const handleDeleteDepartment = async (id: string) => {
    const confirmDelete = window.confirm('Delete this department?');
    if (!confirmDelete) return;
    await dataStore.deleteDepartment(id);
    await refreshData();
  };

  const handleSaveCompanySettings = async (updates: Partial<CompanySettings>) => {
    await dataStore.updateCompanySettings(updates, currentOrg?.id);
    await dataStore.updateCompanySettings(updates, DEFAULT_ORGANIZATION.id);
    await refreshData();
  };

  const handleCreateEvent = async (data: Omit<EventItem, 'id' | 'created_at'>) => {
    await dataStore.createEventItem({
      ...data,
      organization_id: DEFAULT_ORGANIZATION.id,
    });
    setCreateEventModalOpen(false);
    await refreshData();
  };

  const handleToggleCheckIn = async (regId: string) => {
    await dataStore.toggleEventCheckIn(regId);
    await refreshData();
  };

  const handleAddRegistration = async (regData: Omit<EventRegistration, 'id' | 'created_at' | 'checked_in'>) => {
    await dataStore.addEventRegistration(regData);
    await refreshData();
  };

  const navItems = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'employees', label: 'My Cards & Team', icon: CreditCard, badge: employees.length },
    { id: 'leads', label: 'Contacts & Leads', icon: UserPlus, badge: leads.length },
    { id: 'events', label: 'Events Hub', icon: Calendar, badge: eventItems.length },
    { id: 'assets', label: 'Signature & Assets', icon: Share2 },
    { id: 'team', label: 'Team Members', icon: Users, badge: workspaceMembers.length },
    { id: 'departments', label: 'Departments / Groups', icon: Building2, badge: departments.length },
    { id: 'card-settings', label: 'Card Themes & Styling', icon: Sparkles },
    { id: 'analytics', label: 'Analytics & Insights', icon: BarChart3 },
    { id: 'enterprise', label: 'Enterprise Governance', icon: ShieldCheck },
    { id: 'billing', label: 'Billing & Plans', icon: Receipt },
    { id: 'company-settings', label: 'Workspace Branding', icon: Settings },
  ];

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FAF9F5] flex items-center justify-center p-6 text-[#6C6A64]">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 rounded-full border-2 border-[#CC785C] border-t-transparent animate-spin" />
          <span className="text-sm font-sans tracking-tight">Syncing SaaS workspace & account...</span>
        </div>
      </div>
    );
  }

  if (!currentOrg) {
    return <div className="min-h-screen bg-[#FAF9F5] flex items-center justify-center p-6">
      <div className="max-w-md space-y-4">
        <h1 className="text-2xl font-serif">Create your workspace</h1>
        <p className="text-sm text-[#6C6A64]">No workspace is available for your account.</p>
        <button className="px-4 py-2 rounded-lg bg-[#141413] text-white" onClick={async () => {
          const name = window.prompt('Workspace name');
          if (!name?.trim() || !authUser) return;
          try {
            await dataStore.createWorkspace({
              name: name.trim(), slug: `${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Date.now()}`,
              purpose: 'business', logo_url: '', website: '', primary_color: '#CC785C',
              secondary_color: '#D97706', plan_tier: 'starter', card_limit: 10,
            }, authUser.id);
            await refreshData();
          } catch (error) { alert((error as Error).message); }
        }}>Create workspace</button>
        <button className="block text-sm underline" onClick={authSignOut}>Sign out</button>
      </div>
    </div>;
  }

  return (
    <div className="min-h-screen bg-[#FAF9F5] flex flex-col md:flex-row font-sans">
      {/* Mobile Top Header */}
      <div className="md:hidden bg-white border-b border-[#E6DFD8] p-4 flex items-center justify-between sticky top-0 z-30">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-[#141413] text-[#FAF9F5] flex items-center justify-center font-serif text-sm font-bold shadow-xs">
            Z
          </div>
          <span className="font-serif text-base tracking-tight font-medium text-[#141413]">
            Zuntra Digital Cards
          </span>
        </div>
        <button
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className="p-2 rounded-lg border border-[#E6DFD8] text-[#141413] hover:bg-[#FAF9F5]"
        >
          {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>

      {/* Sidebar Navigation */}
      <aside
        className={`${
          mobileMenuOpen ? 'block' : 'hidden'
        } md:block w-full md:w-68 bg-white border-r border-[#E6DFD8] flex flex-col justify-between shrink-0 md:min-h-screen md:sticky md:top-0 p-5 z-20`}
      >
        <div>
          {/* Clean Brand Header */}
          <div className="pb-5 mb-5 border-b border-[#E6DFD8] flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#141413] text-[#FAF9F5] flex items-center justify-center font-serif text-base font-bold shadow-xs shrink-0">
              Z
            </div>
            <div>
              <span className="font-serif text-base tracking-tight font-medium text-[#141413] block leading-none">
                Zuntra
              </span>
              <span className="text-[10px] font-mono uppercase tracking-wider text-[#8E8B82] block mt-1">
                Digital Cards
              </span>
            </div>
          </div>

          {/* Navigation Links */}
          <nav className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    setActiveTab(item.id);
                    setMobileMenuOpen(false);
                  }}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-medium transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-[#141413] text-[#FAF9F5] font-semibold shadow-2xs'
                      : 'text-[#6C6A64] hover:text-[#141413] hover:bg-[#FAF9F5]'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <Icon size={16} className={isActive ? 'text-[#CC785C]' : 'text-[#8E8B82]'} />
                    <span>{item.label}</span>
                  </div>
                  {item.badge !== undefined && (
                    <span
                      className={`text-[10px] font-mono px-2 py-0.5 rounded-full ${
                        isActive
                          ? 'bg-[#252320] text-[#CC785C]'
                          : 'bg-[#F5F0E8] text-[#8E8B82]'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Sidebar Footer: Live Preview Link + User Account Switcher */}
        <div className="mt-8 pt-4 border-t border-[#E6DFD8] space-y-3">
          {/* Quick Preview Shortcut */}
          {employees[0] && (
            <a
              href={`/card/${employees[0].slug}`}
              target="_blank"
              rel="noreferrer"
              className="flex items-center justify-between w-full p-2.5 rounded-xl bg-[#FAF9F5] border border-[#E6DFD8] text-xs text-[#141413] hover:border-[#141413] transition-colors shadow-2xs"
            >
              <span className="truncate font-medium">Preview Live Card</span>
              <ExternalLink size={13} className="text-[#8E8B82] shrink-0" />
            </a>
          )}

          {/* User Profile Bar with Direct 1-Click Sign Out */}
          <div className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-[#FAF9F5] border border-[#E6DFD8]">
            <div className="flex items-center gap-2.5 min-w-0">
              {currentUser.avatar_url ? (
                <img
                  src={currentUser.avatar_url}
                  alt={currentUser.full_name}
                  className="w-7 h-7 rounded-full object-cover border border-[#E6DFD8] shrink-0"
                />
              ) : (
                <div className="w-7 h-7 rounded-full bg-[#141413] text-white flex items-center justify-center font-serif text-xs font-bold shrink-0">
                  {currentUser.full_name.charAt(0)}
                </div>
              )}
              <div className="min-w-0">
                <div className="text-xs font-semibold text-[#141413] truncate">
                  {currentUser.full_name}
                </div>
                <div className="text-[10px] text-[#8E8B82] truncate font-mono">
                  {currentUser.email}
                </div>
              </div>
            </div>

            <button
              onClick={handleSignOut}
              className="p-1.5 rounded-lg text-[#8E8B82] hover:text-[#B91C1C] hover:bg-[#FEF2F2] transition-colors cursor-pointer shrink-0"
              title="Sign Out"
            >
              <LogOut size={16} />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Admin Workspace Content */}
      <main className="flex-1 p-5 sm:p-8 lg:p-10 max-w-7xl">
        {activeTab === 'overview' && (
          <OverviewView
            employees={employees}
            analytics={analytics}
            company={company}
            onNavigate={(tab) => setActiveTab(tab)}
            onAddEmployee={handleOpenAdd}
          />
        )}

        {activeTab === 'employees' && (
          <EmployeesView
            employees={employees}
            departments={departments}
            company={company}
            eventCounts={eventCounts}
            onAddEmployee={handleOpenAdd}
            onEditEmployee={handleOpenEdit}
            onToggleStatus={handleToggleStatus}
            onDeleteEmployee={handleDeleteEmployee}
          />
        )}

        {activeTab === 'leads' && (
          <LeadsView leads={leads} employees={employees} />
        )}

        {activeTab === 'team' && (
          <TeamMembersView
            currentOrg={currentOrg}
            currentUser={currentUser}
            onRefreshWorkspace={refreshData}
          />
        )}

        {activeTab === 'departments' && (
          <DepartmentsView
            departments={departments}
            onCreateDepartment={handleCreateDepartment}
            onDeleteDepartment={handleDeleteDepartment}
          />
        )}

        {activeTab === 'events' && (
          <EventsView
            company={company}
            events={eventItems}
            registrations={eventRegistrations}
            onOpenCreateModal={() => setCreateEventModalOpen(true)}
            onSelectEvent={(evt) => setSelectedEventForDetail(evt)}
          />
        )}

        {activeTab === 'assets' && (
          <AssetsHubView
            employees={employees}
            company={company}
          />
        )}

        {activeTab === 'card-settings' && <CardSettingsView />}

        {activeTab === 'analytics' && <AnalyticsView employees={employees} />}

        {activeTab === 'enterprise' && (
          <EnterpriseGovernanceView
            company={company}
            departments={departments}
            onSaveCompany={handleSaveCompanySettings}
          />
        )}

        {activeTab === 'billing' && (
          <BillingView
            currentOrg={currentOrg}
            employeeCount={employees.length}
            onRefresh={refreshData}
          />
        )}

        {activeTab === 'company-settings' && (
          <CompanySettingsView
            settings={company}
            onSave={handleSaveCompanySettings}
          />
        )}
      </main>

      {/* Add / Edit Card Modal with Real-time Card Archetypes Preview */}
      <EmployeeEditorModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onSave={handleSaveEmployee}
        employee={editingEmployee}
        departments={departments}
        company={company}
      />

      {/* Create Event Modal */}
      <CreateEventModal
        isOpen={createEventModalOpen}
        onClose={() => setCreateEventModalOpen(false)}
        onCreate={handleCreateEvent}
      />

      {/* Event Details & Attendees Management Modal */}
      <EventDetailModal
        isOpen={Boolean(selectedEventForDetail)}
        onClose={() => setSelectedEventForDetail(null)}
        event={selectedEventForDetail}
        registrations={eventRegistrations.filter(r => r.event_id === selectedEventForDetail?.id)}
        onToggleCheckIn={handleToggleCheckIn}
        onAddRegistration={handleAddRegistration}
      />
    </div>
  );
};
