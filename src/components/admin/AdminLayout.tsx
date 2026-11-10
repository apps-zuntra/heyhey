import React, { useState, useEffect, useRef } from 'react';
import './touch-targets.css';
import {
  House,
  Building2,
  CreditCard,
  IdCard,
  BookUser,
  Megaphone,
  Plug,
  Users,
  Palette,
  LayoutTemplate,
  ChartNoAxesColumn,
  Settings,
  Menu,
  X,
  Share2,
  ShieldCheck,
  CalendarDays,
} from 'lucide-react';
import {
  Employee,
  Department,
  CompanySettings,
  AnalyticsSummary,
  LeadContact,
  Organization,
  EventItem,
  EventRegistration,
  WorkspaceMember,
  MemberRole
} from '../../types';
import { CardEvent, Campaign } from '../../types';
import { dataStore, INITIAL_COMPANY_SETTINGS, INITIAL_ANALYTICS } from '../../lib/store';
import { useAuth } from '../../lib/auth';
import { WorkspaceHome } from './WorkspaceHome';
import { CardOverview } from './CardOverview';
import { ContactDetail } from './ContactDetail';
import { PeopleView } from './PeopleView';
import { WorkspaceSidebar } from './WorkspaceSidebar';
import { destinations, navigate, parseWorkspacePath, useBrowserPath, workspacePath } from '../../app/navigation';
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
import { LeadsView } from './LeadsView';
import { CampaignsView } from './CampaignsView';
import { IntegrationsView } from './IntegrationsView';
import { sharedKey } from '../../utils/onboarding';
import { BillingView } from './BillingView';
import { EventsView } from '../events/EventsView';
import { CreateEventModal } from '../events/CreateEventModal';
import { EventDetailModal } from '../events/EventDetailModal';
import { AssetsHubView } from './AssetsHubView';
import { EnterpriseGovernanceView } from './EnterpriseGovernanceView';
import Button from '../common/Button';
import { errorMessage } from '../../lib/errors';
import { useDialogFocus } from '../../hooks/useDialogFocus';
import { ConfirmDialog } from '../common/ConfirmDialog';
import { isWorkspaceContainerName } from '../../utils/presentation';
import { ACCOUNT_TYPES } from '../../utils/account';

