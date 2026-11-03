import type { Campaign, LeadContact } from '../types';

export type CrmFormat = 'generic' | 'hubspot' | 'salesforce' | 'pipedrive' | 'zoho' | 'google' | 'outlook' | 'vcard';

export const CRM_FORMATS: { id: CrmFormat; label: string; hint: string; ext: 'csv' | 'vcf' }[] = [
  { id: 'generic', label: 'All details (CSV)', hint: 'Every field, custom answer and hidden field', ext: 'csv' },
  { id: 'hubspot', label: 'HubSpot', hint: 'Import under Contacts, Import', ext: 'csv' },
  { id: 'salesforce', label: 'Salesforce', hint: 'Data Import Wizard, Leads', ext: 'csv' },
  { id: 'pipedrive', label: 'Pipedrive', hint: 'Import data, People', ext: 'csv' },
  { id: 'zoho', label: 'Zoho CRM', hint: 'Import Leads from a file', ext: 'csv' },
  { id: 'google', label: 'Google Contacts', hint: 'Import from CSV', ext: 'csv' },
  { id: 'outlook', label: 'Outlook', hint: 'Import a CSV file', ext: 'csv' },
  { id: 'vcard', label: 'Phone or address book (vCard)', hint: 'iPhone, Android, Apple Contacts', ext: 'vcf' },
];

/** "Ana Maria de Souza" becomes first "Ana", last "Maria de Souza". A single word is a first name only. */
export function splitName(full: string): { first: string; last: string } {
  const parts = (full || '').trim().split(/\s+/).filter(Boolean);
  return { first: parts[0] || '', last: parts.slice(1).join(' ') };
}

const STATUS_LABEL: Record<string, string> = { new: 'New', contacted: 'Contacted', qualified: 'Qualified', won: 'Won', lost: 'Lost' };
const SOURCE_DEFAULT = 'HeyHeyy card';

/** One readable block that carries what the CRM has no column for: the note, the stage, the custom answers. */
export function leadNotes(lead: LeadContact): string {
  const lines: string[] = [];
  if (lead.note) lines.push(lead.note);
  for (const [question, answer] of Object.entries(lead.custom_answers || {})) lines.push(`${question}: ${answer}`);
  if (lead.status && lead.status !== 'new') lines.push(`Stage: ${STATUS_LABEL[lead.status] || lead.status}`);
  if ((lead.tags || []).length) lines.push(`Tags: ${(lead.tags || []).join(', ')}`);
  return lines.join('\n');
}

function sourceName(lead: LeadContact, campaigns: Pick<Campaign, 'id' | 'name'>[]) {
  return campaigns.find((campaign) => campaign.id === lead.campaign_id)?.name || SOURCE_DEFAULT;
}

/** Rows (header first) in the exact column names each tool recognises, so its importer maps them without help. */
export function crmRows(format: Exclude<CrmFormat, 'generic' | 'vcard'>, leads: LeadContact[], campaigns: Pick<Campaign, 'id' | 'name'>[] = []): string[][] {
  const rows = leads.map((lead) => {
    const { first, last } = splitName(lead.name);
    return { lead, first, last, notes: leadNotes(lead), source: sourceName(lead, campaigns) };
  });
  switch (format) {
    case 'hubspot':
      return [['First Name', 'Last Name', 'Email', 'Phone Number', 'Company Name', 'Original Source Drill-Down 1', 'Notes'],
        ...rows.map((r) => [r.first, r.last, r.lead.email, r.lead.phone, r.lead.company || '', r.source, r.notes])];
    case 'salesforce':
      // Salesforce refuses a lead without a last name or a company, so fill them the way its own importer docs suggest.
      return [['FirstName', 'LastName', 'Company', 'Email', 'Phone', 'LeadSource', 'Description'],
        ...rows.map((r) => [r.first, r.last || r.first || '[not provided]', r.lead.company || '[not provided]', r.lead.email, r.lead.phone, r.source, r.notes])];
    case 'pipedrive':
      return [['Person - Name', 'Person - Email', 'Person - Phone', 'Organization - Name', 'Person - Notes'],
        ...rows.map((r) => [r.lead.name, r.lead.email, r.lead.phone, r.lead.company || '', r.notes])];
    case 'zoho':
      return [['First Name', 'Last Name', 'Email', 'Phone', 'Company', 'Lead Source', 'Description'],
        ...rows.map((r) => [r.first, r.last || r.first || '[not provided]', r.lead.email, r.lead.phone, r.lead.company || '[not provided]', r.source, r.notes])];
    case 'google':
      return [['First Name', 'Last Name', 'E-mail 1 - Value', 'Phone 1 - Value', 'Organization 1 - Name', 'Notes'],
        ...rows.map((r) => [r.first, r.last, r.lead.email, r.lead.phone, r.lead.company || '', r.notes])];
    case 'outlook':
      return [['First Name', 'Last Name', 'E-mail Address', 'Mobile Phone', 'Company', 'Notes'],
        ...rows.map((r) => [r.first, r.last, r.lead.email, r.lead.phone, r.lead.company || '', r.notes])];
  }
}

const vcardEscape = (value: string) => value.replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\;');

/** One vCard 3.0 file holding every contact, for phones and address books. */
export function leadsToVcf(leads: LeadContact[]): string {
  return leads.map((lead) => {
    const { first, last } = splitName(lead.name);
    const notes = leadNotes(lead);
    return [
      'BEGIN:VCARD', 'VERSION:3.0',
      `N:${vcardEscape(last)};${vcardEscape(first)};;;`,
      `FN:${vcardEscape(lead.name || lead.email)}`,
      lead.company ? `ORG:${vcardEscape(lead.company)}` : '',
      lead.email ? `EMAIL;TYPE=INTERNET:${vcardEscape(lead.email)}` : '',
      lead.phone ? `TEL;TYPE=CELL:${vcardEscape(lead.phone)}` : '',
      notes ? `NOTE:${vcardEscape(notes)}` : '',
      'END:VCARD',
    ].filter(Boolean).join('\r\n');
  }).join('\r\n') + '\r\n';
}
