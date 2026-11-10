import React, { useCallback, useEffect, useState } from 'react';
import { Archive, BarChart3, Download, Megaphone, Pencil, Plus, RotateCcw, Trash2, X } from 'lucide-react';
import { dataStore } from '../../lib/store';
import { errorMessage } from '../../lib/errors';
import { csvDocument } from '../../utils/csv';
import { downloadText } from '../../utils/presentation';
import {
  MAX_CAMPAIGN_FIELDS, MAX_HIDDEN_FIELDS, blankField, campaignDates, campaignStatus, conversionRate,
  fromLocalInput, leadsExportTable, safeFileName, toLocalInput, type CampaignStatus,
} from '../../utils/campaign';
import type { Campaign, CampaignField, CampaignInsights, Employee, LeadContact } from '../../types';
import { useDialogFocus } from '../../hooks/useDialogFocus';
import Button from '../common/Button';
import Input from '../common/Input';

interface CampaignsViewProps {
  leads: LeadContact[];
  employees: Employee[];
  /** Owners and admins can create and edit. Everyone can see results. */
  canManage: boolean;
  onRefresh: () => Promise<void>;
}

const STATUS_STYLE: Record<CampaignStatus, string> = {
  running: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  scheduled: 'bg-blue-50 text-blue-800 border-blue-200',
  ended: 'bg-surface text-slate border-hairline',
  paused: 'bg-amber-50 text-amber-900 border-amber-200',
  archived: 'bg-surface text-slate border-hairline',
};

interface Draft {
  id?: string;
  name: string;
  description: string;
  starts: string;
  ends: string;
  is_active: boolean;
  gate: boolean;
  fields: (CampaignField & { optionsText: string })[];
  hidden: { key: string; value: string }[];
}

const emptyDraft = (): Draft => ({ name: '', description: '', starts: toLocalInput(new Date().toISOString()), ends: '', is_active: true, gate: false, fields: [], hidden: [] });
const draftFrom = (campaign: Campaign): Draft => ({
  id: campaign.id,
  name: campaign.name,
  description: campaign.description || '',
  starts: toLocalInput(campaign.starts_at),
  ends: toLocalInput(campaign.ends_at),
  is_active: campaign.is_active,
  gate: Boolean(campaign.form?.gate),
  fields: (campaign.form?.fields || []).map((field) => ({ ...field, optionsText: (field.options || []).join(', ') })),
  hidden: Object.entries(campaign.hidden_fields || {}).map(([key, value]) => ({ key, value })),
});

