import React, { useState, useEffect, useRef } from 'react';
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

  LogOut,
  Receipt,
  Share2,
  ShieldCheck,
  Calendar,
  Pencil
} from 'lucide-react';
import {
  Employee,
  Department,
  CompanySettings,
  AnalyticsSummary,
  LeadContact,
  Organization,
  EventItem,
  EventRegistration
} from '../../types';
import { CardEvent } from '../../types';
import { dataStore, INITIAL_COMPANY_SETTINGS, INITIAL_ANALYTICS } from '../../lib/store';
import { useAuth } from '../../lib/auth';
import { OverviewView } from './OverviewView';
import { EmployeesView } from './EmployeesView';
import { DepartmentsView } from './DepartmentsView';
import { AnalyticsView } from './AnalyticsView';
import { CompanySettingsView } from './CompanySettingsView';
import { CardSettingsView } from './CardSettingsView';
import { EmployeeEditorModal } from './EmployeeEditorModal';
import { BusinessCardEditorModal } from './creation/BusinessCardEditorModal';
import { EventPassEditorModal } from './creation/EventPassEditorModal';
import { WidgetEditorModal } from './creation/WidgetEditorModal';
import { BannerEditorModal } from './creation/BannerEditorModal';
import { SignatureBannerEditorModal } from './creation/SignatureBannerEditorModal';
import { CreateMenuDropdown } from './creation/CreateMenuDropdown';
import { LeadsView } from './LeadsView';
import { BillingView } from './BillingView';
import { EventsView } from '../events/EventsView';
import { CreateEventModal } from '../events/CreateEventModal';
import { EventDetailModal } from '../events/EventDetailModal';
import { AssetsHubView } from './AssetsHubView';
import { EnterpriseGovernanceView } from './EnterpriseGovernanceView';
import Button from '../common/Button';
import { LegacyRecovery } from './LegacyRecovery';
import { errorMessage } from '../../lib/errors';
import { useDialogFocus } from '../../hooks/useDialogFocus';
import { ConfirmDialog } from '../common/ConfirmDialog';

