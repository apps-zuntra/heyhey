import type { Campaign, CampaignField, Employee, LeadContact } from '../types';

export type CampaignStatus = 'archived' | 'paused' | 'scheduled' | 'running' | 'ended';
export const MAX_CAMPAIGN_FIELDS = 3;
export const MAX_HIDDEN_FIELDS = 5;

export function campaignStatus(campaign: Pick<Campaign, 'archived_at' | 'is_active' | 'starts_at' | 'ends_at'>, now = new Date()): CampaignStatus {
  if (campaign.archived_at) return 'archived';
  if (!campaign.is_active) return 'paused';
  if (campaign.starts_at && new Date(campaign.starts_at) > now) return 'scheduled';
  if (campaign.ends_at && new Date(campaign.ends_at) < now) return 'ended';
  return 'running';
}

export function campaignDates(campaign: Pick<Campaign, 'starts_at' | 'ends_at'>): string {
  const fmt = (iso: string) => new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
  if (campaign.starts_at && campaign.ends_at) return `${fmt(campaign.starts_at)} to ${fmt(campaign.ends_at)}`;
  if (campaign.starts_at) return `From ${fmt(campaign.starts_at)}`;
  if (campaign.ends_at) return `Until ${fmt(campaign.ends_at)}`;
  return 'No dates, always on';
}

/** ISO string to the value a datetime-local input expects (local time, minute precision), and back. */
export function toLocalInput(iso: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
export function fromLocalInput(value: string): string | null {
  if (!value) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

export function blankField(): CampaignField {
  return { id: '', label: '', type: 'text', required: false, options: [] };
}

/** Leads as a CSV table: the usual columns, plus the campaign, and one column per custom question and hidden field. */
export function leadsExportTable(leads: LeadContact[], employees: Employee[], campaigns: Pick<Campaign, 'id' | 'name'>[]): string[][] {
  const campaignName = new Map(campaigns.map((campaign) => [campaign.id, campaign.name]));
  const answerKeys: string[] = [];
  const hiddenKeys: string[] = [];
  for (const lead of leads) {
    for (const key of Object.keys(lead.custom_answers || {})) if (!answerKeys.includes(key)) answerKeys.push(key);
    for (const key of Object.keys(lead.hidden_data || {})) if (!hiddenKeys.includes(key)) hiddenKeys.push(key);
  }
  const headers = ['Date', 'Campaign', 'Status', 'Lead Name', 'Email', 'Phone', 'Company', 'Received By', 'Follow up', 'Tags', 'Note', ...answerKeys, ...hiddenKeys.map((key) => `Hidden: ${key}`)];
  const rows = leads.map((lead) => [
    new Date(lead.created_at).toLocaleDateString(),
    (lead.campaign_id && campaignName.get(lead.campaign_id)) || '',
    lead.status || 'new',
    lead.name,
    lead.email,
    lead.phone,
    lead.company || '',
    lead.employee_name || employees.find((employee) => employee.id === lead.employee_id)?.full_name || '',
    lead.next_follow_up_at || '',
    (lead.tags || []).join(', '),
    lead.note || '',
    ...answerKeys.map((key) => lead.custom_answers?.[key] || ''),
    ...hiddenKeys.map((key) => lead.hidden_data?.[key] || ''),
  ]);
  return [headers, ...rows];
}

export function conversionRate(views: number, leads: number): string {
  if (!views) return '0%';
  return `${Math.min(100, Math.round((leads / views) * 1000) / 10)}%`;
}

export function safeFileName(text: string): string {
  return (text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'campaign').slice(0, 50);
}