const CampaignEditor: React.FC<{ draft: Draft; saving: boolean; error: string; onChange: (draft: Draft) => void; onSave: () => void; onClose: () => void }> = ({ draft, saving, error, onChange, onSave, onClose }) => {
  const dialogRef = useDialogFocus(true, onClose);
  const setField = (index: number, changes: Partial<Draft['fields'][number]>) => onChange({ ...draft, fields: draft.fields.map((field, i) => (i === index ? { ...field, ...changes } : field)) });
  return (
    <div ref={dialogRef} role="dialog" aria-modal="true" aria-label={draft.id ? 'Edit campaign' : 'New campaign'} tabIndex={-1} className="fixed inset-0 z-50 bg-ink/40 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white border border-hairline rounded-2xl w-full max-w-2xl max-h-[92dvh] flex flex-col shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-hairline">
          <h2 className="text-xl text-ink font-normal">{draft.id ? 'Edit campaign' : 'New campaign'}</h2>
          <Button variant="ghost" aria-label="Close" onClick={onClose} className="w-8 h-8 rounded-lg flex items-center justify-center text-slate hover:text-ink"><X size={18} /></Button>
        </div>
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          <section className="space-y-3">
            <Input label="Name" value={draft.name} maxLength={80} placeholder="e.g. Web Summit 2026" onChange={(e) => onChange({ ...draft, name: e.target.value })} />
            <Input as="textarea" label="Notes (optional)" rows={2} maxLength={500} value={draft.description} onChange={(e) => onChange({ ...draft, description: e.target.value })} />
            <div className="grid sm:grid-cols-2 gap-3">
              <Input label="Starts" type="datetime-local" value={draft.starts} onChange={(e) => onChange({ ...draft, starts: e.target.value })} />
              <Input label="Ends (optional)" type="datetime-local" value={draft.ends} onChange={(e) => onChange({ ...draft, ends: e.target.value })} />
            </div>
            <p className="text-xs text-slate">While a campaign is running, every card in this workspace tags new contacts with it, shows its form, and adds its hidden fields. If two campaigns overlap, the one that started last is used.</p>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={draft.is_active} onChange={(e) => onChange({ ...draft, is_active: e.target.checked })} /> Active (untick to pause)</label>
          </section>

          <section className="space-y-3 pt-5 border-t border-hairline">
            <div>
              <h3 className="text-base text-ink">Lead form</h3>
              <p className="text-xs text-slate mt-0.5">Name and email are always asked. Add up to {MAX_CAMPAIGN_FIELDS} questions of your own.</p>
            </div>
            {draft.fields.map((field, index) => (
              <div key={index} className="rounded-xl border border-hairline p-3 space-y-2.5 bg-surface/50">
                <div className="grid sm:grid-cols-[1fr_9rem] gap-2.5">
                  <Input aria-label={`Question ${index + 1}`} value={field.label} maxLength={60} placeholder="Question, e.g. Budget" onChange={(e) => setField(index, { label: e.target.value })} />
                  <Input as="select" aria-label={`Answer type ${index + 1}`} value={field.type} onChange={(e) => setField(index, { type: e.target.value as CampaignField['type'] })}>
                    <option value="text">Short answer</option>
                    <option value="longtext">Long answer</option>
                    <option value="choice">Pick one</option>
                  </Input>
                </div>
                {field.type === 'choice' && <Input aria-label={`Options for question ${index + 1}`} value={field.optionsText} placeholder="Options, separated by commas (2 to 8)" onChange={(e) => setField(index, { optionsText: e.target.value, options: e.target.value.split(',').map((option) => option.trim()).filter(Boolean) })} />}
                <div className="flex items-center justify-between">
                  <label className="flex items-center gap-2 text-xs"><input type="checkbox" checked={field.required} onChange={(e) => setField(index, { required: e.target.checked })} /> Required</label>
                  <button type="button" aria-label={`Remove question ${index + 1}`} onClick={() => onChange({ ...draft, fields: draft.fields.filter((_, i) => i !== index) })} className="inline-flex items-center gap-1 text-xs text-slate hover:text-red-700"><Trash2 size={13} /> Remove</button>
                </div>
              </div>
            ))}
            {draft.fields.length < MAX_CAMPAIGN_FIELDS && (
              <Button variant="secondary" type="button" onClick={() => onChange({ ...draft, fields: [...draft.fields, { ...blankField(), optionsText: '' }] })} className="inline-flex items-center gap-1.5 text-xs"><Plus size={14} /> Add a question</Button>
            )}
            <label className="flex items-start gap-2 text-sm pt-1">
              <input type="checkbox" className="mt-1" checked={draft.gate} onChange={(e) => onChange({ ...draft, gate: e.target.checked })} />
              <span><strong className="font-medium">Lead capture mode.</strong> <span className="text-slate">Visitors must fill in the form before they can see the card. Best for a booth. It adds a step, so leave it off if you want the card seen first.</span></span>
            </label>
          </section>

          <section className="space-y-3 pt-5 border-t border-hairline">
            <div>
              <h3 className="text-base text-ink">Hidden fields</h3>
              <p className="text-xs text-slate mt-0.5">Added to every contact without asking them, such as Source or Region. Only your team sees them. Changing them later updates contacts already captured.</p>
            </div>
            {draft.hidden.map((pair, index) => (
              <div key={index} className="grid grid-cols-[1fr_1fr_auto] gap-2 items-center">
                <Input aria-label={`Hidden field name ${index + 1}`} value={pair.key} maxLength={40} placeholder="Name, e.g. Source" onChange={(e) => onChange({ ...draft, hidden: draft.hidden.map((item, i) => (i === index ? { ...item, key: e.target.value } : item)) })} />
                <Input aria-label={`Hidden field value ${index + 1}`} value={pair.value} maxLength={120} placeholder="Value, e.g. Web Summit" onChange={(e) => onChange({ ...draft, hidden: draft.hidden.map((item, i) => (i === index ? { ...item, value: e.target.value } : item)) })} />
                <button type="button" aria-label={`Remove hidden field ${index + 1}`} onClick={() => onChange({ ...draft, hidden: draft.hidden.filter((_, i) => i !== index) })} className="p-2 text-slate hover:text-red-700"><Trash2 size={15} /></button>
              </div>
            ))}
            {draft.hidden.length < MAX_HIDDEN_FIELDS && (
              <Button variant="secondary" type="button" onClick={() => onChange({ ...draft, hidden: [...draft.hidden, { key: '', value: '' }] })} className="inline-flex items-center gap-1.5 text-xs"><Plus size={14} /> Add a hidden field</Button>
            )}
          </section>
          {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
        </div>
        <div className="flex justify-end gap-2 px-6 py-4 border-t border-hairline">
          <Button variant="ghost" type="button" onClick={onClose}>Cancel</Button>
          <Button type="button" onClick={onSave} disabled={saving || !draft.name.trim()}>{saving ? 'Saving...' : draft.id ? 'Save changes' : 'Create campaign'}</Button>
        </div>
      </div>
    </div>
  );
};

const Stat: React.FC<{ label: string; value: React.ReactNode }> = ({ label, value }) => (
  <div className="rounded-xl border border-hairline bg-white p-3.5">
    <div className="text-2xl text-ink tabular-nums">{value}</div>
    <div className="text-[11px] uppercase tracking-wider text-slate mt-0.5">{label}</div>
  </div>
);

const Bars: React.FC<{ title: string; rows: { label: string; count: number }[]; empty: string }> = ({ title, rows, empty }) => {
  const max = Math.max(1, ...rows.map((row) => row.count));
  return (
    <div className="rounded-xl border border-hairline bg-white p-4">
      <h4 className="text-sm text-ink mb-3">{title}</h4>
      {rows.length === 0 ? <p className="text-xs text-slate">{empty}</p> : (
        <ul className="space-y-2">
          {rows.map((row) => (
            <li key={row.label} className="text-xs">
              <div className="flex justify-between gap-3 mb-1"><span className="truncate text-ink">{row.label}</span><span className="tabular-nums text-slate">{row.count}</span></div>
              <div className="h-1.5 rounded-full bg-surface"><div className="h-1.5 rounded-full bg-ink" style={{ width: `${(row.count / max) * 100}%` }} /></div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export const CampaignsView: React.FC<CampaignsViewProps> = ({ leads, employees, canManage, onRefresh }) => {
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [draft, setDraft] = useState<Draft | null>(null);
  const [draftError, setDraftError] = useState('');
  const [saving, setSaving] = useState(false);
  const [showArchived, setShowArchived] = useState(false);
  const [insightsFor, setInsightsFor] = useState<Campaign | null>(null);
  const [insights, setInsights] = useState<CampaignInsights | null>(null);
  const [insightsError, setInsightsError] = useState('');

  const load = useCallback(async () => {
    try { setCampaigns(await dataStore.getCampaigns()); setError(''); }
    catch (err) { setError(errorMessage(err)); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { void load(); }, [load, leads.length]);

  useEffect(() => {
    if (!insightsFor) return;
    let active = true;
    setInsights(null); setInsightsError('');
    dataStore.getCampaignInsights(insightsFor.id).then((value) => { if (active) setInsights(value); }).catch((err) => { if (active) setInsightsError(errorMessage(err)); });
    return () => { active = false; };
  }, [insightsFor]);

  const save = async () => {
    if (!draft) return;
    setSaving(true); setDraftError('');
    try {
      await dataStore.saveCampaign({
        ...(draft.id ? { id: draft.id } : {}),
        name: draft.name.trim(),
        description: draft.description.trim(),
        starts_at: fromLocalInput(draft.starts),
        ends_at: fromLocalInput(draft.ends),
        is_active: draft.is_active,
        form: { gate: draft.gate, fields: draft.fields.map((field) => ({ id: field.id, label: field.label.trim(), type: field.type, required: field.required, options: field.type === 'choice' ? field.options : [] })) },
        hidden_fields: Object.fromEntries(draft.hidden.filter((pair) => pair.key.trim() && pair.value.trim()).map((pair) => [pair.key.trim(), pair.value.trim()])),
      } as Partial<Campaign>);
      setDraft(null);
      await load();
      await onRefresh();
    } catch (err) { setDraftError(errorMessage(err)); }
    finally { setSaving(false); }
  };

  const archive = async (campaign: Campaign, archived: boolean) => {
    try { await dataStore.archiveCampaign(campaign.id, archived); await load(); }
    catch (err) { setError(errorMessage(err)); }
  };

  const exportCampaign = (campaign: Campaign) => {
    const own = leads.filter((lead) => lead.campaign_id === campaign.id && !lead.deleted_at);
    downloadText(csvDocument(leadsExportTable(own, employees, campaigns)), `${safeFileName(campaign.name)}-contacts-${new Date().toISOString().slice(0, 10)}.csv`, 'text/csv;charset=utf-8;');
  };

  const shown = campaigns.filter((campaign) => showArchived ? true : !campaign.archived_at);
  const archivedCount = campaigns.filter((campaign) => campaign.archived_at).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-hairline">
        <div>
          <span className="text-[11px] font-mono uppercase tracking-widest text-brand-blue">Events and outreach</span>
          <h1 className="font-sans text-2xl sm:text-3xl text-ink font-normal tracking-tight mt-0.5">Campaigns</h1>
          <p className="text-xs sm:text-sm text-slate mt-1 max-w-2xl">Run one campaign per event. Everyone you meet while it runs is tagged to it automatically, with the questions you chose and notes only your team sees.</p>
        </div>
        {canManage && <Button onClick={() => { setDraft(emptyDraft()); setDraftError(''); }} className="inline-flex items-center gap-1.5 self-start sm:self-auto"><Plus size={15} /> New campaign</Button>}
      </div>

      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      {loading && <p className="text-sm text-slate">Loading campaigns...</p>}

      {!loading && shown.length === 0 && !error && (
        <div className="rounded-2xl border border-dashed border-hairline p-10 text-center bg-white">
          <Megaphone size={26} className="mx-auto text-slate mb-3" />
          <h2 className="text-lg text-ink">No campaigns yet</h2>
          <p className="text-sm text-slate mt-1 max-w-md mx-auto">{canManage ? 'Create one before your next event. Contacts captured during it will be grouped together, ready to export.' : 'An owner or admin can create campaigns.'}</p>
        </div>
      )}

      <ul className="space-y-3">
        {shown.map((campaign) => {
          const status = campaignStatus(campaign);
          const own = leads.filter((lead) => lead.campaign_id === campaign.id && !lead.deleted_at).length;
          return (
            <li key={campaign.id} className="rounded-2xl border border-hairline bg-white p-4 sm:p-5">
              <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-lg text-ink truncate">{campaign.name}</h2>
                    <span className={`text-[11px] px-2 py-0.5 rounded-full border capitalize ${STATUS_STYLE[status]}`}>{status}</span>
                    {campaign.form?.gate && <span className="text-[11px] px-2 py-0.5 rounded-full border border-hairline text-slate">Form first</span>}
                  </div>
                  <p className="text-xs text-slate mt-1">{campaignDates(campaign)}</p>
                  {campaign.description && <p className="text-sm text-slate mt-2">{campaign.description}</p>}
                  <p className="text-xs text-slate mt-2">{campaign.form?.fields?.length || 0} custom question{(campaign.form?.fields?.length || 0) === 1 ? '' : 's'} · {Object.keys(campaign.hidden_fields || {}).length} hidden field{Object.keys(campaign.hidden_fields || {}).length === 1 ? '' : 's'}</p>
                </div>
                <div className="text-left sm:text-right shrink-0">
                  <div className="text-2xl text-ink tabular-nums">{Math.max(campaign.lead_count, own)}</div>
                  <div className="text-[11px] uppercase tracking-wider text-slate">contacts</div>
                </div>
              </div>
              <div className="flex flex-wrap gap-2 mt-4 pt-4 border-t border-hairline">
                <Button variant="secondary" onClick={() => setInsightsFor(insightsFor?.id === campaign.id ? null : campaign)} className="inline-flex items-center gap-1.5 text-xs"><BarChart3 size={14} /> {insightsFor?.id === campaign.id ? 'Hide insights' : 'Insights'}</Button>
                <Button variant="secondary" onClick={() => exportCampaign(campaign)} disabled={own === 0} className="inline-flex items-center gap-1.5 text-xs"><Download size={14} /> Export CSV</Button>
                {canManage && !campaign.archived_at && <Button variant="secondary" onClick={() => { setDraft(draftFrom(campaign)); setDraftError(''); }} className="inline-flex items-center gap-1.5 text-xs"><Pencil size={14} /> Edit</Button>}
                {canManage && (campaign.archived_at
                  ? <Button variant="secondary" onClick={() => archive(campaign, false)} className="inline-flex items-center gap-1.5 text-xs"><RotateCcw size={14} /> Restore</Button>
                  : <Button variant="ghost" onClick={() => archive(campaign, true)} className="inline-flex items-center gap-1.5 text-xs"><Archive size={14} /> Archive</Button>)}
              </div>

              {insightsFor?.id === campaign.id && (
                <div className="mt-4 space-y-3" aria-live="polite">
                  {insightsError && <p role="alert" className="text-sm text-red-700">{insightsError}</p>}
                  {!insights && !insightsError && <p className="text-sm text-slate">Loading insights...</p>}
                  {insights && (
                    <>
                      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                        <Stat label="Contacts captured" value={insights.leads} />
                        <Stat label="Card views" value={insights.card_views} />
                        <Stat label="QR scans" value={insights.qr_scans} />
                        <Stat label="Views to contacts" value={conversionRate(insights.card_views, insights.leads)} />
                      </div>
                      <div className="grid md:grid-cols-2 gap-3">
                        <Bars title="Who captured them" rows={insights.by_card.map((row) => ({ label: row.name || 'Card', count: row.count }))} empty="No contacts yet." />
                        <Bars title="By day" rows={insights.by_day.map((row) => ({ label: new Date(row.day).toLocaleDateString(undefined, { day: 'numeric', month: 'short', timeZone: 'UTC' }), count: row.count }))} empty="No contacts yet." />
                        <Bars title="Where they are in your pipeline" rows={Object.entries(insights.by_status).map(([label, count]) => ({ label: label.charAt(0).toUpperCase() + label.slice(1), count }))} empty="No contacts yet." />
                        <Bars title="Most used tags" rows={insights.top_tags.map((row) => ({ label: row.tag, count: row.count }))} empty="No tags used on these contacts yet." />
                      </div>
                      <p className="text-xs text-slate">Card views and QR scans count every card in the workspace between the campaign's start and end, not only this campaign's contacts.</p>
                    </>
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ul>

      {archivedCount > 0 && <button type="button" onClick={() => setShowArchived(!showArchived)} className="text-xs text-slate underline">{showArchived ? 'Hide' : 'Show'} {archivedCount} archived campaign{archivedCount === 1 ? '' : 's'}</button>}

      {draft && <CampaignEditor draft={draft} saving={saving} error={draftError} onChange={setDraft} onSave={save} onClose={() => setDraft(null)} />}
    </div>
  );
};

export default CampaignsView;