export const AdminLayout: React.FC = () => {
  const { user: authUser, signOut: authSignOut, authError } = useAuth();
  const [activeTab, setActiveTab] = useState<string>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const currentUser = authUser;
  const [loadError, setLoadError] = useState('');
  const [organizations, setOrganizations] = useState<Organization[]>([]);

  // Inline confirmation dialog state (replaces window.confirm)
  const [confirmDialog, setConfirmDialog] = useState<{
    title: string; message: string; confirmLabel?: string; onConfirm: () => void;
  } | null>(null);

  // Inline rename input state (replaces window.prompt)
  const [renameValue, setRenameValue] = useState('');
  const [renameOpen, setRenameOpen] = useState(false);
  const [companyAction, setCompanyAction] = useState<'rename' | 'create'>('rename');
  const [companyActionError, setCompanyActionError] = useState('');
  const [renameSubmitting, setRenameSubmitting] = useState(false);
  const companyDialogRef = useDialogFocus(renameOpen, () => setRenameOpen(false));
  const loadVersion = useRef(0);

  // Scoped Organization State
  const [currentOrg, setCurrentOrg] = useState<Organization | null>(null);
  // workspaceMembers removed for single-tenant mode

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

  // Legacy Editor Modal State
  const [modalOpen, setModalOpen] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState<Employee | null>(null);

  // Dedicated Separate Creation Modals State
  const [businessCardModalOpen, setBusinessCardModalOpen] = useState(false);
  const [editingBusinessCard, setEditingBusinessCard] = useState<Employee | null>(null);

  const [eventPassModalOpen, setEventPassModalOpen] = useState(false);
  const [editingEventPass, setEditingEventPass] = useState<Employee | null>(null);

  const [widgetModalOpen, setWidgetModalOpen] = useState(false);
  const [bannerModalOpen, setBannerModalOpen] = useState(false);
  const [signatureBannerModalOpen, setSignatureBannerModalOpen] = useState(false);

  // Load all admin data for the active organization & user
  const refreshData = async () => {
    const version = ++loadVersion.current;
    try {
      setLoadError('');
      const orgs = await dataStore.getOrganizations();
      const org = await dataStore.getActiveOrganization();
      if (version !== loadVersion.current) return;
      if (!org) { setOrganizations(orgs); setCurrentOrg(null); return; }

      const [
        empList,
        deptList,
        compSettings,
        analyticsData,
        events,
        leadsList,
        hubEvents,
        regsList
      ] = await Promise.all([
        // workspace members removed
        dataStore.getEmployees(),
        dataStore.getDepartments(),
        dataStore.getCompanySettings(),
        dataStore.getAnalytics('30d'),
        dataStore.getEvents(),
        dataStore.getLeads(),
        dataStore.getEventItems(),
        dataStore.getEventRegistrations(),
      ]);

      if (version !== loadVersion.current) return;
      setOrganizations(orgs);
      setCurrentOrg(org);
      // Only replace rendered data once all cloud reads have succeeded.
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
      if (version === loadVersion.current) setLoadError(errorMessage(err));
    } finally {
      if (version === loadVersion.current) setLoading(false);
    }
  };

  useEffect(() => {
    void refreshData();
    return () => { loadVersion.current++; };
  }, [authUser?.id]);

  const handleSignOut = async () => {
    try {
      await authSignOut();
      window.location.href = '/login';
    } catch (err) {
      console.error('Sign out error:', err);
    }
  };

  const handleOpenAdd = () => {
    setEditingBusinessCard(null);
    setBusinessCardModalOpen(true);
  };

  const handleOpenAddBusinessCard = () => {
    setEditingBusinessCard(null);
    setBusinessCardModalOpen(true);
  };

  const handleOpenAddEventPass = () => {
    setEditingEventPass(null);
    setEventPassModalOpen(true);
  };

  const handleOpenWidget = () => {
    setWidgetModalOpen(true);
  };

  const handleOpenBanner = () => {
    setBannerModalOpen(true);
  };

  const handleOpenSignatureBanner = () => {
    setSignatureBannerModalOpen(true);
  };

  const handleOpenEdit = (emp: Employee) => {
    if (emp.card_type === 'event_pass') {
      setEditingEventPass(emp);
      setEventPassModalOpen(true);
    } else if (emp.card_type === 'creator' || emp.card_type === 'product_showcase') {
      setEditingEmployee(emp);
      setModalOpen(true);
    } else {
      setEditingBusinessCard(emp);
      setBusinessCardModalOpen(true);
    }
  };

  const handleSaveBusinessCard = async (data: Partial<Employee>) => {
    if (editingBusinessCard) {
      await dataStore.updateEmployee(editingBusinessCard.id, data);
    } else {
      await dataStore.createEmployee({
        ...data,
      } as Omit<Employee, 'id' | 'created_at' | 'updated_at'>);
    }
    await refreshData();
  };

  const handleSaveEventPass = async (data: Partial<Employee>) => {
    if (editingEventPass) {
      await dataStore.updateEmployee(editingEventPass.id, data);
    } else {
      await dataStore.createEmployee({
        ...data,
      } as Omit<Employee, 'id' | 'created_at' | 'updated_at'>);
    }
    await refreshData();
  };

  const handleSaveEmployee = async (data: Partial<Employee>) => {
    if (editingEmployee) {
      await dataStore.updateEmployee(editingEmployee.id, data);
    } else {
      await dataStore.createEmployee({
        ...data,
      } as Omit<Employee, 'id' | 'created_at' | 'updated_at'>);
    }
    await refreshData();
  };

  const handleToggleStatus = async (emp: Employee) => {
    try {
      await dataStore.updateEmployee(emp.id, { is_active: !emp.is_active });
      await refreshData();
    } catch (err) {
      setLoadError(errorMessage(err));
    }
  };

  const handleDeleteEmployee = (emp: Employee) => {
    setConfirmDialog({
      title: 'Delete card permanently?',
      message: `"${emp.full_name ?? 'This card'}" will be permanently deleted. This cannot be undone.`,
      confirmLabel: 'Delete',
      onConfirm: async () => {
        setConfirmDialog(null);
        try {
          await dataStore.deleteEmployee(emp.id);
          await refreshData();
        } catch (err) { setLoadError(errorMessage(err)); }
      },
    });
  };

  const handleCreateDepartment = async (name: string) => {
    try {
      await dataStore.createDepartment(name);
      await refreshData();
    } catch (err) {
      throw err;
    }
  };

  const handleDeleteDepartment = (id: string) => {
    setConfirmDialog({
      title: 'Delete department?',
      message: 'This department will be permanently removed. Cards in it will not be deleted.',
      confirmLabel: 'Delete',
      onConfirm: async () => {
        setConfirmDialog(null);
        try {
          await dataStore.deleteDepartment(id);
          await refreshData();
        } catch (err) { setLoadError(errorMessage(err)); }
      },
    });
  };

  const handleSaveCompanySettings = async (updates: Partial<CompanySettings>) => {
    try {
      await dataStore.updateCompanySettings(updates);
      await refreshData();
    } catch (err) {
      throw err;
    }
  };

  const handleCreateEvent = async (data: Omit<EventItem, 'id' | 'created_at'>) => {
    try {
      await dataStore.createEventItem({
        ...data,
      });
      setCreateEventModalOpen(false);
      await refreshData();
    } catch (err) {
      setLoadError(errorMessage(err));
    }
  };

  const handleToggleCheckIn = async (regId: string) => {
    try {
      await dataStore.toggleEventCheckIn(regId);
      await refreshData();
    } catch (err) {
      setLoadError(errorMessage(err));
    }
  };

  const handleAddRegistration = async (regData: Omit<EventRegistration, 'id' | 'created_at' | 'checked_in'>) => {
    try {
      await dataStore.addEventRegistration(regData);
      await refreshData();
    } catch (err) {
      throw err;
    }
  };

  const isSoloMode = company?.account_mode === 'individual';

  const navItems = isSoloMode
    ? [
        { id: 'employees', label: 'My Digital Card', icon: CreditCard, badge: employees.length },
        { id: 'leads', label: 'Contacts & Leads', icon: UserPlus, badge: leads.length },
        { id: 'assets', label: 'Signature & QR Assets', icon: Share2 },
        { id: 'card-settings', label: 'Theme & Styling', icon: Sparkles },
        { id: 'analytics', label: 'My Analytics', icon: BarChart3 },
        { id: 'company-settings', label: 'Account Settings', icon: Settings },
      ]
    : [
        { id: 'overview', label: 'Overview', icon: LayoutDashboard },
        { id: 'employees', label: 'My Cards & Team', icon: CreditCard, badge: employees.length },
        { id: 'leads', label: 'Contacts & Leads', icon: UserPlus, badge: leads.length },
        { id: 'events', label: 'Events Hub', icon: Calendar, badge: eventItems.length },
        { id: 'assets', label: 'Signature & Assets', icon: Share2 },
        { id: 'departments', label: 'Departments', icon: Building2, badge: departments.length },
        { id: 'card-settings', label: 'Card Themes & Styling', icon: Sparkles },
        { id: 'analytics', label: 'Analytics & Insights', icon: BarChart3 },
        { id: 'enterprise', label: 'Enterprise Governance', icon: ShieldCheck },
        { id: 'billing', label: 'Billing & Plans', icon: Receipt },
        { id: 'company-settings', label: 'Company Settings', icon: Settings },
      ];

  if (loading) {
    return (
      <div className="min-h-screen bg-surface flex items-center justify-center p-6 text-slate">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 rounded-full border-2 border-brand-blue border-t-transparent animate-spin" />
          <span className="text-sm font-sans tracking-tight">Syncing SaaS workspace & account...</span>
        </div>
      </div>
    );
  }

  if (!currentUser) return null;
  if (loadError) return <main className="max-w-3xl mx-auto p-8 space-y-5">
    <h1 className="text-3xl">Workspace could not be loaded</h1>
    <p role="alert" className="text-red-700">{loadError}</p>
    <p className="text-sm text-slate">A connection or configuration problem does not mean your records were deleted.</p>
    <Button onClick={() => { setLoading(true); void refreshData(); }}>Retry cloud connection</Button>
    <LegacyRecovery />
    <Button variant="ghost" onClick={handleSignOut}>Sign out</Button>
  </main>;

  if (!currentOrg) {
    return <div className="min-h-screen bg-surface flex items-center justify-center p-6">
      <div className="max-w-md space-y-4">
        <h1 className="text-2xl font-sans">Create your workspace</h1>
        <p className="text-sm text-slate">No cloud workspace is available for this account. Create one to save and access cards across devices.</p>
        <LegacyRecovery />
        <div className="flex items-center gap-3">
          <Button variant="primary" onClick={() => { setRenameValue(''); setRenameOpen(true); }}>Create workspace</Button>
          <Button variant="ghost" className="text-sm underline" onClick={authSignOut}>Sign out</Button>
        </div>
      </div>
    </div>;
  }

  return (
    <div className="workspace min-h-screen bg-surface flex flex-col md:flex-row font-sans">
      {/* Mobile Top Header */}
      <div className="md:hidden bg-white border-b border-hairline p-4 flex items-center justify-between sticky top-0 z-30">
        <div className="flex items-center gap-2.5">
          <div className="brand-mark w-8 h-8 flex items-center justify-center font-sans text-sm font-bold shadow-xs">
            Z
          </div>
          <span className="font-sans text-base tracking-tight font-medium text-ink">
            Zuntra
          </span>
        </div>
        <div className="flex items-center gap-2">
          <CreateMenuDropdown
            onOpenBusinessCard={handleOpenAddBusinessCard}
            onOpenEventPass={handleOpenAddEventPass}
            onOpenWidget={handleOpenWidget}
            onOpenBanner={handleOpenBanner}
            onOpenSignatureBanner={handleOpenSignatureBanner}
          />
          <Button variant="ghost"
            aria-label={mobileMenuOpen ? "Close navigation" : "Open navigation"}
            aria-expanded={mobileMenuOpen}
            aria-controls="workspace-sidebar"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="p-2 rounded-lg border border-hairline text-ink hover:bg-surface"
          >
            {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
          </Button>
        </div>
      </div>

      {/* Sidebar Navigation */}
      <aside id="workspace-sidebar"
        className={`${
          mobileMenuOpen ? 'flex' : 'hidden'
        } md:flex w-full md:w-64 bg-white border-r border-hairline flex flex-col justify-between shrink-0 md:sticky md:top-0 p-4 z-20 workspace-sidebar`}
      >
        <div>
          {/* Clean Brand Header */}
          <div className="pb-4 mb-4 border-b border-hairline flex items-center gap-3">
            <div className="brand-mark w-9 h-9 flex items-center justify-center font-sans text-base font-bold shadow-xs shrink-0">
              Z
            </div>
            <div>
              <span className="font-sans text-base tracking-tight font-medium text-ink block leading-none">
                Zuntra
              </span>
              <span className="text-[10px] font-mono uppercase tracking-wider text-steel block mt-1">
                Digital Cards
              </span>
            </div>
          </div>


          {/* Active Company / Organization Header Badge */}
          <div className="mb-4 p-3 bg-surface rounded-xl border border-hairline">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0 flex-1">
                <span className="text-[10px] font-mono uppercase tracking-wider text-steel block">
                  {isSoloMode ? 'Personal Profile' : 'Company / Organization'}
                </span>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <span className="font-sans text-xs font-semibold text-ink truncate block" title={currentOrg.name}>
                    {isSoloMode ? (currentUser.full_name || currentOrg.name) : currentOrg.name}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      const initial = /['']s\s+workspace$/i.test(currentOrg.name) ? '' : currentOrg.name;
                      setCompanyAction('rename'); setCompanyActionError('');
                      setRenameValue(initial);
                      setRenameOpen(true);
                    }}
                    title="Rename company / organization"
                    aria-label="Rename company"
                    className="p-1 rounded text-steel hover:text-ink hover:bg-black/5 transition-colors shrink-0 cursor-pointer"
                  >
                    <Pencil size={11} />
                  </button>
                </div>
              </div>
              <span className="inline-flex items-center text-[10px] font-mono px-2 py-0.5 rounded-full bg-brand-blue/10 text-brand-blue font-medium shrink-0">
                {employees.length} {employees.length === 1 ? 'Card' : 'Cards'}
              </span>
            </div>

          </div>
          {/* Navigation Links */}
          <nav aria-label="Workspace navigation" className="workspace-nav space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <Button
                  key={item.id}
                  variant="ghost"
                  aria-current={isActive ? 'page' : undefined}
                  onClick={() => {
                    setActiveTab(item.id);
                    setMobileMenuOpen(false);
                  }}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-medium transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-ink text-surface font-semibold shadow-2xs'
                      : 'text-slate hover:text-ink hover:bg-surface'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0 text-left">
                    <Icon size={16} className={`shrink-0 ${isActive ? 'text-ink-deep' : 'text-steel'}`} />
                    <span>{item.label}</span>
                  </div>
                  {item.badge !== undefined && (
                    <span
                      className={`nav-count shrink-0 text-[11px] min-w-6 text-center font-mono px-2 py-0.5 rounded-full ${
                        isActive
                          ? 'bg-white text-ink-deep'
                          : 'bg-surface-yellow text-steel'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </Button>
              );
            })}
          </nav>

          {isSoloMode && (
            <button
              type="button"
              onClick={async () => {
                try { await handleSaveCompanySettings({ account_mode: 'company' }); } catch (err) { setLoadError(errorMessage(err)); }
              }}
              className="w-full mt-3 p-2.5 rounded-xl border border-dashed border-brand-blue/40 bg-brand-blue/5 hover:bg-brand-blue/10 text-brand-blue text-xs font-medium flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <Building2 size={14} />
              <span>Switch to Company Mode</span>
            </button>
          )}
        </div>

        {/* Sidebar Footer: Live Preview Link + User Account Switcher */}
        <div className="mt-8 pt-4 border-t border-hairline space-y-3">
          {/* Quick Preview Shortcut */}
          {employees[0] && (
            <a
              href={`/card/${employees[0].slug}`}
              target="_blank"
              rel="noreferrer"
              className="flex items-center justify-between w-full p-2.5 rounded-xl bg-surface border border-hairline text-xs text-ink hover:border-ink transition-colors shadow-2xs"
            >
              <span className="truncate font-medium">Preview Live Card</span>
              <ExternalLink size={13} className="text-steel shrink-0" />
            </a>
          )}

          <details className="rounded-xl border border-hairline bg-surface p-3">
            <summary className="cursor-pointer text-xs font-semibold">Account & companies</summary>
            <div className="mt-3 space-y-3">
              <label className="block text-xs text-slate">Active company
                <select aria-label="Switch organization" className="mt-1 w-full rounded-lg border border-hairline bg-white p-2 text-xs" value={currentOrg.id}
                  onChange={async e => {
                    const selectedId = e.target.value;
                    setLoading(true);
                    try { await dataStore.selectOrganization(selectedId); await refreshData(); }
                    catch (err) { setLoadError(errorMessage(err)); setLoading(false); }
                  }}>
                  {organizations.map(org => <option key={org.id} value={org.id}>{org.name}</option>)}
                </select>
              </label>
              <button type="button" className="btn btn-ghost w-full text-xs" onClick={() => {
                setCompanyAction('create'); setCompanyActionError(''); setRenameValue(''); setRenameOpen(true);
              }}>Create new company</button>
            </div>
          </details>

          {/* User Profile Bar with Direct 1-Click Sign Out */}
          <div className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-surface border border-hairline">
            <div className="flex items-center gap-2.5 min-w-0">
              {currentUser.avatar_url ? (
                <img
                  src={currentUser.avatar_url}
                  alt={currentUser.full_name}
                  className="w-7 h-7 rounded-full object-cover border border-hairline shrink-0"
                />
              ) : (
                <div className="w-7 h-7 rounded-full bg-ink text-white flex items-center justify-center font-sans text-xs font-bold shrink-0 uppercase">
                  {((currentUser.full_name || currentUser.email || 'U').charAt(0)).toUpperCase()}
                </div>
              )}
              <div className="min-w-0">
                <div className="text-xs font-semibold text-ink truncate" title={currentUser.full_name || currentUser.email}>
                  {currentUser.full_name || (currentUser.email ? currentUser.email.split('@')[0] : 'Account')}
                </div>
                <div className="text-[10px] text-steel truncate font-mono" title={currentUser.email}>
                  {currentUser.email}
                </div>
              </div>
            </div>

            <Button variant="ghost"
              onClick={handleSignOut}
              className="p-1.5 rounded-lg text-steel hover:text-[#B91C1C] hover:bg-[#FEF2F2] transition-colors cursor-pointer shrink-0"
              aria-label="Sign out"
              title="Sign Out"
            >
              <LogOut size={16} />
            </Button>
          </div>
        </div>
      </aside>

      {/* Main Admin Workspace Content */}
      <main className="workspace-content flex-1 min-w-0 p-4 sm:p-6 xl:p-8 max-w-7xl">
        {authError && <p role="alert" className="mb-4 rounded-xl bg-amber-50 p-4 text-sm text-amber-900">{authError}</p>}
        {activeTab === 'overview' && <div className="mb-6"><LegacyRecovery workspaceName={currentOrg.name} onImported={refreshData} /></div>}
        {activeTab === 'overview' && (
          <OverviewView
            employees={employees}
            analytics={analytics}
            company={company}
            onNavigate={(tab) => setActiveTab(tab)}
            onAddEmployee={handleOpenAdd}
            onAddBusinessCard={handleOpenAddBusinessCard}
            onAddEventPass={handleOpenAddEventPass}
            onOpenWidget={handleOpenWidget}
            onOpenBanner={handleOpenBanner}
            onOpenSignatureBanner={handleOpenSignatureBanner}
          />
        )}

        {activeTab === 'employees' && (
          <EmployeesView
            employees={employees}
            departments={departments}
            company={company}
            eventCounts={eventCounts}
            onAddEmployee={handleOpenAdd}
            onAddBusinessCard={handleOpenAddBusinessCard}
            onAddEventPass={handleOpenAddEventPass}
            onOpenWidget={handleOpenWidget}
            onOpenBanner={handleOpenBanner}
            onOpenSignatureBanner={handleOpenSignatureBanner}
            onEditEmployee={handleOpenEdit}
            onToggleStatus={handleToggleStatus}
            onDeleteEmployee={handleDeleteEmployee}
          />
        )}

        {activeTab === 'leads' && (
          <LeadsView leads={leads} employees={employees} />
        )}

        {/* TeamMembersView removed in single-tenant mode */}

        {activeTab === 'departments' && (
          <DepartmentsView
            departments={departments}
            employees={employees}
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
            onOpenWidgetStudio={handleOpenWidget}
            onOpenBannerStudio={handleOpenBanner}
            onOpenSignatureStudio={handleOpenSignatureBanner}
          />
        )}

        {activeTab === 'card-settings' && <CardSettingsView key={currentOrg.id} />}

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
            key={currentOrg?.id}
            settings={company}
            onSave={handleSaveCompanySettings}
          />
        )}
      </main>

      {/* 1. Dedicated Business Card Creation / Edit Modal */}
      <BusinessCardEditorModal
        isOpen={businessCardModalOpen}
        onClose={() => {
          setBusinessCardModalOpen(false);
          setEditingBusinessCard(null);
        }}
        onSave={handleSaveBusinessCard}
        employee={editingBusinessCard}
        departments={departments}
        company={company}
      />

      {/* 2. Dedicated Event Pass Creation / Edit Modal */}
      <EventPassEditorModal
        isOpen={eventPassModalOpen}
        onClose={() => {
          setEventPassModalOpen(false);
          setEditingEventPass(null);
        }}
        onSave={handleSaveEventPass}
        employee={editingEventPass}
        events={eventItems}
        departments={departments}
        company={company}
      />

      {/* 3. Dedicated Web Widget Studio Modal */}
      <WidgetEditorModal
        isOpen={widgetModalOpen}
        onClose={() => setWidgetModalOpen(false)}
        employees={employees}
        company={company}
      />

      {/* 4. Dedicated Virtual Meeting & Social Banners Modal */}
      <BannerEditorModal
        isOpen={bannerModalOpen}
        onClose={() => setBannerModalOpen(false)}
        employees={employees}
        company={company}
      />

      {/* 5. Dedicated Signature Banner Studio Modal */}
      <SignatureBannerEditorModal
        isOpen={signatureBannerModalOpen}
        onClose={() => setSignatureBannerModalOpen(false)}
        employees={employees}
        company={company}
      />

      {/* Legacy Archetype Modal (Fallback) */}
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
        onToggleCheckIn={id => { void handleToggleCheckIn(id).catch(error => setLoadError(errorMessage(error))); }}
        onAddRegistration={handleAddRegistration}
      />

      {/* Inline Confirmation Dialog */}
      {confirmDialog && (
        <ConfirmDialog
          isOpen={true}
          title={confirmDialog.title}
          message={confirmDialog.message}
          confirmLabel={confirmDialog.confirmLabel ?? 'Confirm'}
          onConfirm={confirmDialog.onConfirm}
          onCancel={() => setConfirmDialog(null)}
        />
      )}

      {/* Inline Rename / Create Workspace Modal */}
      {renameOpen && (
        <div
          className="fixed inset-0 z-[200] bg-black/40 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          ref={companyDialogRef}
          tabIndex={-1}
          aria-label={companyAction === 'create' ? 'Create company' : 'Rename company'}
          onClick={(e) => { if (e.target === e.currentTarget) setRenameOpen(false); }}
        >
          <form onSubmit={async e => {
            e.preventDefault();
            if (!renameValue.trim() || renameSubmitting) return;
            setRenameSubmitting(true); setCompanyActionError('');
            try {
              if (companyAction === 'create') await dataStore.createWorkspace({ name: renameValue.trim() });
              else await dataStore.updateCompanySettings({ company_name: renameValue.trim() });
              await refreshData(); setRenameOpen(false);
            } catch (err) { setCompanyActionError(errorMessage(err)); }
            finally { setRenameSubmitting(false); }
          }} className="bg-white border border-hairline rounded-2xl shadow-2xl w-full max-w-sm p-6 space-y-4 animate-fade-in">
            <h3 className="font-sans text-base font-semibold text-ink">{companyAction === 'create' ? 'Create a company' : 'Rename company'}</h3>
            {companyActionError && <p role="alert" className="text-sm text-red-700">{companyActionError}</p>}
            <input
              aria-label="Company name"
              required
              autoFocus
              type="text"
              value={renameValue}
              onChange={(e) => setRenameValue(e.target.value)}

              placeholder="e.g. Acme Corp"
              className="w-full border border-hairline rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-brand-blue"
            />
            <div className="flex gap-2 justify-end">
              <button type="button" onClick={() => setRenameOpen(false)} className="btn btn-ghost text-sm">Cancel</button>
              <button
                type="submit"
                disabled={!renameValue.trim() || renameSubmitting}
                className="btn btn-primary text-sm disabled:opacity-50"

              >
                {renameSubmitting ? 'Saving…' : companyAction === 'create' ? 'Create company' : 'Save'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
