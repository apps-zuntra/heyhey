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
  Layers, 
  Users, 
  ChevronDown, 
  Check, 
  LogIn,
  Receipt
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
  MemberRole
} from '../../types';
import { 
  dataStore, 
  INITIAL_COMPANY_SETTINGS, 
  INITIAL_ANALYTICS, 
  INITIAL_ORGANIZATIONS
} from '../../lib/store';
import { OverviewView } from './OverviewView';
import { EmployeesView } from './EmployeesView';
import { DepartmentsView } from './DepartmentsView';
import { AnalyticsView } from './AnalyticsView';
import { CompanySettingsView } from './CompanySettingsView';
import { CardSettingsView } from './CardSettingsView';
import { EmployeeEditorModal } from './EmployeeEditorModal';
import { LeadsView } from './LeadsView';
import { WorkspaceSwitcher } from './WorkspaceSwitcher';
import { BillingView } from './BillingView';
import { TeamMembersView } from './TeamMembersView';

const DEFAULT_USER: UserProfile = {
  id: 'usr-admin',
  email: 'admin@company.com',
  full_name: 'Workspace Admin',
  created_at: new Date().toISOString()
};

export const AdminLayout: React.FC = () => {
  const [activeTab, setActiveTab] = useState<string>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // User Identity & Session State
  const [currentUser, setCurrentUser] = useState<UserProfile>(DEFAULT_USER);
  const [usersList, setUsersList] = useState<UserProfile[]>([]);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [loginModalOpen, setLoginModalOpen] = useState(false);
  const [loginEmail, setLoginEmail] = useState('');
  const [loginName, setLoginName] = useState('');

  // Multi-Tenant Workspaces (Scoped to Current User)
  const [organizations, setOrganizations] = useState<Organization[]>(INITIAL_ORGANIZATIONS);
  const [currentOrg, setCurrentOrg] = useState<Organization>(INITIAL_ORGANIZATIONS[0]);
  const [workspaceMembers, setWorkspaceMembers] = useState<WorkspaceMember[]>([]);

  // Core Scoped Workspace Data
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [company, setCompany] = useState<CompanySettings>(INITIAL_COMPANY_SETTINGS);
  const [analytics, setAnalytics] = useState<AnalyticsSummary>(INITIAL_ANALYTICS);
  const [leads, setLeads] = useState<LeadContact[]>([]);
  const [eventCounts, setEventCounts] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);

  // Editor Modal State
  const [modalOpen, setModalOpen] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState<Employee | null>(null);

  // Load all admin data for the active organization & user
  const refreshData = async () => {
    try {
      const user = await dataStore.getCurrentUser();
      const allUsers = await dataStore.getUsers();
      setCurrentUser(user);
      setUsersList(allUsers);

      const [
        userOrgsList,
        activeOrgData,
        membersList,
        empList, 
        deptList, 
        compSettings, 
        analyticsData, 
        events, 
        leadsList
      ] = await Promise.all([
        dataStore.getWorkspacesForUser(user.id),
        dataStore.getActiveOrganization(),
        dataStore.getWorkspaceMembers(),
        dataStore.getEmployees(),
        dataStore.getDepartments(),
        dataStore.getCompanySettings(),
        dataStore.getAnalytics('30d'),
        dataStore.getEvents(),
        dataStore.getLeads(),
      ]);

      setOrganizations(userOrgsList || INITIAL_ORGANIZATIONS);
      setCurrentOrg(activeOrgData || INITIAL_ORGANIZATIONS[0]);
      setWorkspaceMembers(membersList || []);
      setEmployees(empList || []);
      setDepartments(deptList || []);
      setCompany(compSettings || INITIAL_COMPANY_SETTINGS);
      setAnalytics(analyticsData);
      setLeads(leadsList || []);

      // Calculate view counts per employee
      const counts: Record<string, number> = {};
      (events || []).forEach((e) => {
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

  const handleSwitchWorkspace = async (orgId: string) => {
    setLoading(true);
    try {
      await dataStore.setActiveOrganization(orgId);
      await refreshData();
    } catch (err) {
      console.error('Failed to switch workspace:', err);
      setLoading(false);
    }
  };

  const handleSwitchUser = async (userId: string) => {
    setLoading(true);
    setUserMenuOpen(false);
    try {
      await dataStore.setCurrentUser(userId);
      await refreshData();
    } catch (err) {
      console.error('Failed to switch user account:', err);
      setLoading(false);
    }
  };

  const handleLoginOrRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!loginEmail.trim()) return;
    setLoading(true);
    try {
      await dataStore.registerOrLogin(loginEmail.trim(), loginName.trim() || undefined);
      setLoginModalOpen(false);
      setLoginEmail('');
      setLoginName('');
      await refreshData();
    } catch (err) {
      console.error('Login error:', err);
    } finally {
      setLoading(false);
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
        organization_id: currentOrg.id,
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
    await dataStore.createDepartment(name, currentOrg.id);
    await refreshData();
  };

  const handleDeleteDepartment = async (id: string) => {
    const confirmDelete = window.confirm('Delete this department?');
    if (!confirmDelete) return;
    await dataStore.deleteDepartment(id);
    await refreshData();
  };

  const handleSaveCompanySettings = async (updates: Partial<CompanySettings>) => {
    await dataStore.updateCompanySettings(updates, currentOrg.id);
    await refreshData();
  };

  // Find user's role in this workspace
  const currentMember = workspaceMembers.find(m => m.user_id === currentUser.id);
  const userRole: MemberRole = currentOrg.owner_id === currentUser.id 
    ? 'owner' 
    : currentMember?.role || 'member';

  const navItems = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'employees', label: 'Cards & Passes', icon: CreditCard, badge: employees.length },
    { id: 'leads', label: 'Captured Leads', icon: UserPlus, badge: leads.length },
    { id: 'team', label: 'Team & Members', icon: Users, badge: workspaceMembers.length },
    { id: 'departments', label: 'Categories / Teams', icon: Building2, badge: departments.length },
    { id: 'card-settings', label: 'Card Themes & Styling', icon: Sparkles },
    { id: 'analytics', label: 'Analytics & Insights', icon: BarChart3 },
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

  return (
    <div className="min-h-screen bg-[#FAF9F5] flex flex-col md:flex-row font-sans">
      {/* Mobile Top Header */}
      <div className="md:hidden bg-white border-b border-[#E6DFD8] p-4 flex items-center justify-between sticky top-0 z-30">
        <div className="flex items-center gap-2 max-w-[70%]">
          <WorkspaceSwitcher
            currentOrg={currentOrg}
            organizations={organizations}
            currentUser={currentUser}
            userRole={userRole}
            onSwitch={handleSwitchWorkspace}
            onRefresh={refreshData}
          />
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
          {/* SaaS Header & 1-Click Workspace Switcher */}
          <div className="pb-4 mb-4 border-b border-[#E6DFD8]">
            <div className="flex items-center justify-between mb-2.5 px-1">
              <span className="text-[10px] font-mono tracking-widest uppercase text-[#8E8B82] font-semibold flex items-center gap-1.5">
                <Layers size={12} className="text-[#CC785C]" />
                <span>Workspace</span>
              </span>
              <span className="text-[9px] font-mono uppercase bg-[#141413] text-[#FAF9F5] px-1.5 py-0.5 rounded font-bold">
                Multi-Tenant
              </span>
            </div>

            {/* 1-Click Workspace Switcher */}
            <WorkspaceSwitcher
              currentOrg={currentOrg}
              organizations={organizations}
              currentUser={currentUser}
              userRole={userRole}
              onSwitch={handleSwitchWorkspace}
              onRefresh={refreshData}
            />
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

          {/* User Account Bar & Switcher (Slack / Notion Style) */}
          <div className="relative">
            <button
              onClick={() => setUserMenuOpen(!userMenuOpen)}
              className="w-full flex items-center justify-between gap-2.5 p-2 rounded-xl bg-[#FAF9F5] hover:bg-[#F2ECE4] border border-[#E6DFD8] text-left transition-colors cursor-pointer group shadow-2xs"
              title="User Account & Switcher"
            >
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
              <ChevronDown 
                size={13} 
                className={`text-[#8E8B82] group-hover:text-[#141413] transition-transform ${userMenuOpen ? 'rotate-180' : ''}`} 
              />
            </button>

            {/* Notion / Slack Style User Account Menu */}
            {userMenuOpen && (
              <>
                <div 
                  className="fixed inset-0 z-30" 
                  onClick={() => setUserMenuOpen(false)} 
                />
                <div className="absolute left-0 bottom-full mb-2 w-72 bg-white border border-[#E6DFD8] rounded-2xl shadow-xl z-40 overflow-hidden divide-y divide-[#E6DFD8] animate-fade-in">
                  {/* Current Account Header */}
                  <div className="p-3 bg-[#FAF9F5]">
                    <div className="text-[10px] font-mono uppercase tracking-wider text-[#8E8B82] mb-1">
                      Signed in as
                    </div>
                    <div className="text-xs font-semibold text-[#141413] truncate">
                      {currentUser.full_name}
                    </div>
                    <div className="text-[11px] text-[#6C6A64] truncate font-mono">
                      {currentUser.email}
                    </div>
                  </div>

                  {/* Switch Account List (only if multiple accounts exist) */}
                  {usersList.length > 1 && (
                    <div className="p-1.5 space-y-1 max-h-56 overflow-y-auto">
                      <div className="px-2 py-1 text-[10px] font-mono uppercase tracking-wider text-[#8E8B82]">
                        Switch Account
                      </div>
                      {usersList.map((user) => {
                        const isCurrent = user.id === currentUser.id;
                        return (
                          <button
                            key={user.id}
                            onClick={() => handleSwitchUser(user.id)}
                            className={`w-full flex items-center justify-between p-2 rounded-xl text-left transition-colors cursor-pointer ${
                              isCurrent
                                ? 'bg-[#F5F0E8] border border-[#E6DFD8]'
                                : 'hover:bg-[#FAF9F5] border border-transparent'
                            }`}
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              {user.avatar_url ? (
                                <img
                                  src={user.avatar_url}
                                  alt={user.full_name}
                                  className="w-6 h-6 rounded-full object-cover shrink-0"
                                />
                              ) : (
                                <div className="w-6 h-6 rounded-full bg-[#141413] text-white flex items-center justify-center text-[10px] font-bold shrink-0">
                                  {user.full_name.charAt(0)}
                                </div>
                              )}
                              <div className="min-w-0">
                                <div className="text-xs font-medium text-[#141413] truncate">
                                  {user.full_name}
                                </div>
                                <div className="text-[10px] text-[#8E8B82] truncate font-mono">
                                  {user.email}
                                </div>
                              </div>
                            </div>
                            {isCurrent && (
                              <Check size={13} className="text-[#CC785C] shrink-0" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {/* Sign In / Register Another Account */}
                  <div className="p-1.5 bg-[#FAF9F5] space-y-1">
                    <button
                      onClick={() => {
                        setUserMenuOpen(false);
                        setLoginModalOpen(true);
                      }}
                      className="w-full flex items-center gap-2 p-2 rounded-xl text-xs font-medium text-[#141413] hover:bg-white transition-colors cursor-pointer"
                    >
                      <LogIn size={14} className="text-[#CC785C]" />
                      <span>+ Quick Sign In Popover</span>
                    </button>
                    <a
                      href="/login"
                      className="w-full flex items-center justify-between p-2 rounded-xl text-xs font-medium text-[#141413] hover:bg-white transition-colors cursor-pointer"
                    >
                      <div className="flex items-center gap-2">
                        <LogIn size={14} className="text-[#8E8B82]" />
                        <span>Dedicated Login Page</span>
                      </div>
                      <span className="text-[10px] font-mono text-[#8E8B82]">/login</span>
                    </a>
                  </div>
                </div>
              </>
            )}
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

        {activeTab === 'card-settings' && <CardSettingsView />}

        {activeTab === 'analytics' && <AnalyticsView employees={employees} />}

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

      {/* Account Sign In / Create User Modal */}
      {loginModalOpen && (
        <div className="fixed inset-0 z-50 bg-[#141413]/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white border border-[#E6DFD8] rounded-2xl w-full max-w-md shadow-2xl overflow-hidden animate-scale-up">
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#E6DFD8] bg-[#FAF9F5]">
              <div className="flex items-center gap-2">
                <LogIn size={18} className="text-[#CC785C]" />
                <h3 className="font-serif text-lg text-[#141413]">
                  Sign In / Register Account
                </h3>
              </div>
              <button
                onClick={() => setLoginModalOpen(false)}
                className="w-8 h-8 rounded-lg flex items-center justify-center text-[#6C6A64] hover:text-[#141413] hover:bg-[#EFE9DE] transition-colors cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleLoginOrRegister} className="p-6 space-y-4">
              <p className="text-xs text-[#6C6A64]">
                Sign in with any email address. If this is your first time, we will automatically set up your account and personal workspace.
              </p>

              <div>
                <label className="block text-xs font-medium text-[#3D3D3A] mb-1">
                  Email Address *
                </label>
                <input
                  type="email"
                  required
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  placeholder="alex@acme.com"
                  className="w-full h-10 px-3 text-xs bg-[#FAF9F5] border border-[#E6DFD8] rounded-lg focus:outline-hidden focus:border-[#CC785C] text-[#141413]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#3D3D3A] mb-1">
                  Your Full Name
                </label>
                <input
                  type="text"
                  value={loginName}
                  onChange={(e) => setLoginName(e.target.value)}
                  placeholder="Alex Morgan"
                  className="w-full h-10 px-3 text-xs bg-[#FAF9F5] border border-[#E6DFD8] rounded-lg focus:outline-hidden focus:border-[#CC785C] text-[#141413]"
                />
              </div>

              <div className="pt-3 border-t border-[#E6DFD8] flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setLoginModalOpen(false)}
                  className="px-4 py-2 text-xs font-medium text-[#6C6A64] hover:text-[#141413] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-[#141413] text-[#FAF9F5] hover:bg-[#252320] text-xs font-semibold uppercase tracking-wider transition-all shadow-xs cursor-pointer"
                >
                  Continue
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
