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
  ShieldCheck,
  UserPlus,
  Sparkles,
  Layers
} from 'lucide-react';
import { 
  Employee, 
  Department, 
  CompanySettings, 
  AnalyticsSummary, 
  LeadContact, 
  Organization 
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

export const AdminLayout: React.FC = () => {
  const [activeTab, setActiveTab] = useState<string>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Multi-Tenant Organizations
  const [organizations, setOrganizations] = useState<Organization[]>(INITIAL_ORGANIZATIONS);
  const [currentOrg, setCurrentOrg] = useState<Organization>(INITIAL_ORGANIZATIONS[0]);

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

  // Load all admin data for the active organization
  const refreshData = async () => {
    try {
      const [
        orgsList,
        activeOrgData,
        empList, 
        deptList, 
        compSettings, 
        analyticsData, 
        events, 
        leadsList
      ] = await Promise.all([
        dataStore.getOrganizations(),
        dataStore.getActiveOrganization(),
        dataStore.getEmployees(),
        dataStore.getDepartments(),
        dataStore.getCompanySettings(),
        dataStore.getAnalytics('30d'),
        dataStore.getEvents(),
        dataStore.getLeads(),
      ]);

      setOrganizations(orgsList || INITIAL_ORGANIZATIONS);
      setCurrentOrg(activeOrgData || INITIAL_ORGANIZATIONS[0]);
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

  const navItems = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'employees', label: 'Cards & Passes', icon: CreditCard, badge: employees.length },
    { id: 'leads', label: 'Captured Leads', icon: UserPlus, badge: leads.length },
    { id: 'departments', label: 'Categories / Teams', icon: Building2, badge: departments.length },
    { id: 'card-settings', label: 'Card Themes & Styling', icon: Sparkles },
    { id: 'analytics', label: 'Analytics & Insights', icon: BarChart3 },
    { id: 'company-settings', label: 'Workspace Branding', icon: Settings },
  ];

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FAF9F5] flex items-center justify-center p-6 text-[#6C6A64]">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 rounded-full border-2 border-[#CC785C] border-t-transparent animate-spin" />
          <span className="text-sm font-sans tracking-tight">Switching SaaS workspace...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAF9F5] flex flex-col md:flex-row font-sans">
      {/* Mobile Top Header */}
      <div className="md:hidden bg-[#FFFFFF] border-b border-[#E6DFD8] p-4 flex items-center justify-between sticky top-0 z-30">
        <div className="flex items-center gap-2 max-w-[70%]">
          <WorkspaceSwitcher
            currentOrg={currentOrg}
            organizations={organizations}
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
        } md:block w-full md:w-64 bg-[#FFFFFF] border-r border-[#E6DFD8] flex-col justify-between shrink-0 md:min-h-screen md:sticky md:top-0 p-5 z-20`}
      >
        <div>
          {/* SaaS Platform Header & Workspace Switcher */}
          <div className="pb-5 mb-5 border-b border-[#E6DFD8]">
            <div className="flex items-center justify-between mb-3 px-1">
              <span className="text-[10px] font-mono tracking-widest uppercase text-[#8E8B82] font-semibold flex items-center gap-1.5">
                <Layers size={12} className="text-[#CC785C]" />
                <span>Active Workspace</span>
              </span>
              <span className="text-[9px] font-mono uppercase bg-[#141413] text-[#FAF9F5] px-1.5 py-0.5 rounded font-bold">
                SaaS
              </span>
            </div>

            {/* Interactive Workspace Dropdown / Switcher */}
            <WorkspaceSwitcher
              currentOrg={currentOrg}
              organizations={organizations}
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

        {/* Sidebar Footer info & quick card shortcut */}
        <div className="mt-8 pt-5 border-t border-[#E6DFD8] space-y-2.5">
          <div className="flex items-center justify-between text-xs text-[#6C6A64] px-1">
            <div className="flex items-center gap-1.5">
              <ShieldCheck size={14} className="text-[#5DB872]" />
              <span className="text-[11px] truncate">Tenant Isolated</span>
            </div>
            <span className="text-[10px] font-mono text-[#8E8B82]">
              {employees.length}/{currentOrg.card_limit || 50}
            </span>
          </div>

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

        {activeTab === 'departments' && (
          <DepartmentsView
            departments={departments}
            onCreateDepartment={handleCreateDepartment}
            onDeleteDepartment={handleDeleteDepartment}
          />
        )}

        {activeTab === 'card-settings' && <CardSettingsView />}

        {activeTab === 'analytics' && <AnalyticsView employees={employees} />}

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
    </div>
  );
};
