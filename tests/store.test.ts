import test from 'node:test';
import assert from 'node:assert/strict';
import type { SupabaseClient } from '@supabase/supabase-js';
import { createDataStore, DEFAULT_CARD_POLICY } from '../src/lib/store-core';

function fixture(failingRpc?: string) {
  const org = { id: 'company-a', name: 'Company A', card_settings: { showDirectCall: false } as Record<string, unknown> };
  const storage = new Map([['zuntra_secure_session', JSON.stringify({ token: 'test-token', user: { id: 'test-user' } })]]);
  const client = { rpc: async (name: string, args: any) => {
    if (name === failingRpc) return { data: null, error: { message: 'Server rejected this change' } };
    if (name === 'zuntra_list_cards') return { data: [{id:'card',name:'Test',channels:[],meta:{}}], error:null };
    if (name === 'zuntra_get_workspaces') return { data: [structuredClone(org)], error: null };
    if (name === 'zuntra_update_workspace') org.card_settings = args.p_changes.card_settings ?? org.card_settings;
    return { data: null, error: null };
  }} as unknown as SupabaseClient;
  return { org, store: createDataStore(() => client, { getItem: key => storage.get(key) ?? null, setItem: (key, value) => { storage.set(key, value); } }), client };
}
const mutations = [
  ['zuntra_create_card', (s: ReturnType<typeof createDataStore>) => s.createEmployee({ full_name: 'Test', slug: 'test' })],
  ['zuntra_update_card', (s: ReturnType<typeof createDataStore>) => s.updateEmployee('card', { full_name: 'Changed' })],
  ['zuntra_delete_card', (s: ReturnType<typeof createDataStore>) => s.deleteEmployee('card')],
  ['zuntra_create_department', (s: ReturnType<typeof createDataStore>) => s.createDepartment('Sales')],
  ['zuntra_delete_department', (s: ReturnType<typeof createDataStore>) => s.deleteDepartment('sales')],
  ['zuntra_update_workspace', (s: ReturnType<typeof createDataStore>) => s.updateCompanySettings({ account_mode: 'individual' })],
  ['zuntra_create_event', (s: ReturnType<typeof createDataStore>) => s.createEventItem({ name: 'Event' })],
  ['zuntra_toggle_check_in', (s: ReturnType<typeof createDataStore>) => s.toggleEventCheckIn('registration')],
  ['zuntra_exchange_contact', (s: ReturnType<typeof createDataStore>) => s.exchangeContact('card', { name: 'Visitor' })],
] as const;
for (const [rpc, mutate] of mutations) test(`${rpc} rejects server errors instead of reporting success`, async () => {
  const { store } = fixture(rpc);
  await assert.rejects(mutate(store), /Server rejected/);
});
test('company mode survives a second device and policy saves preserve it', async () => {
  const { store, client, org } = fixture();
  await store.updateCompanySettings({ account_mode: 'individual' });
  assert.equal(org.card_settings.showDirectCall, false);
  const other = createDataStore(() => client, { getItem: key => key === 'zuntra_secure_session' ? JSON.stringify({token:'test-token'}) : null, setItem: () => {} });
  assert.equal((await other.getCompanySettings()).account_mode, 'individual');
  await other.saveCardPolicy(DEFAULT_CARD_POLICY);
  assert.equal((await store.getCompanySettings()).account_mode, 'individual');
});
test('failed mode save does not change mode locally', async () => {
  const { store } = fixture('zuntra_update_workspace');
  await assert.rejects(store.updateCompanySettings({ account_mode: 'individual' }));
  assert.equal((await store.getCompanySettings()).account_mode, 'company');
});

test('flat public RPC is adapted to the public renderer contract', async () => {
  const client = { rpc: async () => ({data: {id:'card',name:'Alex',title:'Designer',slug:'alex',channels:[{type:'email',value:'alex@example.test'}],meta:{},org_name:'Acme',org_logo:'',primary_color:'#123456'},error:null}) } as unknown as SupabaseClient;
  const store = createDataStore(() => client, {getItem:()=>null,setItem:()=>{}});
  const card = await store.getPublicCard('alex');
  assert.equal(card?.employee.full_name,'Alex'); assert.equal(card?.employee.email,'alex@example.test');
  assert.equal(card?.company.company_name,'Acme'); assert.equal(card?.company.primary_color,'#123456');
});
