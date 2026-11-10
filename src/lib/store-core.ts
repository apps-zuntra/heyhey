import { employeeFromRecord, employeeToRecord } from './card-record';
import type { SupabaseClient } from '@supabase/supabase-js';
import { parseScan } from '../utils/event-door';
import type { AnalyticsSummary, Webhook, WebhookDelivery, Campaign, CampaignInsights, CardLeadForm, BillingSummary, CardEvent, CompanySettings, Department, Employee, EventItem, EventRegistration, LeadActivity, LeadContact, Organization, UserProfile, WorkspaceMember, MemberRole } from '../types';
import { assertFunctionResult, assertResult } from './errors';

export const INITIAL_COMPANY_SETTINGS: CompanySettings = { id: '', company_name: 'Your Company', logo_url: '', website: '', primary_color: '#ffd02f', secondary_color: '#4262ff', default_bio: '', default_theme: 'ivory' };
export const INITIAL_ANALYTICS: AnalyticsSummary = { totalViews: 0, uniqueVisitors: 0, totalQrScans: 0, totalContactSaves: 0, totalContactExchanges: 0, totalShares: 0, totalLinkClicks: 0, sourceBreakdown: {}, deviceBreakdown: {}, eventsByDate: [], eventsByType: { view: 0, qr_scan: 0, save_contact: 0, exchange_contact: 0, share: 0, email_click: 0, phone_click: 0, linkedin_click: 0, website_click: 0, calendar_click: 0, showcase_click: 0 } };
export interface CardPolicy { indexable: boolean; allowPublicQrDownload: boolean; showDirectCall: boolean; showWhatsApp: boolean }
export const DEFAULT_CARD_POLICY: CardPolicy = { indexable: true, allowPublicQrDownload: true, showDirectCall: true, showWhatsApp: true };
import { rankCards, type CardRank } from '../utils/card-ranking';
export type PublicCardData = { employee: Employee; company: CompanySettings & { card_settings?: CardPolicy } };

export function summarizeEvents(events: CardEvent[], timeframe = '30d', employeeId?: string, now = Date.now()): AnalyticsSummary {
  const summary: AnalyticsSummary = structuredClone(INITIAL_ANALYTICS);
  const days = timeframe === 'all' ? Infinity : Number.parseInt(timeframe, 10);
  const cutoff = now - (Number.isFinite(days) ? days : 30) * 86400000;
  const byDate = new Map<string, { date: string; views: number; interactions: number }>();
  const visitors = new Set<string>();
  for (const event of events) {
    const time = Date.parse(event.created_at);
    if ((employeeId && event.employee_id !== employeeId) || !Number.isFinite(time) || time > now || (timeframe !== 'all' && time < cutoff)) continue;
    const type = event.event_type;
    if (!(type in summary.eventsByType)) continue;
    summary.eventsByType[type]++;
    if (type === 'view') {
      summary.totalViews++;
      const visitor = typeof event.metadata?.visitor_id === 'string' ? event.metadata.visitor_id : '';
      if (visitor) visitors.add(visitor);
      const source = typeof event.metadata?.source === 'string' ? event.metadata.source : 'direct';
      const device = typeof event.metadata?.device === 'string' ? event.metadata.device : 'unknown';
      summary.sourceBreakdown[source] = (summary.sourceBreakdown[source] || 0) + 1;
      summary.deviceBreakdown[device] = (summary.deviceBreakdown[device] || 0) + 1;
    }
    if (type === 'qr_scan') summary.totalQrScans++;
    if (type === 'save_contact') summary.totalContactSaves++;
    if (type === 'exchange_contact') summary.totalContactExchanges++;
    if (type === 'share') summary.totalShares++;
    if (['email_click', 'phone_click', 'linkedin_click', 'website_click', 'calendar_click', 'showcase_click'].includes(type)) summary.totalLinkClicks++;
    const date = new Date(time).toISOString().slice(0, 10);
    const bucket = byDate.get(date) || { date, views: 0, interactions: 0 };
    if (type === 'view') bucket.views++; else bucket.interactions++;
    byDate.set(date, bucket);
  }
  summary.eventsByDate = [...byDate.values()].sort((a, b) => a.date.localeCompare(b.date));
  summary.uniqueVisitors = visitors.size;
  return summary;
}