export const AdminLayout: React.FC = () => {
  const { user: authUser, signOut: authSignOut, authError } = useAuth();
  const path = useBrowserPath();
  const route = parseWorkspacePath(path);
  const activeTab = route.tab;
  const setActiveTab = (tab: string) => { if (currentOrg) navigate(workspacePath(currentOrg.id, tab)); };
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
  const [setupMode, setSetupMode] = useState<'individual' | 'company'>('individual');
  const [renameSubmitting, setRenameSubmitting] = useState(false);
  const companyDialogRef = useDialogFocus(renameOpen, () => setRenameOpen(false));
  const loadVersion = useRef(0);
  const workspaceSelection = useRef<Promise<void>>(Promise.resolve());

  // Scoped Organization State
  const [currentOrg, setCurrentOrg] = useState<Organization | null>(null);
  const [workspaceMembers, setWorkspaceMembers] = useState<WorkspaceMember[]>([]);
  const [membersBusy, setMembersBusy] = useState(false);
  const [membersError, setMembersError] = useState('');

  // Core Scoped Workspace Data
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [company, setCompany] = useState<CompanySettings>(INITIAL_COMPANY_SETTINGS);
  const [analytics, setAnalytics] = useState<AnalyticsSummary>(INITIAL_ANALYTICS);
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [leads, setLeads] = useState<LeadContact[]>([]);
  const [eventCounts, setEventCounts] = useState<Record<string, number>>({});
  const [eventItems, setEventItems] = useState<EventItem[]>([]);
  const [eventRegistrations, setEventRegistrations] = useState<EventRegistration[]>([]);
  const [createEventModalOpen, setCreateEventModalOpen] = useState(false);
  const [selectedEventForDetail, setSelectedEventForDetail] = useState<EventItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [resourceError, setResourceError] = useState('');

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

  // Unsaved-changes guard for editor dialogs: any edit inside a dialog marks it dirty
  // until a save succeeds or the dialog is intentionally discarded.
  const dirtyRef = useRef(false);
  useEffect(() => {
    const markDirty = (event: Event) => {
      const target = event.target as HTMLElement | null;
      if (!target?.closest?.('[role="dialog"]')) return;
      if (target.closest('[aria-label="Create workspace"],[aria-label="Rename company"]')) return;
      dirtyRef.current = true;
    };
    document.addEventListener('input', markDirty, true);
    return () => document.removeEventListener('input', markDirty, true);
  }, []);
  const guardClose = (close: () => void) => () => {
    if (!dirtyRef.current) { close(); return; }
    setConfirmDialog({
      title: 'Discard unsaved changes?',
      message: 'You have edits that have not been saved. If you leave now they will be lost.',
      confirmLabel: 'Discard changes',
      onConfirm: () => { dirtyRef.current = false; setConfirmDialog(null); close(); },
    });
  };

  // Load all admin data for the active organization & user
  const refreshData = async () => {
    const version = ++loadVersion.current;
    try {
      setLoadError('');
      const orgs = await dataStore.getOrganizations();
      if (version !== loadVersion.current) return;
      if (route.workspaceId) {
        if (!orgs.some(item => item.id === route.workspaceId)) throw new Error('This workspace is unavailable or you do not have access.');
        workspaceSelection.current = workspaceSelection.current.catch(() => {}).then(async () => {
          if (version === loadVersion.current) await dataStore.selectOrganization(route.workspaceId);
        });
        await workspaceSelection.current;
        if (version !== loadVersion.current) return;
      }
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
        regsList,
        campaignList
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
        // Campaigns are optional: a workspace that has not run the campaigns migration still loads.
        dataStore.getCampaigns().catch(() => [] as Campaign[]),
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
      setCampaigns(campaignList || []);
      setEventItems(hubEvents || []);
      setEventRegistrations(regsList || []);

      if (org.member_role === 'owner' || org.member_role === 'admin') {
        setMembersBusy(true);
        setMembersError('');
        try {
          setWorkspaceMembers(await dataStore.getWorkspaceMembers(org.id));
        } catch (error) {
          setWorkspaceMembers([]);
          setMembersError(errorMessage(error));
        } finally {
          setMembersBusy(false);
        }
      } else {
        setWorkspaceMembers([]);
      }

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
  }, [authUser?.id, route.workspaceId]);

  useEffect(() => {
    if (currentOrg && !route.workspaceId && !loading) navigate(workspacePath(currentOrg.id, activeTab), true);
  }, [currentOrg?.id, route.workspaceId, loading, activeTab]);

  useEffect(() => {
    setMobileMenuOpen(false);
    document.title = `${destinations[activeTab]?.label ?? 'Page not found'} · HeyHeyy`;
  }, [path]);

  const handleSignOut = async () => {
    try {
      await authSignOut();
      window.location.href = '/login';
    } catch (err) {
      console.error('Sign out error:', err);
    }
  };

  const handleOpenAdd = () => { if (currentOrg) navigate(workspacePath(currentOrg.id, 'employees', '/new')); };
  const handleOpenAddBusinessCard = handleOpenAdd;
  const handleOpenAddEventPass = () => { if (currentOrg) navigate(workspacePath(currentOrg.id, 'employees', '/new-event-profile')); };
  const handleOpenWidget = () => {
    setWidgetModalOpen(true);
  };

  const handleOpenBanner = () => {
    setBannerModalOpen(true);
  };

  const handleOpenSignatureBanner = () => {
    setSignatureBannerModalOpen(true);
  };

  const handleOpenEdit = (emp: Employee) => { if (currentOrg) navigate(workspacePath(currentOrg.id, 'employees', `/${encodeURIComponent(emp.id)}/edit`)); };

  useEffect(() => {
    dirtyRef.current = false;
    setBusinessCardModalOpen(false); setEventPassModalOpen(false); setModalOpen(false);
    setCreateEventModalOpen(false); setSelectedEventForDetail(null); setResourceError('');
    setWidgetModalOpen(false); setBannerModalOpen(false); setSignatureBannerModalOpen(false);
    if (loading || !currentOrg || (route.workspaceId && currentOrg.id !== route.workspaceId)) return;
    if (route.tab === 'employees' && route.resourceId) {
      if (route.resourceId === 'new') { setEditingBusinessCard(null); setBusinessCardModalOpen(true); }
      else if (route.resourceId === 'new-event-profile') { setEditingEventPass(null); setEventPassModalOpen(true); }
      else {
        const card = employees.find(item => item.id === route.resourceId);
        if (!card) { setResourceError('This card is unavailable in this workspace.'); return; }
        if (route.action === 'edit') {
          if (card.card_type === 'event_pass') { setEditingEventPass(card); setEventPassModalOpen(true); }
          else if (card.card_type === 'creator' || card.card_type === 'product_showcase') { setEditingEmployee(card); setModalOpen(true); }
          else { setEditingBusinessCard(card); setBusinessCardModalOpen(true); }
        }
      }
    }
    if (route.tab === 'events' && route.resourceId) {
      if (route.resourceId === 'new') setCreateEventModalOpen(true);
      else { const event = eventItems.find(item => item.id === route.resourceId); if (event) setSelectedEventForDetail(event); else setResourceError('This event is unavailable in this workspace.'); }
    }
    if (route.tab === 'leads' && route.resourceId && !leads.some(item => item.id === route.resourceId)) setResourceError('This contact is unavailable in this workspace.');
  }, [path, loading, currentOrg?.id, employees, eventItems, leads]);

  const handleSaveBusinessCard = async (data: Partial<Employee>) => {
    if (editingBusinessCard) {
      await dataStore.updateEmployee(editingBusinessCard.id, data);
    } else {
      await dataStore.createEmployee({
        ...data,
      } as Omit<Employee, 'id' | 'created_at' | 'updated_at'>);
    }
    dirtyRef.current = false;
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
    dirtyRef.current = false;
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
    dirtyRef.current = false;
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
      message: `"${emp.full_name ?? 'This card'}" will be permanently deleted, and its link (/card/${emp.slug}) will stop working for anyone who has it, including printed QR codes and email signatures. This cannot be undone. To take it offline for now without losing it, unpublish it instead.`,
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

  const refreshMembers = async () => {
    if (!currentOrg || (currentOrg.member_role !== 'owner' && currentOrg.member_role !== 'admin')) return;
    setMembersBusy(true);
    setMembersError('');
    try { setWorkspaceMembers(await dataStore.getWorkspaceMembers(currentOrg.id)); }
    catch (error) { setMembersError(errorMessage(error)); }
    finally { setMembersBusy(false); }
  };

  const handleInviteMember = async (email: string, role: Exclude<MemberRole, 'owner'>) => {
    if (!currentOrg) return;
    setMembersError('');
    try {
      await dataStore.inviteWorkspaceMember(currentOrg.id, email, role);
      await refreshMembers();
    } catch (error) {
      setMembersError(errorMessage(error));
      throw error;
    }
  };

  const handleChangeMemberRole = async (member: WorkspaceMember, role: Exclude<MemberRole, 'owner'>) => {
    if (!currentOrg) return;
    setMembersError('');
    try {
      await dataStore.updateWorkspaceMember(currentOrg.id, member.id, role);
      await refreshMembers();
    } catch (error) { setMembersError(errorMessage(error)); }
  };

  const handleRemoveMember = (member: WorkspaceMember) => {
    if (!currentOrg) return;
    setConfirmDialog({
      title: 'Remove workspace access?',
      message: `${member.user_name || member.user_email} will no longer be able to open this workspace. Their card profile will not be deleted.`,
      confirmLabel: 'Remove access',
      onConfirm: async () => {
        setConfirmDialog(null);
        setMembersError('');
        try {
          await dataStore.removeWorkspaceMember(currentOrg.id, member.id);
          await refreshMembers();
        } catch (error) { setMembersError(errorMessage(error)); }
      },
    });
  };

  const handleUpdateContact = async (lead: LeadContact, changes: Partial<LeadContact>) => {
    try {
      await dataStore.updateLead(lead.id, changes);
      await refreshData();
    } catch (error) { setLoadError(errorMessage(error)); }
  };

  const handleAssignCampaign = async (leadIds: string[], campaignId: string | null) => {
    await dataStore.assignLeadsToCampaign(leadIds, campaignId);
    await refreshData();
  };

  const handleArchiveContact = (lead: LeadContact) => {
    setConfirmDialog({
      title: 'Move contact to trash?',
      message: `${lead.name || 'This contact'} can be restored for 30 days.`,
      confirmLabel: 'Move to trash',
      onConfirm: async () => {
        setConfirmDialog(null);
        try { await dataStore.archiveLead(lead.id); await refreshData(); }
        catch (error) { setLoadError(errorMessage(error)); }
      },
    });
  };

  const handleMergeContacts = (keep: LeadContact, remove: LeadContact) => {
    setConfirmDialog({
      title: 'Merge these contacts?',
      message: `${remove.name || 'The second contact'} will be combined into ${keep.name || 'this contact'}: blank details are filled in, notes and tags are joined, and the extra copy goes to the trash for 30 days.`,
      confirmLabel: 'Merge',
      onConfirm: async () => {
        setConfirmDialog(null);
        try { await dataStore.mergeLeads(keep.id, remove.id); await refreshData(); }
        catch (error) { setLoadError(errorMessage(error)); }
      },
    });
  };

  const handleSampleContacts = async (action: 'load' | 'clear') => {
    try {
      if (action === 'load') await dataStore.loadSampleContacts(); else await dataStore.clearSampleContacts();
      await refreshData();
    } catch (error) { setLoadError(errorMessage(error)); }
  };

  const handleRestoreContact = async (lead: LeadContact) => {
    try { await dataStore.restoreLead(lead.id); await refreshData(); }
    catch (error) { setLoadError(errorMessage(error)); }
  };

  const handleCreateEvent = async (data: Omit<EventItem, 'id' | 'created_at'>) => {
    try {
      await dataStore.createEventItem({
        ...data,
      });
      dirtyRef.current = false;
      await refreshData();
    } catch (err) {
      throw err;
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

  const handleImportAttendees = async (eventId: string, rows: { name: string; email: string; company: string; ticket_type: string }[]) => {
    const result = await dataStore.importEventAttendees(eventId, rows);
    await refreshData();
    return result;
  };

  const handleSendEventCards = async (eventId: string) => {
    let sent = 0, failed = 0;
    for (let round = 0; round < 25; round++) {
      const result = await dataStore.sendEventCards(eventId);
      sent += result.sent; failed += result.failed;
      if (result.remaining === 0 || result.sent === 0) break;
    }
    return { sent, failed, status: await dataStore.getCardClaimStatus(eventId) };
  };

  const handleCreateEventCards = async (eventId: string) => {
    const result = await dataStore.createEventCards(eventId);
    await refreshData();
    return result;
  };

  const handleAddRegistration = async (regData: Omit<EventRegistration, 'id' | 'created_at' | 'checked_in'>) => {
    try {
      await dataStore.addEventRegistration(regData);
      await refreshData();
    } catch (err) {
      throw err;
    }
  };

  useEffect(() => {
    if (currentOrg && route.tab === 'employees' && route.action === 'share') {
      try { localStorage.setItem(sharedKey(currentOrg.id), '1'); } catch { /* ignore */ }
    }
  }, [currentOrg, route.tab, route.action]);

  const isSoloMode = company?.account_mode === 'individual';

  const personalNavItems = [
    { id: 'overview', label: 'Home', icon: House },
    { id: 'employees', label: 'My cards', icon: IdCard, badge: employees.length },
    { id: 'leads', label: 'Contacts', icon: BookUser, badge: leads.length },
    { id: 'campaigns', label: 'Campaigns', icon: Megaphone },
    { id: 'assets', label: 'Sharing assets', icon: Share2 },
    { id: 'card-settings', label: 'Design', icon: Palette },
    { id: 'analytics', label: 'Insights', icon: ChartNoAxesColumn },
  ];

  const companyNavItems = [
    { id: 'overview', label: 'Home', icon: House },
    { id: 'employees', label: 'Cards', icon: IdCard, badge: employees.length },
    { id: 'leads', label: 'Contacts', icon: BookUser, badge: leads.length },
    { id: 'events', label: 'Events', icon: CalendarDays, badge: eventItems.length },
    { id: 'campaigns', label: 'Campaigns', icon: Megaphone },
    { id: 'assets', label: 'Sharing assets', icon: Share2 },
    { id: 'analytics', label: 'Insights', icon: ChartNoAxesColumn },
  ];

  const manageNavItems = [
    { id: 'people', label: 'People', icon: Users },
    { id: 'departments', label: 'Departments', icon: Building2, badge: departments.length },
    { id: 'card-settings', label: 'Card defaults', icon: LayoutTemplate },
    { id: 'enterprise', label: 'Access & Governance', icon: ShieldCheck },
    { id: 'integrations', label: 'Integrations', icon: Plug },
    { id: 'billing', label: 'Plan & usage', icon: CreditCard },
    { id: 'company-settings', label: 'Brand & workspace', icon: Settings },
  ];

  const navGroups = isSoloMode
    ? [
        { title: 'Workspace', items: personalNavItems },
        { title: 'Account', items: [{ id: 'integrations', label: 'Integrations', icon: Plug }, { id: 'company-settings', label: 'Workspace settings', icon: Settings }] },
      ]
    : [
        { title: 'Workspace', items: companyNavItems },
        { title: 'Manage', items: manageNavItems },
      ];

  if (loading || (!loadError && route.workspaceId && currentOrg?.id !== route.workspaceId)) {
    return (
      <div className="min-h-screen bg-surface flex items-center justify-center p-6 text-slate">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 rounded-full border-2 border-brand-blue border-t-transparent animate-spin" />
          <span className="text-sm font-sans tracking-tight">Opening your workspace…</span>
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
    <a href="/admin" className="btn btn-secondary">Open your available workspace</a>
    <Button variant="ghost" onClick={handleSignOut}>Sign out</Button>
  </main>;

  if (!currentOrg) {
    return <main className="min-h-screen bg-surface flex items-center justify-center p-6"><form className="card max-w-md w-full space-y-5" onSubmit={async e => {
      e.preventDefault(); if (renameSubmitting || !renameValue.trim()) return;
      setRenameSubmitting(true); setCompanyActionError('');
      try {
        const existing = await dataStore.getActiveOrganization();
        if (!existing) await dataStore.createWorkspace({ name: renameValue.trim() });
        await dataStore.updateCompanySettings({ account_mode: setupMode });
        const created = await dataStore.getActiveOrganization();
        if (created) { setLoading(true); navigate(workspacePath(created.id, 'overview')); }
        else throw new Error('Workspace setup did not finish. Please try again.');
      } catch (err) { setCompanyActionError(errorMessage(err)); }
      finally { setRenameSubmitting(false); }
    }}><p className="eyebrow">Let&apos;s get you set up</p><h1 className="text-3xl">Create your account</h1><p className="text-sm text-slate">Choose how you will use HeyHeyy. You can change this later in settings.</p><fieldset className="grid gap-2">{(['individual', 'company'] as const).map(mode => <button key={mode} type="button" aria-pressed={setupMode === mode} onClick={() => setSetupMode(mode)} className={`rounded-xl border p-3 text-left ${setupMode === mode ? 'border-brand-blue bg-brand-blue/5 ring-1 ring-brand-blue' : 'border-hairline hover:bg-surface'}`}><span className="block text-sm font-semibold">{ACCOUNT_TYPES[mode].label}</span><span className="mt-1 block text-xs text-slate">{ACCOUNT_TYPES[mode].summary}</span><span className="mt-1 block text-[11px] text-steel">{ACCOUNT_TYPES[mode].examples}</span></button>)}</fieldset><label className="block text-sm">{setupMode === 'company' ? 'Organisation name' : 'Your name'}<input required value={renameValue} onChange={e => setRenameValue(e.target.value)} placeholder={setupMode === 'company' ? 'e.g. Acme Corp, Riverside University' : 'e.g. Alex Morgan'} className="w-full mt-2"/></label>{companyActionError && <p role="alert" className="text-sm text-red-700">{companyActionError}</p>}<Button type="submit" disabled={renameSubmitting}>{renameSubmitting ? 'Creating…' : 'Create workspace'}</Button><Button variant="ghost" type="button" onClick={handleSignOut}>Sign out</Button></form></main>;
  }

  const workspaceDisplayName = currentOrg
    ? (isWorkspaceContainerName(currentOrg.name) ? (isSoloMode ? 'Individual account' : 'Organisation account') : currentOrg.name)
    : '';

  return (
    <div className="workspace min-h-screen bg-surface flex flex-col md:flex-row font-sans">
      <a href="#workspace-main" className="skip-link">Skip to content</a>
      <div className="md:hidden workspace-mobile-header">
        <a href="/" aria-label="HeyHeyy home"><img src="/assets/0ae4f.svg" alt="HeyHeyy" className="h-7 w-auto" /></a>
        <span className="truncate text-xs text-slate max-w-40">{workspaceDisplayName}</span>
        <Button variant="icon" aria-label={mobileMenuOpen ? 'Close navigation' : 'Open navigation'} aria-expanded={mobileMenuOpen} aria-controls="workspace-sidebar" onClick={() => setMobileMenuOpen(!mobileMenuOpen)}>{mobileMenuOpen ? <X size={20}/> : <Menu size={20}/>}</Button>
      </div>
      <WorkspaceSidebar
        open={mobileMenuOpen}
        organizations={organizations}
        currentOrg={currentOrg}
        currentUser={currentUser}
        isSoloMode={isSoloMode}
        groups={navGroups}
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onSwitchWorkspace={id => { setLoading(true); navigate(workspacePath(id, activeTab)); }}
        onCreateWorkspace={() => { setCompanyAction('create'); setCompanyActionError(''); setRenameValue(''); setRenameOpen(true); }}
        onSignOut={handleSignOut}
      />

      {/* Main Admin Workspace Content */}
      <main id="workspace-main" className="workspace-content flex-1 min-w-0 p-4 sm:p-6 xl:p-10 max-w-7xl">
        <div className="workspace-breadcrumb"><span>{workspaceDisplayName}</span><span aria-hidden="true">/</span><span>{destinations[activeTab]?.label ?? "Page not found"}</span></div>
        {activeTab === "not-found" && <section className="card"><h1 className="text-2xl">Page not found</h1><p className="text-slate my-4">This workspace page is unavailable.</p><Button onClick={() => setActiveTab("overview")}>Return Home</Button></section>}
        {activeTab === "people" && <PeopleView employees={employees} departments={departments} onEdit={handleOpenEdit} onCreate={handleOpenAddBusinessCard}/> }
        {resourceError && <section role="alert" className="card mb-6"><h2 className="text-xl">Record unavailable</h2><p className="text-slate my-3">{resourceError}</p><Button onClick={() => setActiveTab(activeTab)}>Back to {destinations[activeTab]?.label}</Button></section>}
        {activeTab === 'employees' && employees.find(card => card.id === route.resourceId) && route.action !== 'edit' && <CardOverview card={employees.find(card => card.id === route.resourceId)!} company={company} sharing={route.action === 'share'} onBack={() => setActiveTab('employees')} onEdit={() => handleOpenEdit(employees.find(card => card.id === route.resourceId)!)} onShare={() => navigate(workspacePath(currentOrg.id, 'employees', `/${encodeURIComponent(route.resourceId)}/share`))}/>}
        {activeTab === 'leads' && leads.find(lead => lead.id === route.resourceId) && <ContactDetail contact={leads.find(lead => lead.id === route.resourceId)!} onBack={() => setActiveTab('leads')}/>}

        {authError && <p role="alert" className="mb-4 rounded-xl bg-amber-50 p-4 text-sm text-amber-900">{authError}</p>}
        {activeTab === 'overview' && <WorkspaceHome employees={employees} company={company} analytics={analytics} leads={leads} events={eventItems} name={currentUser.full_name} onNavigate={setActiveTab} onCreate={handleOpenAddBusinessCard} onEdit={handleOpenEdit} onShare={card => navigate(workspacePath(currentOrg.id, 'employees', `/${encodeURIComponent(card.id)}/share`))} workspaceId={currentOrg.id} teamCount={workspaceMembers.filter(member => member.user_id !== currentUser.id).length} canInvite={currentOrg.member_role === 'owner' || currentOrg.member_role === 'admin'}/>}

        {activeTab === 'employees' && (!route.resourceId || route.resourceId.startsWith('new') || route.action === 'edit') && (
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
            onOpenCard={card => navigate(workspacePath(currentOrg.id, 'employees', `/${encodeURIComponent(card.id)}`))}
            onEditEmployee={handleOpenEdit}
            onToggleStatus={handleToggleStatus}
            onDeleteEmployee={handleDeleteEmployee}
          />
        )}

        {activeTab === 'leads' && !route.resourceId && (
          <LeadsView leads={leads} employees={employees} onOpenContact={lead => navigate(workspacePath(currentOrg.id, 'leads', `/${encodeURIComponent(lead.id)}`))} onUpdateContact={handleUpdateContact} onArchiveContact={handleArchiveContact} onRestoreContact={handleRestoreContact} onMergeContacts={handleMergeContacts} onSampleContacts={handleSampleContacts} hasCards={employees.length > 0} campaigns={campaigns} onAssignCampaign={handleAssignCampaign} />
        )}

        {activeTab === 'integrations' && (
          <IntegrationsView canManage={currentOrg.member_role === 'owner' || currentOrg.member_role === 'admin'} />
        )}

        {activeTab === 'campaigns' && (
          <CampaignsView leads={leads} employees={employees} canManage={currentOrg.member_role === 'owner' || currentOrg.member_role === 'admin'} onRefresh={refreshData} />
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
            onOpenCreateModal={() => navigate(workspacePath(currentOrg.id, 'events', '/new'))}
            onSelectEvent={evt => navigate(workspacePath(currentOrg.id, 'events', `/${encodeURIComponent(evt.id)}`))}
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
            members={workspaceMembers}
            currentRole={currentOrg.member_role || 'member'}
            membersBusy={membersBusy}
            membersError={membersError}
            onInvite={handleInviteMember}
            onChangeRole={handleChangeMemberRole}
            onRemove={handleRemoveMember}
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
        onClose={guardClose(() => {
          setBusinessCardModalOpen(false);
          setEditingBusinessCard(null); setActiveTab('employees');
        })}
        onSave={handleSaveBusinessCard}
        employee={editingBusinessCard}
        departments={departments}
        company={company}
      />

      {/* 2. Dedicated Event Pass Creation / Edit Modal */}
      <EventPassEditorModal
        isOpen={eventPassModalOpen}
        onClose={guardClose(() => {
          setEventPassModalOpen(false);
          setEditingEventPass(null); setActiveTab('employees');
        })}
        onSave={handleSaveEventPass}
        employee={editingEventPass}
        events={eventItems}
        registrations={eventRegistrations}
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
        onClose={guardClose(() => { setModalOpen(false); setActiveTab('employees'); })}
        onSave={handleSaveEmployee}
        employee={editingEmployee}
        departments={departments}
        company={company}
      />

      {/* Create Event Modal */}
      <CreateEventModal
        isOpen={createEventModalOpen}
        onClose={guardClose(() => { setCreateEventModalOpen(false); setActiveTab('events'); })}
        onCreate={handleCreateEvent}
      />

      {/* Event Details & Attendees Management Modal */}
      <EventDetailModal
        isOpen={Boolean(selectedEventForDetail)}
        onClose={() => { setSelectedEventForDetail(null); setActiveTab('events'); }}
        event={selectedEventForDetail}
        registrations={eventRegistrations.filter(r => r.event_id === selectedEventForDetail?.id)}
        onToggleCheckIn={id => { void handleToggleCheckIn(id).catch(error => setLoadError(errorMessage(error))); }}
        onAddRegistration={handleAddRegistration}
        onImportAttendees={handleImportAttendees}
        onCreateCards={handleCreateEventCards}
        onSendCards={handleSendEventCards}
        onClaimStatus={eventId => dataStore.getCardClaimStatus(eventId)}
        onLoadBadges={eventId => dataStore.getEventBadges(eventId)}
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
          aria-label={companyAction === 'create' ? 'Create workspace' : 'Rename company'}
          onClick={(e) => { if (e.target === e.currentTarget) setRenameOpen(false); }}
        >
          <form onSubmit={async e => {
            e.preventDefault();
            if (!renameValue.trim() || renameSubmitting) return;
            setRenameSubmitting(true); setCompanyActionError('');
            try {
              if (companyAction === 'create') {
                await dataStore.createWorkspace({ name: renameValue.trim() });
                const created = await dataStore.getActiveOrganization();
                if (created) { setRenameOpen(false); setLoading(true); navigate(workspacePath(created.id, 'overview')); return; }
              }
              else await dataStore.updateCompanySettings({ company_name: renameValue.trim() });
              await refreshData(); setRenameOpen(false);
            } catch (err) { setCompanyActionError(errorMessage(err)); }
            finally { setRenameSubmitting(false); }
          }} className="bg-white border border-hairline rounded-2xl shadow-2xl w-full max-w-sm p-6 space-y-4 animate-fade-in">
            <h3 className="font-sans text-base font-semibold text-ink">{companyAction === 'create' ? 'Create a workspace' : 'Rename company'}</h3>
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
                {renameSubmitting ? 'Saving…' : companyAction === 'create' ? 'Create workspace' : 'Save'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
