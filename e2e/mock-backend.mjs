// A small in-memory stand-in for the Supabase RPCs the app calls. It lets the flow tests run the real screens with no
// network and no real database. It is NOT a copy of the SQL: it checks that screens connect, not that the database is right.
export function createMockBackend() {
  const state = { users: [], sessions: new Map(), orgs: [], cards: [], leads: [], calls: [] };
  let seq = 1;
  const id = (p) => `${p}-${seq++}`;
  const now = () => new Date().toISOString();
  const session = (token) => state.sessions.get(token);
  const authOf = (u, token) => ({ token, id: u.id, email: u.email, full_name: u.full_name, avatar_url: u.avatar_url, created_at: u.created_at, expires_at: new Date(Date.now() + 864e5).toISOString() });
  const orgFor = (userId) => state.orgs.filter((o) => o.zuntra_owner_id === userId).map((o) => ({ ...o, role: 'owner' }));
  const lead = (l) => ({ ...l, employee_id: l.card_id });
  const rpcs = {
    zuntra_register: (a) => {
      if (state.users.some((u) => u.email === a.p_email)) return { error: 'An account with this email already exists.' };
      const u = { id: id('user'), email: a.p_email, password: a.p_password, full_name: a.p_full_name, avatar_url: a.p_avatar_url, created_at: now() };
      state.users.push(u); const token = id('tok'); state.sessions.set(token, u.id);
      return { ...authOf(u, token), recovery_code: 'RECOVERY-CODE-1234' };
    },
    zuntra_login: (a) => {
      const u = state.users.find((x) => x.email === a.p_email && x.password === a.p_password);
      if (!u) return { error: 'Incorrect email or password.' };
      const token = id('tok'); state.sessions.set(token, u.id); return authOf(u, token);
    },
    zuntra_validate_session: (a) => { const uid = session(a.p_token); const u = state.users.find((x) => x.id === uid); return u ? authOf(u, a.p_token) : null; },
    zuntra_signout: (a) => { state.sessions.delete(a.p_token); return null; },
    zuntra_get_workspaces: (a) => orgFor(session(a.p_token)),
    zuntra_create_workspace: (a) => {
      const org = { id: id('org'), name: a.p_name, slug: a.p_slug, purpose: a.p_purpose, primary_color: a.p_primary_color, secondary_color: a.p_secondary_color, default_theme: a.p_default_theme, card_settings: {}, zuntra_owner_id: session(a.p_token), logo_url: '', website: '', created_at: now() };
      state.orgs.push(org); return org;
    },
    zuntra_update_workspace: (a) => { const o = state.orgs.find((x) => x.id === a.p_workspace_id); Object.assign(o, a.p_changes); return o; },
    zuntra_list_cards: (a) => state.cards.filter((c) => c.org_id === a.p_org_id),
    zuntra_create_card: (a) => {
      const d = a.p_data; if (state.cards.some((c) => c.slug === d.slug)) return { error: 'That card link is taken.' };
      const card = { ...d, id: id('card'), org_id: a.p_org_id, is_active: d.is_active ?? true, created_at: now(), updated_at: now() };
      state.cards.push(card); return card;
    },
    zuntra_public_card: (a) => {
      const c = state.cards.find((x) => x.slug === a.card_slug && x.is_active !== false); if (!c) return null;
      const o = state.orgs.find((x) => x.id === c.org_id) || {};
      return { ...c, org_name: o.name, org_logo: '', org_website: '', primary_color: o.primary_color, secondary_color: o.secondary_color };
    },
    zuntra_get_card_lead_form: () => null,
    zuntra_log_card_event: () => null,
    zuntra_exchange_contact: (a) => {
      state.leads.push({ id: id('lead'), card_id: a.card_id, contact_name: a.contact_name, contact_email: a.contact_email, contact_phone: a.contact_phone, contact_company: a.contact_company, contact_note: a.contact_note, custom_answers: a.contact_answers, status: 'new', tags: [], created_at: now(), deleted_at: null });
      return { ok: true };
    },
    zuntra_list_leads: (a) => state.leads.filter((l) => state.cards.some((c) => c.id === l.card_id && c.org_id === a.p_org_id)).map(lead),
    zuntra_update_lead: (a) => { Object.assign(state.leads.find((l) => l.id === a.p_lead_id), { status: a.p_changes.status ?? undefined }); return null; },
    zuntra_archive_lead: (a) => { state.leads.find((l) => l.id === a.p_lead_id).deleted_at = now(); return null; },
    zuntra_restore_lead: (a) => { state.leads.find((l) => l.id === a.p_lead_id).deleted_at = null; return null; },
    zuntra_merge_leads: (a) => {
      const k = state.leads.find((l) => l.id === a.p_keep_id); const r = state.leads.find((l) => l.id === a.p_remove_id);
      k.contact_phone ||= r.contact_phone; k.contact_company ||= r.contact_company; k.contact_note = [k.contact_note, r.contact_note].filter(Boolean).join('\n\n');
      r.deleted_at = now(); return null;
    },
    zuntra_load_sample_contacts: (a) => {
      const card = state.cards.find((c) => c.org_id === a.p_org_id); if (!card) return { error: 'Create a card first, then add sample contacts to it.' };
      if (state.leads.some((l) => l.hidden_data?.sample && !l.deleted_at)) return 0;
      ['Maya Thompson', 'Daniel Okafor', 'Sofia Reyes', 'Liam Chen', 'Aisha Rahman', 'Tom Becker'].forEach((n, i) => state.leads.push({
        id: id('lead'), card_id: card.id, contact_name: n, contact_email: `${n.split(' ')[0].toLowerCase()}@sample.example`, contact_phone: '', contact_company: '', contact_note: '',
        status: 'new', tags: ['Sample'], hidden_data: { sample: true }, created_at: now(), deleted_at: null, custom_answers: {},
      }));
      return 6;
    },
    zuntra_clear_sample_contacts: (a) => { const n = state.leads.filter((l) => l.hidden_data?.sample).length; state.leads = state.leads.filter((l) => !l.hidden_data?.sample); return n; },
  };
  const arrayish = /_list_|_get_workspaces|_campaign_insights/;
  async function handle(route) {
    const req = route.request(); const url = new URL(req.url());
    const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': 'GET,POST,OPTIONS' };
    if (req.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
    const name = url.pathname.split('/').pop();
    if (url.pathname.includes('/functions/v1/')) return route.fulfill({ status: 200, headers: cors, contentType: 'application/json', body: '{}' });
    const body = req.postDataJSON?.() || {};
    state.calls.push(name);
    const fn = rpcs[name];
    let data; try { data = fn ? fn(body) : (arrayish.test(name) ? [] : null); } catch (e) { return route.fulfill({ status: 400, headers: cors, contentType: 'application/json', body: JSON.stringify({ message: String(e.message) }) }); }
    if (data && typeof data === 'object' && !Array.isArray(data) && data.error && /^(An account|That card)/.test(data.error) && name === 'zuntra_create_card') return route.fulfill({ status: 400, headers: cors, contentType: 'application/json', body: JSON.stringify({ message: data.error }) });
    return route.fulfill({ status: 200, headers: cors, contentType: 'application/json', body: JSON.stringify(data) });
  }
  return { state, handle, install: (context) => context.route(/\/(rest|functions)\/v1\//, handle) };
}