function companyFromOrg(org: Organization): CompanySettings {
  const storedMode = (org as Organization & { card_settings?: { account_mode?: string } }).card_settings?.account_mode;
  const mode = storedMode === 'individual' || storedMode === 'company' ? storedMode : org.account_mode || 'company';

  return {
    id: org.id,
    company_name: org.name,
    logo_url: org.logo_url,
    website: org.website,
    primary_color: org.primary_color,
    secondary_color: org.secondary_color,
    default_bio: org.default_bio || '',
    default_theme: org.default_theme,
    account_mode: mode,
    card_settings: { ...DEFAULT_CARD_POLICY, ...(org.card_settings || {}) } as CompanySettings['card_settings'],
  };
}

/** Injectable client. All DB operations go through SECURITY DEFINER RPCs — no direct table access. */
export function createDataStore(getClient: () => SupabaseClient, storage: Pick<Storage, 'getItem' | 'setItem'>) {
  const db = () => getClient();

  // Read the session token from localStorage (written by auth.tsx on login/register).
  function getToken(): string {
    try {
      const raw = storage.getItem('zuntra_secure_session');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed?.token) return parsed.token as string;
      }
    } catch { /* ignore parse errors */ }
    throw new Error('Please sign in to access your workspace.');
  }

  // Workspace list cache: one screen triggers many data calls and each used to
  // re-fetch the list. Share the in-flight request and keep it for a few seconds;
  // anything that changes workspaces clears it, and it is keyed by session token.
  const WORKSPACE_TTL_MS = 5000;
  let wsCache: { token: string; at: number; promise: Promise<Organization[]> } | null = null;
  function invalidateWorkspaces() { wsCache = null; }
  function fetchWorkspaces(): Promise<Organization[]> {
    const token = getToken();
    if (wsCache && wsCache.token === token && Date.now() - wsCache.at < WORKSPACE_TTL_MS) return wsCache.promise;
    const promise = (async () => {
      const rows = assertResult(await db().rpc('zuntra_get_workspaces', { p_token: token })) as Organization[];
      return rows.map(org => ({ ...org, owner_id: org.owner_id ?? org.zuntra_owner_id }));
    })();
    const entry = { token, at: Date.now(), promise };
    wsCache = entry;
    promise.catch(() => { if (wsCache === entry) wsCache = null; });
    return promise;
  }

  // Resolve active organization ID (from localStorage preference or first workspace).
  async function orgId(): Promise<string> {
    const org = await store.getActiveOrganization();
    if (!org) throw new Error('Create or select a workspace before saving data.');
    return org.id;
  }

  const store = {
    // ── User ──────────────────────────────────────────────────────────────────
    async getCurrentUser(): Promise<UserProfile> {
      try {
        const raw = storage.getItem('zuntra_secure_session');
        if (raw) {
          const session = JSON.parse(raw);
          if (session?.user) return session.user as UserProfile;
        }
      } catch { /* ignore */ }
      throw new Error('Please sign in.');
    },

    // ── Workspaces ────────────────────────────────────────────────────────────
    async getOrganizations(): Promise<Organization[]> {
      return fetchWorkspaces();
    },
    async getActiveOrganization(): Promise<Organization | null> {
      const orgs = await fetchWorkspaces();
      let selected: string | null = null;
      try {
        const uid = JSON.parse(storage.getItem('zuntra_secure_session') || '{}')?.user?.id;
        if (uid) selected = storage.getItem(`zuntra_workspace:${uid}`);
      } catch { /* ignore */ }
      return orgs.find(org => org.id === selected) || orgs[0] || null;
    },
    async selectOrganization(id: string) {
      const orgs = await store.getOrganizations();
      if (!orgs.some(org => org.id === id)) throw new Error('Workspace access denied.');
      try {
        const uid = JSON.parse(storage.getItem('zuntra_secure_session') || '{}')?.user?.id;
        if (uid) storage.setItem(`zuntra_workspace:${uid}`, id);
      } catch { /* ignore */ }
    },

    async getWorkspaceMembers(workspaceId: string): Promise<WorkspaceMember[]> {
      return assertResult(await db().rpc('zuntra_list_members', { p_token: getToken(), p_workspace_id: workspaceId })) as WorkspaceMember[];
    },
    async inviteWorkspaceMember(workspaceId: string, email: string, role: Exclude<MemberRole, 'owner'>): Promise<void> {
      assertResult(await db().rpc('zuntra_invite_member', { p_token: getToken(), p_workspace_id: workspaceId, p_email: email.trim().toLowerCase(), p_role: role }));
    },
    async updateWorkspaceMember(workspaceId: string, memberId: string, role: Exclude<MemberRole, 'owner'>): Promise<void> {
      assertResult(await db().rpc('zuntra_update_member_role', { p_token: getToken(), p_workspace_id: workspaceId, p_member_id: memberId, p_role: role }));
    },
    async removeWorkspaceMember(workspaceId: string, memberId: string): Promise<void> {
      assertResult(await db().rpc('zuntra_remove_member', { p_token: getToken(), p_workspace_id: workspaceId, p_member_id: memberId }));
      invalidateWorkspaces();
    },
    async getBillingSummary(workspaceId: string): Promise<BillingSummary> {
      return assertResult(await db().rpc('zuntra_get_billing_summary', { p_token: getToken(), p_workspace_id: workspaceId })) as BillingSummary;
    },
    async createCheckout(workspaceId: string, plan: 'pro' | 'team', interval: 'month' | 'year'): Promise<string> {
      const result = await assertFunctionResult<{ url?: string }>(await db().functions.invoke('create-checkout-session', { body: { workspaceId, plan, interval }, headers: { 'x-zuntra-session': getToken() } }));
      if (!result.url) throw new Error('Checkout did not return a destination.');
      return result.url;
    },
    async createBillingPortal(workspaceId: string): Promise<string> {
      const result = await assertFunctionResult<{ url?: string }>(await db().functions.invoke('create-portal-session', { body: { workspaceId }, headers: { 'x-zuntra-session': getToken() } }));
      if (!result.url) throw new Error('Billing portal did not return a destination.');
      return result.url;
    },
    async createWorkspace(data: Partial<Organization>): Promise<void> {
      const token = getToken();
      const name = data.name?.trim();
      if (!name) throw new Error('Enter a workspace name.');
      const slug = `${name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'workspace'}-${Date.now().toString(36)}`;
      invalidateWorkspaces();
      const result = assertResult(await db().rpc('zuntra_create_workspace', {
        p_token: token,
        p_name: name,
        p_slug: slug,
        p_purpose: data.purpose || 'business',
        p_primary_color: data.primary_color || '#ffd02f',
        p_secondary_color: data.secondary_color || '#4262ff',
        p_default_theme: data.default_theme || 'ivory',
      })) as { id: string };
      invalidateWorkspaces();
      if (data.account_mode) {
        assertResult(await db().rpc('zuntra_update_workspace', { p_token: token, p_workspace_id: result.id, p_changes: { card_settings: { account_mode: data.account_mode } } }));
        invalidateWorkspaces();
      }
      try {
        const uid = JSON.parse(storage.getItem('zuntra_secure_session') || '{}')?.user?.id;
        if (uid && result?.id) storage.setItem(`zuntra_workspace:${uid}`, result.id);
      } catch { /* ignore */ }
    },

    // ── Cards (Employees) ──────────────────────────────────────────────────────
    async getEmployees(): Promise<Employee[]> {
      const rows = assertResult(await db().rpc('zuntra_list_cards', { p_token: getToken(), p_org_id: await orgId() }));
      return (rows || []).map(employeeFromRecord);
    },
    async getPublicCard(slug: string): Promise<PublicCardData | null> {
      const record = assertResult(await db().rpc('zuntra_public_card', { card_slug: slug }));
      if (!record) return null;
      if (record.employee) return { ...record, employee: employeeFromRecord(record.employee) } as PublicCardData;
      return { employee: employeeFromRecord(record), company: { ...INITIAL_COMPANY_SETTINGS,
        company_name: record.org_name || '', logo_url: record.org_logo || '', website: record.org_website || '',
        primary_color: record.primary_color || INITIAL_COMPANY_SETTINGS.primary_color,
        secondary_color: record.secondary_color || INITIAL_COMPANY_SETTINGS.secondary_color,
      } };
    },
    async getEmployeeBySlug(slug: string): Promise<Employee | null> { return (await store.getPublicCard(slug))?.employee || null; },
    async createEmployee(data: Partial<Employee>): Promise<void> {
      if (!data.full_name?.trim()) throw new Error('Enter a name for this card.');
      if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(data.slug || '')) throw new Error('Use lowercase letters, numbers, and single hyphens for the card link.');
      assertResult(await db().rpc('zuntra_create_card', { p_token: getToken(), p_org_id: await orgId(), p_data: employeeToRecord(data) }));
    },
    async updateEmployee(id: string, data: Partial<Employee>): Promise<void> {
      const organizationId = await orgId();
      const rows = assertResult(await db().rpc('zuntra_list_cards', { p_token: getToken(), p_org_id: organizationId }));
      const previous = (rows || []).find((row: { id: string }) => row.id === id);
      if (!previous) throw new Error('Card not found in this company. Reload the directory before editing.');
      assertResult(await db().rpc('zuntra_update_card', { p_token: getToken(), p_card_id: id, p_org_id: organizationId, p_data: { ...employeeToRecord(data, previous), updated_at: new Date().toISOString() } }));
    },
    async deleteEmployee(id: string): Promise<void> {
      assertResult(await db().rpc('zuntra_delete_card', { p_token: getToken(), p_card_id: id, p_org_id: await orgId() }));
    },

    // ── Email signatures ─────────────────────────────────────────────────────
    async getSignature(cardId: string): Promise<import('../utils/signature-settings').SignatureSettings | null> {
      const settings = assertResult(await db().rpc('zuntra_get_signature', { p_token: getToken(), p_card_id: cardId }));
      return (settings || null) as import('../utils/signature-settings').SignatureSettings | null;
    },
    async saveSignature(cardId: string, settings: import('../utils/signature-settings').SignatureSettings): Promise<import('../utils/signature-settings').SignatureSettings> {
      return assertResult(await db().rpc('zuntra_save_signature', { p_token: getToken(), p_card_id: cardId, p_settings: settings })) as import('../utils/signature-settings').SignatureSettings;
    },
    async getTeamSignature(workspaceId: string): Promise<import('../utils/signature-settings').TeamSignatureTemplate | null> {
      const template = assertResult(await db().rpc('zuntra_get_team_signature', { p_token: getToken(), p_org_id: workspaceId }));
      return (template || null) as import('../utils/signature-settings').TeamSignatureTemplate | null;
    },
    async saveTeamSignature(workspaceId: string, template: import('../utils/signature-settings').TeamSignatureTemplate): Promise<import('../utils/signature-settings').TeamSignatureTemplate> {
      return assertResult(await db().rpc('zuntra_save_team_signature', { p_token: getToken(), p_org_id: workspaceId, p_template: template })) as import('../utils/signature-settings').TeamSignatureTemplate;
    },

    // ── Departments ────────────────────────────────────────────────────────────
    async getDepartments(): Promise<Department[]> {
      return assertResult(await db().rpc('zuntra_list_departments', { p_token: getToken(), p_org_id: await orgId() })) as Department[];
    },
    async createDepartment(name: string): Promise<void> {
      if (!name.trim()) throw new Error('Enter a department name.');
      assertResult(await db().rpc('zuntra_create_department', { p_token: getToken(), p_org_id: await orgId(), p_name: name.trim() }));
    },
    async deleteDepartment(id: string): Promise<void> {
      assertResult(await db().rpc('zuntra_delete_department', { p_token: getToken(), p_dept_id: id, p_org_id: await orgId() }));
    },

    // ── Company Settings (reads/writes via workspace) ──────────────────────────
    async getCompanySettings(): Promise<CompanySettings> {
      const org = await store.getActiveOrganization();
      if (!org) throw new Error('No workspace selected.');
      return companyFromOrg(org);
    },
    async getCompanySettingsForEmployee(emp?: Employee | null): Promise<CompanySettings> {
      if (!emp) throw new Error('Card not found.');
      const card = await store.getPublicCard(emp.slug);
      if (!card) throw new Error('Card not found.');
      return card.company;
    },
    async updateCompanySettings(changes: Partial<CompanySettings>): Promise<void> {
      const { company_name, account_mode, ...rest } = changes;
      const oid = await orgId();
      await store.updateOrganization(oid, {
        ...rest,
        ...(company_name !== undefined ? { name: company_name } : {}),
        ...(account_mode !== undefined ? { account_mode } : {}),
      });
    },
    async updateOrganization(id: string, changes: Partial<Organization>): Promise<void> {
      if ('plan_tier' in changes || 'card_limit' in changes) throw new Error('Subscription changes require a billing integration. No plan change has been made.');
      const changesJson: Record<string, unknown> = {};
      if (changes.name !== undefined) changesJson.name = changes.name;
      if (changes.logo_url !== undefined) changesJson.logo_url = changes.logo_url;
      if (changes.website !== undefined) changesJson.website = changes.website;
      if (changes.primary_color !== undefined) changesJson.primary_color = changes.primary_color;
      if (changes.secondary_color !== undefined) changesJson.secondary_color = changes.secondary_color;
      if (changes.default_bio !== undefined) changesJson.default_bio = changes.default_bio;
      if (changes.default_theme !== undefined) changesJson.default_theme = changes.default_theme;
      if (changes.purpose !== undefined) changesJson.purpose = changes.purpose;
      if (changes.card_settings !== undefined) changesJson.card_settings = changes.card_settings;
      if (changes.account_mode !== undefined) {
        const org = (await store.getOrganizations()).find(item => item.id === id);
        if (!org) throw new Error('Workspace access denied.');
        changesJson.card_settings = { ...(org as Organization & { card_settings?: Record<string, unknown> }).card_settings, account_mode: changes.account_mode };
      }
      assertResult(await db().rpc('zuntra_update_workspace', { p_token: getToken(), p_workspace_id: id, p_changes: changesJson }));
      invalidateWorkspaces();
    },
    async getCardPolicy(): Promise<CardPolicy> {
      const org = await store.getActiveOrganization();
      return { ...DEFAULT_CARD_POLICY, ...(org as Organization & { card_settings?: CardPolicy })?.card_settings };
    },
    async saveCardPolicy(policy: CardPolicy): Promise<void> {
      const org = await store.getActiveOrganization();
      if (!org) throw new Error('No workspace selected.');
      const existing = (org as Organization & { card_settings?: Record<string, unknown> }).card_settings;
      assertResult(await db().rpc('zuntra_update_workspace', { p_token: getToken(), p_workspace_id: org.id, p_changes: { card_settings: { ...existing, ...policy } } }));
      invalidateWorkspaces();
    },

    // ── Analytics ──────────────────────────────────────────────────────────────
    async getEvents(): Promise<CardEvent[]> {
      const rows = assertResult(await db().rpc('zuntra_list_card_events', { p_token: getToken(), p_org_id: await orgId() }));
      return (rows || []).map((row: any) => ({ ...row, employee_id: row.employee_id ?? row.card_id, metadata: row.metadata ?? row.event_metadata }));
    },
    async getAnalytics(timeframe = '30d', employeeId?: string): Promise<AnalyticsSummary> {
      return summarizeEvents(await store.getEvents(), timeframe, employeeId);
    },

    async getCardRanking(timeframe = '30d'): Promise<CardRank[]> {
      return rankCards(await store.getEvents(), timeframe);
    },

    // ── Event Items ────────────────────────────────────────────────────────────
    async getEventItems(): Promise<EventItem[]> {
      const rows = assertResult(await db().rpc('zuntra_list_events', { p_token: getToken(), p_org_id: await orgId() })) as Record<string, any>[];
      return rows.map(row => ({ ...row, organization_id: row.org_id, name: row.name ?? row.title ?? '', date: row.date ?? row.start_at ?? '', banner_url: row.banner_url ?? row.cover_url ?? '', expected_attendees: row.expected_attendees ?? row.meta?.expected_attendees ?? 0, ticket_types: row.ticket_types ?? row.meta?.ticket_types ?? [] })) as EventItem[];
    },
    async getPublicEvent(slug: string): Promise<EventItem | null> {
      const row = assertResult(await db().rpc('zuntra_public_event', { event_slug: slug })) as Record<string, any> | null;
      return row ? ({ ...row, organization_id: row.org_id, name: row.name ?? row.title ?? '', date: row.date ?? row.start_at ?? '', banner_url: row.banner_url ?? row.cover_url ?? '', expected_attendees: row.expected_attendees ?? row.meta?.expected_attendees ?? 0, ticket_types: row.ticket_types ?? row.meta?.ticket_types ?? [] } as EventItem) : null;
    },
    async createEventItem(data: Partial<EventItem>): Promise<void> {
      assertResult(await db().rpc('zuntra_create_event', { p_token: getToken(), p_org_id: await orgId(), p_data: { ...data, title: data.name, start_at: data.date || null, cover_url: data.banner_url || '', meta: { expected_attendees: data.expected_attendees || 0, ticket_types: data.ticket_types || [] } } }));
    },
    async getStaffEvent(id: string): Promise<EventItem | null> {
      const row = assertResult(await db().rpc('zuntra_get_event', { p_token: getToken(), p_event_id: id })) as Record<string, any> | null;
      return row ? ({ ...row, organization_id: row.org_id, name: row.title ?? '', date: row.start_at ?? '', banner_url: row.cover_url ?? '', expected_attendees: row.meta?.expected_attendees ?? 0, ticket_types: row.meta?.ticket_types ?? [] } as EventItem) : null;
    },
    async getRegistrationsForEvent(id: string): Promise<EventRegistration[]> {
      const oid = await orgId();
      return assertResult(await db().rpc('zuntra_list_registrations', { p_token: getToken(), p_org_id: oid, p_event_id: id })) as EventRegistration[];
    },
    async getEventRegistrations(): Promise<EventRegistration[]> {
      return assertResult(await db().rpc('zuntra_list_registrations', { p_token: getToken(), p_org_id: await orgId() })) as EventRegistration[];
    },
    async addEventRegistration(data: Partial<EventRegistration>): Promise<EventRegistration> {
      return assertResult(await db().rpc('zuntra_register_event', {
        event_id: data.event_id, attendee_name: data.name?.trim(), attendee_email: data.email?.trim().toLowerCase(),
        attendee_company: data.company || '', ticket_type: data.ticket_type,
      }));
    },
    async checkIn(eventId: string, code: string): Promise<{ success: boolean; message: string; reg?: EventRegistration }> {
      const parsed = parseScan(code, eventId);
      if ('error' in parsed) return { success: false, message: parsed.error };
      const ticket = parsed.ticket;
      return assertResult(await db().rpc('zuntra_check_in', { p_token: getToken(), event_id: eventId, ticket }));
    },
    async importEventAttendees(eventId: string, rows: { name: string; email: string; company: string; ticket_type: string }[]): Promise<{ added: number; skipped: number; invalid: { row: number; reason: string }[] }> {
      return assertResult(await db().rpc('zuntra_import_registrations', { p_token: getToken(), p_event_id: eventId, p_rows: rows })) as { added: number; skipped: number; invalid: { row: number; reason: string }[] };
    },
    async createEventCards(eventId: string): Promise<{ created: number; total: number }> {
      return assertResult(await db().rpc('zuntra_create_event_cards', { p_token: getToken(), p_event_id: eventId })) as { created: number; total: number };
    },
    async getEventBadges(eventId: string): Promise<{ registration_id: string; name: string; company: string; ticket_type: string; slug: string }[]> {
      return (assertResult(await db().rpc('zuntra_event_badges', { p_token: getToken(), p_event_id: eventId })) || []) as { registration_id: string; name: string; company: string; ticket_type: string; slug: string }[];
    },
    // ── Card claims ─────────────────────────────────────────────────────────────
    async sendEventCards(eventId: string): Promise<{ sent: number; failed: number; remaining: number }> {
      return assertFunctionResult<{ sent: number; failed: number; remaining: number }>(await db().functions.invoke('card-claim', { body: { action: 'send_all', eventId }, headers: { 'x-zuntra-session': getToken() } }));
    },
    async getCardClaimStatus(eventId: string): Promise<{ with_card: number; unsent: number; sent: number; claimed: number }> {
      return assertResult(await db().rpc('zuntra_card_claim_status', { p_token: getToken(), p_event_id: eventId })) as { with_card: number; unsent: number; sent: number; claimed: number };
    },
    async claimPreview(token: string): Promise<{ name: string; role: string; company: string; event: string; slug: string; email_hint: string }> {
      return assertResult(await db().rpc('zuntra_claim_preview', { p_token: token })) as { name: string; role: string; company: string; event: string; slug: string; email_hint: string };
    },
    async requestClaimCode(token: string): Promise<void> {
      await assertFunctionResult(await db().functions.invoke('card-claim', { body: { action: 'otp', token } }));
    },
    async verifyClaimCode(token: string, otp: string): Promise<{ ok: boolean; grant?: string; message?: string; attempts_left?: number }> {
      return assertResult(await db().rpc('zuntra_claim_verify_otp', { p_token: token, p_otp: otp })) as { ok: boolean; grant?: string; message?: string; attempts_left?: number };
    },
    async completeClaim(token: string, grant: string): Promise<{ card_id: string; slug: string; workspace_id: string }> {
      return assertResult(await db().rpc('zuntra_claim_complete', { p_token: token, p_grant: grant, p_session: getToken() })) as { card_id: string; slug: string; workspace_id: string };
    },
    async toggleEventCheckIn(registrationId: string): Promise<void> {
      assertResult(await db().rpc('zuntra_toggle_check_in', { p_token: getToken(), registration_id: registrationId }));
    },

    // ── Leads ──────────────────────────────────────────────────────────────────
    async getLeads(): Promise<LeadContact[]> {
      const rows = assertResult(await db().rpc('zuntra_list_leads', { p_token: getToken(), p_org_id: await orgId() }));
      return (rows || []).map((row: any) => ({ ...row, employee_id: row.employee_id ?? row.card_id, name: row.name ?? row.contact_name ?? '', email: row.email ?? row.contact_email ?? '', phone: row.phone ?? row.contact_phone ?? '', company: row.company ?? row.contact_company ?? '', note: row.note ?? row.contact_note ?? '' }));
    },
    async updateLead(id: string, changes: Partial<Pick<LeadContact, 'status' | 'note' | 'tags' | 'assigned_user_id' | 'next_follow_up_at'>>): Promise<void> {
      assertResult(await db().rpc('zuntra_update_lead', { p_token: getToken(), p_org_id: await orgId(), p_lead_id: id, p_changes: changes }));
    },
    async archiveLead(id: string): Promise<void> {
      assertResult(await db().rpc('zuntra_archive_lead', { p_token: getToken(), p_org_id: await orgId(), p_lead_id: id }));
    },
    async mergeLeads(keepId: string, removeId: string): Promise<void> {
      assertResult(await db().rpc('zuntra_merge_leads', { p_token: getToken(), p_org_id: await orgId(), p_keep_id: keepId, p_remove_id: removeId }));
    },
    /** Adds a few clearly marked example contacts so a new workspace is not blank. Returns how many were added. */
    async loadSampleContacts(): Promise<number> {
      return Number(assertResult(await db().rpc('zuntra_load_sample_contacts', { p_token: getToken(), p_org_id: await orgId() }))) || 0;
    },
    /** Removes the example contacts (and only those). Returns how many were removed. */
    async clearSampleContacts(): Promise<number> {
      return Number(assertResult(await db().rpc('zuntra_clear_sample_contacts', { p_token: getToken(), p_org_id: await orgId() }))) || 0;
    },
    async restoreLead(id: string): Promise<void> {
      assertResult(await db().rpc('zuntra_restore_lead', { p_token: getToken(), p_org_id: await orgId(), p_lead_id: id }));
    },
    // ── Campaigns (event lead capture) ─────────────────────────────────────────
    async getCampaigns(): Promise<Campaign[]> {
      const rows = assertResult(await db().rpc('zuntra_list_campaigns', { p_token: getToken(), p_org_id: await orgId() }));
      return (rows || []).map((row: any) => ({ ...row, lead_count: Number(row.lead_count) || 0 })) as Campaign[];
    },
    async saveCampaign(campaign: Partial<Campaign>): Promise<string> {
      return assertResult(await db().rpc('zuntra_save_campaign', { p_token: getToken(), p_org_id: await orgId(), p_campaign: campaign })) as string;
    },
    async archiveCampaign(id: string, archive = true): Promise<void> {
      assertResult(await db().rpc('zuntra_archive_campaign', { p_token: getToken(), p_org_id: await orgId(), p_campaign_id: id, p_archive: archive }));
    },
    async assignLeadsToCampaign(leadIds: string[], campaignId: string | null): Promise<number> {
      return Number(assertResult(await db().rpc('zuntra_assign_leads_campaign', { p_token: getToken(), p_org_id: await orgId(), p_lead_ids: leadIds.map(Number), p_campaign_id: campaignId }))) || 0;
    },
    async getCampaignInsights(id: string): Promise<CampaignInsights> {
      return assertResult(await db().rpc('zuntra_campaign_insights', { p_token: getToken(), p_org_id: await orgId(), p_campaign_id: id })) as CampaignInsights;
    },
    /** Public: the form this card should show right now, or null when no campaign is running. */
    async getCardLeadForm(cardId: string): Promise<CardLeadForm | null> {
      try { return (assertResult(await db().rpc('zuntra_get_card_lead_form', { card_id: cardId })) as CardLeadForm | null) || null; }
      catch { return null; }
    },
    // ── Webhooks ───────────────────────────────────────────────────────────────
    async getWebhooks(): Promise<Webhook[]> {
      const rows = assertResult(await db().rpc('zuntra_list_webhooks', { p_token: getToken(), p_org_id: await orgId() }));
      return (rows || []).map((row: any) => ({ ...row, pending: Number(row.pending) || 0 })) as Webhook[];
    },
    /** Returns the signing secret only when one was just created or rotated. */
    async saveWebhook(webhook: { id?: string; name: string; url: string; is_active?: boolean; rotate_secret?: boolean }): Promise<{ id: string; secret: string | null }> {
      return assertResult(await db().rpc('zuntra_save_webhook', { p_token: getToken(), p_org_id: await orgId(), p_webhook: webhook })) as { id: string; secret: string | null };
    },
    async deleteWebhook(id: string): Promise<void> {
      assertResult(await db().rpc('zuntra_delete_webhook', { p_token: getToken(), p_org_id: await orgId(), p_webhook_id: id }));
    },
    async getWebhookDeliveries(id: string): Promise<WebhookDelivery[]> {
      return assertResult(await db().rpc('zuntra_list_webhook_deliveries', { p_token: getToken(), p_org_id: await orgId(), p_webhook_id: id })) as WebhookDelivery[];
    },
    async sendTestWebhook(id: string): Promise<void> {
      assertResult(await db().rpc('zuntra_send_test_webhook', { p_token: getToken(), p_org_id: await orgId(), p_webhook_id: id }));
      await store.dispatchWebhooks();
    },
    /** Asks the dispatcher to send whatever is queued. Best effort: a scheduled run also sends it, so failure is fine. */
    async dispatchWebhooks(): Promise<void> {
      try { await db().functions.invoke('webhook-dispatch', { body: {} }); } catch { /* the schedule will pick it up */ }
    },
    async getLeadActivities(id: string): Promise<LeadActivity[]> {
      return assertResult(await db().rpc('zuntra_list_lead_activities', { p_token: getToken(), p_org_id: await orgId(), p_lead_id: id })) as LeadActivity[];
    },

    // ── Public Analytics ───────────────────────────────────────────────────────
    async logEvent(employeeId: string, type: string, metadata?: Record<string, unknown>): Promise<void> {
      try { assertResult(await db().rpc('zuntra_log_card_event', { card_id: employeeId, event_type: type, event_metadata: metadata || {} })); }
      catch { console.warn('Card analytics could not be recorded.'); }
    },
    async exchangeContact(employeeId: string, payload: Record<string, unknown> = {}): Promise<void> {
      assertResult(await db().rpc('zuntra_exchange_contact', {
        card_id: employeeId, contact_name: payload.name || payload.full_name,
        contact_email: payload.email, contact_phone: payload.phone || '',
        contact_company: payload.company || '', contact_note: payload.note || '',
        contact_answers: payload.answers || {},
      }));
      void store.dispatchWebhooks();
    },
    async submitContactRequest(payload: { name: string; email: string; company?: string; subject?: string; message: string }): Promise<void> {
      assertResult(await db().rpc('zuntra_submit_contact_request', {
        p_name: payload.name,
        p_email: payload.email,
        p_company: payload.company || '',
        p_subject: payload.subject || '',
        p_message: payload.message,
      }));
    },

    // ── Legacy import (no-op: migration pathway removed) ─────────────────────
    async importLegacyData(_payload: unknown): Promise<void> {
      throw new Error('Legacy data import is not supported in the current database version. Contact support.');
    },
  };
  return store;
}
