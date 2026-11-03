import test from 'node:test';
import assert from 'node:assert/strict';
import { campaignStatus, conversionRate, fromLocalInput, leadsExportTable, safeFileName, toLocalInput } from '../src/utils/campaign';
import type { LeadContact } from '../src/types';

const base = { archived_at: null, is_active: true, starts_at: null, ends_at: null };
const now = new Date('2026-06-15T12:00:00Z');

test('campaign status follows archive, pause and dates', () => {
  assert.equal(campaignStatus(base, now), 'running');
  assert.equal(campaignStatus({ ...base, archived_at: '2026-01-01' }, now), 'archived');
  assert.equal(campaignStatus({ ...base, is_active: false }, now), 'paused');
  assert.equal(campaignStatus({ ...base, starts_at: '2026-07-01T00:00:00Z' }, now), 'scheduled');
  assert.equal(campaignStatus({ ...base, ends_at: '2026-06-01T00:00:00Z' }, now), 'ended');
  assert.equal(campaignStatus({ ...base, starts_at: '2026-06-01T00:00:00Z', ends_at: '2026-06-30T00:00:00Z' }, now), 'running');
});
test('date inputs round trip and reject garbage', () => {
  const iso = '2026-06-15T09:30:00.000Z';
  assert.equal(fromLocalInput(toLocalInput(iso)), iso);
  assert.equal(fromLocalInput(''), null); assert.equal(fromLocalInput('nope'), null); assert.equal(toLocalInput(null), '');
});
test('export table adds campaign, custom answers and hidden columns for every lead', () => {
  const lead = (over: Partial<LeadContact>): LeadContact => ({ id: '1', employee_id: 'e1', name: 'Cal', email: 'cal@x.com', phone: '', created_at: '2026-06-01T00:00:00Z', ...over });
  const table = leadsExportTable([
    lead({ id: '1', campaign_id: 'k1', custom_answers: { Budget: '10-50k' }, hidden_data: { Source: 'Expo' } }),
    lead({ id: '2', name: 'Dee', campaign_id: null, custom_answers: { Interest: 'NFC' } }),
  ], [], [{ id: 'k1', name: 'Expo 2026' }]);
  assert.deepEqual(table[0].slice(-3), ['Budget', 'Interest', 'Hidden: Source']);
  assert.equal(table[1][1], 'Expo 2026'); assert.equal(table[1][11], '10-50k'); assert.equal(table[1][12], '');
  assert.equal(table[2][1], ''); assert.equal(table[2][12], 'NFC'); assert.equal(table[2][13], '');
});
test('conversion and file names are safe', () => {
  assert.equal(conversionRate(0, 5), '0%'); assert.equal(conversionRate(200, 25), '12.5%'); assert.equal(conversionRate(10, 50), '100%');
  assert.equal(safeFileName('Expo / "2026"!'), 'expo-2026'); assert.equal(safeFileName('***'), 'campaign');
});
