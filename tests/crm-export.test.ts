import test from 'node:test';
import assert from 'node:assert/strict';
import { CRM_FORMATS, crmRows, leadNotes, leadsToVcf, splitName } from '../src/utils/crm-export';
import type { LeadContact } from '../src/types';

const lead = (over: Partial<LeadContact> = {}): LeadContact => ({ id: '1', employee_id: 'e', name: 'Ana Maria de Souza', email: 'ana@x.com', phone: '+351 900', company: 'Acme', note: 'Met at booth', status: 'qualified', tags: ['hot'], custom_answers: { Budget: '10-50k' }, campaign_id: 'k1', created_at: '2026-06-01', ...over });
const campaigns = [{ id: 'k1', name: 'Web Summit 2026' }];

test('names split into first and the rest', () => {
  assert.deepEqual(splitName('Ana Maria de Souza'), { first: 'Ana', last: 'Maria de Souza' });
  assert.deepEqual(splitName('Cher'), { first: 'Cher', last: '' });
  assert.deepEqual(splitName('  '), { first: '', last: '' });
});
test('the note carries what the CRM has no column for', () => {
  assert.equal(leadNotes(lead()), 'Met at booth\nBudget: 10-50k\nStage: Qualified\nTags: hot');
  assert.equal(leadNotes(lead({ note: '', custom_answers: {}, status: 'new', tags: [] })), '');
});
test('each CRM gets its own recognised headers and the campaign as the source', () => {
  const h = crmRows('hubspot', [lead()], campaigns); assert.deepEqual(h[0].slice(0, 5), ['First Name', 'Last Name', 'Email', 'Phone Number', 'Company Name']); assert.equal(h[1][5], 'Web Summit 2026');
  const s = crmRows('salesforce', [lead()], campaigns); assert.deepEqual(s[0].slice(0, 3), ['FirstName', 'LastName', 'Company']); assert.equal(s[1][5], 'Web Summit 2026');
  assert.equal(crmRows('pipedrive', [lead()])[0][0], 'Person - Name');
  assert.equal(crmRows('zoho', [lead()])[0][5], 'Lead Source');
  assert.equal(crmRows('google', [lead()])[0][2], 'E-mail 1 - Value');
  assert.equal(crmRows('outlook', [lead()])[0][2], 'E-mail Address');
  assert.equal(crmRows('hubspot', [lead({ campaign_id: null })])[1][5], 'HeyHeyy card');
});
test('Salesforce and Zoho never get an empty required field', () => {
  const s = crmRows('salesforce', [lead({ name: 'Cher', company: '' })])[1];
  assert.equal(s[1], 'Cher'); assert.equal(s[2], '[not provided]');
  const z = crmRows('zoho', [lead({ name: 'Cher', company: '' })])[1];
  assert.equal(z[1], 'Cher'); assert.equal(z[4], '[not provided]');
});
test('vCard has one card per contact with escaped text', () => {
  const vcf = leadsToVcf([lead({ note: 'a, b; c' }), lead({ id: '2', name: 'Bo', email: 'bo@x.com', phone: '', company: '', note: '', custom_answers: {}, status: 'new', tags: [] })]);
  assert.equal(vcf.match(/BEGIN:VCARD/g)?.length, 2); assert.ok(vcf.includes('N:Maria de Souza;Ana;;;')); assert.ok(vcf.includes('a\\, b\; c')); assert.ok(!vcf.includes('TEL') || vcf.split('BEGIN:VCARD')[2].indexOf('TEL') === -1);
});
test('every offered format is covered', () => {
  for (const f of CRM_FORMATS) if (f.id !== 'generic' && f.id !== 'vcard') assert.ok(crmRows(f.id, [lead()]).length === 2, f.id);
});
