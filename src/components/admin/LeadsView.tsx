import { csvDocument } from '../../utils/csv';
import { downloadText } from '../../utils/presentation';
import React, { useState } from 'react';
import {
  UserPlus,
  Search,
  Mail,
  Phone,
  Building2,
  Download,
  Copy,
  Check,
  CreditCard,
  ArchiveRestore,
  Trash2,
} from 'lucide-react';
import { LeadContact, Employee, Campaign } from '../../types';
import { leadsExportTable } from '../../utils/campaign';
import { findDuplicateContacts } from '../../utils/duplicates';
import { DEFAULT_FILTERS, SAVED_FILTERS_KEY, parseSavedFilters, upsertSavedFilter, type ContactFilters, type SavedFilter } from '../../utils/saved-filters';
import { crmRows, leadsToVcf, type CrmFormat } from '../../utils/crm-export';
import { ExportMenu } from './ExportMenu';
import Button from '../common/Button';
import Input from '../common/Input';

interface LeadsViewProps {
  leads: LeadContact[];
  employees: Employee[];
  onOpenContact?: (lead: LeadContact) => void;
  onUpdateContact?: (lead: LeadContact, changes: Partial<LeadContact>) => Promise<void>;
  onArchiveContact?: (lead: LeadContact) => void;
  onRestoreContact?: (lead: LeadContact) => Promise<void>;
  /** Combines two contacts that are the same person into the first one. */
  onMergeContacts?: (keep: LeadContact, remove: LeadContact) => void;
  /** Adds or removes the clearly marked example contacts. */
  onSampleContacts?: (action: 'load' | 'clear') => Promise<void>;
  /** Sample contacts attach to a card, so they are offered only once one exists. */
  hasCards?: boolean;
  campaigns?: Campaign[];
  /** Adds contacts to a campaign after the fact (or removes them, with null). */
  onAssignCampaign?: (leadIds: string[], campaignId: string | null) => Promise<void>;
}

const leadStatuses = ['new', 'contacted', 'qualified', 'won', 'lost'] as const;

export const LeadsView: React.FC<LeadsViewProps> = ({ leads, employees, onOpenContact, onUpdateContact, onArchiveContact, onRestoreContact, onMergeContacts, onSampleContacts, hasCards = true, campaigns = [], onAssignCampaign }) => {
  const [sampleBusy, setSampleBusy] = useState(false);
  const runSample = async (action: 'load' | 'clear') => {
    if (!onSampleContacts) return;
    setSampleBusy(true);
    try { await onSampleContacts(action); } finally { setSampleBusy(false); }
  };
  const [search, setSearch] = useState('');
  const [selectedEmp, setSelectedEmp] = useState('all');
  const [dateFilter, setDateFilter] = useState<'all' | '7d' | '30d' | '90d'>('all');
  const [sortBy, setSortBy] = useState<'newest' | 'oldest' | 'name' | 'company'>('newest');
  const [statusFilter, setStatusFilter] = useState<'all' | NonNullable<LeadContact['status']>>('all');
  const [showTrash, setShowTrash] = useState(false);
  const [campaignFilter, setCampaignFilter] = useState<'all' | 'none' | string>('all');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkError, setBulkError] = useState('');
  const [copyError, setCopyError] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [copiedField, setCopiedField] = useState<string | null>(null);

  const [savedFilters, setSavedFilters] = useState<SavedFilter[]>(() => { try { return parseSavedFilters(localStorage.getItem(SAVED_FILTERS_KEY)); } catch { return []; } });
  const persistFilters = (next: SavedFilter[]) => { setSavedFilters(next); try { localStorage.setItem(SAVED_FILTERS_KEY, JSON.stringify(next)); } catch { /* private window: the filter still works for this visit */ } };
  const currentFilters: ContactFilters = { search, employee: selectedEmp, date: dateFilter, sort: sortBy, status: statusFilter, campaign: campaignFilter };
  const applyFilters = (f: ContactFilters) => { setSearch(f.search); setSelectedEmp(f.employee); setDateFilter(f.date); setSortBy(f.sort); setStatusFilter(f.status as typeof statusFilter); setCampaignFilter(f.campaign); setSelectedIds([]); };
  const isFiltered = JSON.stringify(currentFilters) !== JSON.stringify(DEFAULT_FILTERS);
  const saveCurrentFilter = () => {
    const name = window.prompt('Name this view (for example, "Hot leads this month")');
    if (name?.trim()) persistFilters(upsertSavedFilter(savedFilters, name, currentFilters));
  };

  const now = Date.now();
  const duplicates = React.useMemo(() => findDuplicateContacts(leads), [leads]);
  const filteredLeads = leads
    .filter((lead) => {
      const matchesTrash = showTrash ? Boolean(lead.deleted_at) : !lead.deleted_at;
      const matchesStatus = statusFilter === 'all' || (lead.status || 'new') === statusFilter;
      const matchesEmp = selectedEmp === 'all' || lead.employee_id === selectedEmp;
      const matchesCampaign = campaignFilter === 'all' || (campaignFilter === 'none' ? !lead.campaign_id : lead.campaign_id === campaignFilter);
      const matchesSearch =
        (lead.name ?? '').toLowerCase().includes(search.toLowerCase()) ||
        (lead.email ?? '').toLowerCase().includes(search.toLowerCase()) ||
        (lead.company ?? '').toLowerCase().includes(search.toLowerCase()) ||
        (lead.note ?? '').toLowerCase().includes(search.toLowerCase());

      let matchesDate = true;
      if (dateFilter !== 'all') {
        const leadTime = new Date(lead.created_at).getTime();
        const days = dateFilter === '7d' ? 7 : dateFilter === '30d' ? 30 : 90;
        matchesDate = Number.isFinite(leadTime) && now - leadTime <= days * 24 * 60 * 60 * 1000;
      }

      return matchesTrash && matchesStatus && matchesEmp && matchesCampaign && matchesSearch && matchesDate;
    })
    .sort((a, b) => {
      if (sortBy === 'newest') return (b.created_at ?? '').localeCompare(a.created_at ?? '');
      if (sortBy === 'oldest') return (a.created_at ?? '').localeCompare(b.created_at ?? '');
      if (sortBy === 'name') return (a.name ?? '').localeCompare(b.name ?? '');
      if (sortBy === 'company') return (a.company ?? '').localeCompare(b.company ?? '');
      return 0;
    });

  const hasActiveFilters = search.trim() !== '' || selectedEmp !== 'all' || dateFilter !== 'all' || statusFilter !== 'all' || campaignFilter !== 'all' || showTrash;

  const handleCopy = async (lead: LeadContact) => {
    const text = `${lead.name} (${lead.company || 'N/A'})\nEmail: ${lead.email}\nPhone: ${lead.phone || 'N/A'}\nNote: ${lead.note || 'N/A'}`;
    try {
      setCopyError('');
      await navigator.clipboard.writeText(text);
      setCopiedId(lead.id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      setCopyError('Could not copy this contact. Please try again.');
    }
  };

  const handleCopyField = async (lead: LeadContact, field: 'email' | 'phone', value: string) => {
    try {
      setCopyError('');
      await navigator.clipboard.writeText(value);
      setCopiedField(`${lead.id}:${field}`);
      setTimeout(() => setCopiedField(null), 1600);
    } catch {
      setCopyError(`Could not copy this ${field}. Please try again.`);
    }
  };

  const selectedLeads = filteredLeads.filter((lead) => selectedIds.includes(lead.id));
  const allShownSelected = filteredLeads.length > 0 && selectedLeads.length === filteredLeads.length;
  const toggleSelected = (id: string) => setSelectedIds((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id]);

  const exportLeads = (list: LeadContact[], label: string, format: CrmFormat = 'generic') => {
    const day = new Date().toISOString().slice(0, 10);
    if (format === 'vcard') {
      downloadText(leadsToVcf(list), `heyheyy-${label}-${day}.vcf`, 'text/vcard;charset=utf-8;');
      return;
    }
    const rows = format === 'generic' ? leadsExportTable(list, employees, campaigns) : crmRows(format, list, campaigns);
    const tag = format === 'generic' ? '' : `-${format}`;
    downloadText(csvDocument(rows), `heyheyy-${label}${tag}-${day}.csv`, 'text/csv;charset=utf-8;');
  };
  const handleExportCsv = (format: CrmFormat) => exportLeads(filteredLeads, 'contacts', format);
  const assignSelected = async (value: string) => {
    if (!onAssignCampaign || !value) return;
    setBulkError('');
    try { await onAssignCampaign(selectedLeads.map((lead) => lead.id), value === 'none' ? null : value); setSelectedIds([]); }
    catch (error) { setBulkError(error instanceof Error ? error.message : 'Could not update those contacts.'); }
  };

  return (
    <div className="space-y-6">
      {copyError && <p role="alert" className="text-sm text-red-700">{copyError}</p>}
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-hairline">
        <div>
          <span className="text-[11px] font-mono uppercase tracking-widest text-brand-blue">
            Your network
          </span>
          <h1 className="font-sans text-2xl sm:text-3xl text-ink font-normal tracking-tight mt-0.5">
            {showTrash ? 'Contact trash' : 'Contacts'}
          </h1>
          <p className="text-xs sm:text-sm text-slate mt-1">
            Details shared through your cards. Every introduction, in one place.
          </p>
        </div>

        <div className="self-start sm:self-auto"><ExportMenu label={`Export (${filteredLeads.length})`} disabled={filteredLeads.length === 0} onExport={handleExportCsv} /></div>
      </div>
      {onSampleContacts && leads.some(l => l.tags?.includes('Sample')) && (
        <div role="status" className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 rounded-xl border border-hairline bg-surface-soft px-4 py-3 text-sm text-slate">
          <span>Some of these are <strong className="text-ink">sample contacts</strong>, here so you can see how Contacts works. They are marked "Sample".</span>
          <button type="button" disabled={sampleBusy} onClick={() => void runSample('clear')} className="self-start sm:self-auto text-xs font-semibold text-ink underline underline-offset-2 disabled:opacity-50">
            {sampleBusy ? 'Clearing…' : 'Clear sample contacts'}
          </button>
        </div>
      )}

      {/* Filter / Search Bar */}
      <div className="flex flex-col lg:flex-row flex-wrap gap-3 bg-[#FFFFFF] p-3.5 rounded-xl border border-hairline shadow-2xs">
        <div className="relative flex-1 min-w-[200px]">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-steel" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Search contacts"
            placeholder="Search by name, email, company, notes..."
            className="w-full pl-9 pr-4 py-2 text-xs sm:text-sm bg-surface border border-hairline rounded-lg focus:outline-hidden focus:border-brand-blue text-ink"
          />
        </div>

        <div className="flex flex-wrap gap-2 items-center">
          <Input
            as="select"
            aria-label="Filter by source card"
            value={selectedEmp}
            onChange={(e) => setSelectedEmp(e.target.value)}
            className="py-2 px-3 text-xs bg-surface border border-hairline rounded-lg text-ink"
          >
            <option value="all">All Source Cards ({leads.length})</option>
            {employees.map((emp) => (
              <option key={emp.id} value={emp.id}>
                {emp.full_name}
              </option>
            ))}
          </Input>

          <Input
            as="select"
            aria-label="Filter by date range"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value as 'all' | '7d' | '30d' | '90d')}
            className="py-2 px-3 text-xs bg-surface border border-hairline rounded-lg text-ink"
          >
            <option value="all">All Time</option>
            <option value="7d">Last 7 Days</option>
            <option value="30d">Last 30 Days</option>
            <option value="90d">Last 90 Days</option>
          </Input>

          <Input
            as="select"
            aria-label="Sort contacts"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'newest' | 'oldest' | 'name' | 'company')}
            className="py-2 px-3 text-xs bg-surface border border-hairline rounded-lg text-ink"
          >
            <option value="newest">Newest First</option>
            <option value="oldest">Oldest First</option>
            <option value="name">Name (A–Z)</option>
            <option value="company">Company (A–Z)</option>
          </Input>

          <Input as="select" aria-label="Filter by pipeline status" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as 'all' | NonNullable<LeadContact['status']>)} className="py-2 px-3 text-xs bg-surface border border-hairline rounded-lg text-ink">
            <option value="all">All stages</option>
            {leadStatuses.map(status => <option key={status} value={status}>{status.charAt(0).toUpperCase() + status.slice(1)}</option>)}
          </Input>

          {campaigns.length > 0 && (
            <Input as="select" aria-label="Filter by campaign" value={campaignFilter} onChange={(e) => setCampaignFilter(e.target.value)} className="py-2 px-3 text-xs bg-surface border-hairline rounded-lg">
              <option value="all">All campaigns</option>
              <option value="none">No campaign</option>
              {campaigns.map(campaign => <option key={campaign.id} value={campaign.id}>{campaign.name}</option>)}
            </Input>
          )}

          <Button variant="ghost" onClick={() => setShowTrash(value => !value)} className="text-xs">
            <ArchiveRestore size={14}/>{showTrash ? 'Back to contacts' : `Trash (${leads.filter(lead => lead.deleted_at).length})`}
          </Button>

          {hasActiveFilters && (
            <Button
              variant="ghost"
              onClick={() => {
                setSearch('');
                setSelectedEmp('all');
                setDateFilter('all');
                setStatusFilter('all');
                setCampaignFilter('all');
                setShowTrash(false);
              }}
              className="text-xs text-brand-blue hover:underline py-2 px-2"
            >
              Reset
            </Button>
          )}
        </div>
      </div>

      {/* Saved views */}
      {!showTrash && (savedFilters.length > 0 || isFiltered) && (
        <div className="flex flex-wrap items-center gap-2 text-xs" aria-label="Saved views">
          {savedFilters.map((item) => (
            <span key={item.name} className="inline-flex items-center rounded-full border border-hairline bg-white">
              <button type="button" onClick={() => applyFilters(item.filters)} className="pl-3 pr-2 py-1 text-ink hover:underline">{item.name}</button>
              <button type="button" onClick={() => persistFilters(savedFilters.filter((other) => other.name !== item.name))} aria-label={`Delete saved view ${item.name}`} className="pr-2.5 pl-1 py-1 text-steel hover:text-ink">×</button>
            </span>
          ))}
          {isFiltered && <button type="button" onClick={saveCurrentFilter} className="rounded-full border border-dashed border-hairline px-3 py-1 text-slate hover:text-ink">Save this view</button>}
          {isFiltered && <button type="button" onClick={() => applyFilters(DEFAULT_FILTERS)} className="px-2 py-1 text-slate underline">Clear filters</button>}
        </div>
      )}

      {!showTrash && filteredLeads.length > 0 && (
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-hairline bg-white px-3.5 py-2.5 text-xs" role="group" aria-label="Bulk actions">
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={allShownSelected} onChange={() => setSelectedIds(allShownSelected ? [] : filteredLeads.map((lead) => lead.id))} aria-label="Select all shown contacts" />
            <span>{selectedLeads.length > 0 ? `${selectedLeads.length} selected` : 'Select all'}</span>
          </label>
          {selectedLeads.length > 0 && (
            <>
              <ExportMenu label="Export selected" align="left" onExport={(format) => exportLeads(selectedLeads, 'selected-contacts', format)} />
              {onAssignCampaign && campaigns.length > 0 && (
                <Input as="select" aria-label="Add selected to campaign" value="" onChange={(e) => void assignSelected(e.target.value)} className="py-1.5 px-2.5 text-xs bg-surface border-hairline rounded-lg">
                  <option value="">Add to campaign...</option>
                  {campaigns.filter(campaign => !campaign.archived_at).map(campaign => <option key={campaign.id} value={campaign.id}>{campaign.name}</option>)}
                  <option value="none">Remove from campaign</option>
                </Input>
              )}
              <button type="button" onClick={() => setSelectedIds([])} className="text-slate underline">Clear</button>
            </>
          )}
          {bulkError && <span role="alert" className="text-red-700">{bulkError}</span>}
        </div>
      )}

      {/* CRM contact cards */}
      <div>
        {filteredLeads.length === 0 ? (
          <div className="p-12 text-center text-steel space-y-2 card">
            <UserPlus size={28} className="mx-auto text-steel stroke-1" />
            <div className="text-sm font-medium text-ink">
              {hasActiveFilters ? 'No matching contacts found' : 'No captured contacts yet'}
            </div>
            <p className="text-xs text-slate max-w-sm mx-auto">
              {hasActiveFilters
                ? 'Try adjusting your search terms, date range, or card filter.'
                : 'When clients or conference attendees tap "Exchange details" on any card, their contact details will appear here.'}
            </p>
            {hasActiveFilters ? (
              <Button
                variant="secondary"
                onClick={() => {
                  setSearch('');
                  setSelectedEmp('all');
                  setDateFilter('all');
                  setStatusFilter('all');
                  setShowTrash(false);
                }}
                className="mt-3 text-xs"
              >
                Clear all filters
              </Button>
            ) : (
              <a
                href="/employees"
                className="inline-flex items-center gap-1.5 px-4 py-2 mt-2 rounded-full bg-ink text-white hover:bg-charcoal text-xs font-semibold transition-colors"
              >
                <CreditCard size={14} />
                <span>View &amp; Share Your Cards</span>
              </a>
            )}
            {!hasActiveFilters && !showTrash && onSampleContacts && hasCards && (
              <div className="pt-1">
                <button type="button" disabled={sampleBusy} onClick={() => void runSample('load')} className="text-xs font-semibold text-ink underline underline-offset-2 disabled:opacity-50">
                  {sampleBusy ? 'Adding…' : 'Or add a few sample contacts to look around'}
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-3">
            {filteredLeads.map((lead) => (
              <article key={lead.id} className="relative p-5 bg-white border border-hairline rounded-2xl shadow-2xs hover:shadow-sm transition-shadow flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                {!showTrash && <input type="checkbox" className="absolute top-4 right-4 sm:static sm:mt-1.5 shrink-0 self-start" checked={selectedIds.includes(lead.id)} onChange={() => toggleSelected(lead.id)} aria-label={`Select ${lead.name}`} />}
                <div className="space-y-3 flex-1 min-w-0 pr-8 sm:pr-0">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="font-sans text-base text-ink font-medium">
                      <button className="text-left hover:underline" onClick={() => onOpenContact?.(lead)} disabled={!onOpenContact}>{lead.name}</button>
                    </span>
                    {lead.company && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-sans text-slate bg-surface-yellow border border-hairline px-2 py-0.5 rounded-full">
                        <Building2 size={11} />
                        <span>{lead.company}</span>
                      </span>
                    )}
                    <span className="rounded-full border border-hairline bg-surface px-2 py-0.5 text-[11px] capitalize text-slate">{lead.status || 'new'}</span>
                    {!showTrash && duplicates.has(lead.id) && <span className="rounded-full border border-amber-300 bg-amber-50 px-2 py-0.5 text-[11px] text-amber-800" title="Same email or phone as another contact">Possible duplicate</span>}
                    {!showTrash && onMergeContacts && (() => {
                      const other = leads.find((candidate) => candidate.id === duplicates.get(lead.id)?.[0]);
                      return other ? <button type="button" onClick={() => onMergeContacts(lead, other)} className="text-[11px] text-ink underline underline-offset-2">Merge with {other.name || 'the other copy'}</button> : null;
                    })()}
                    {lead.campaign_id && campaigns.find(campaign => campaign.id === lead.campaign_id) && <span className="rounded-full border border-hairline bg-white px-2 py-0.5 text-[11px] text-slate">{campaigns.find(campaign => campaign.id === lead.campaign_id)!.name}</span>}
                  </div>
                  {lead.custom_answers && Object.keys(lead.custom_answers).length > 0 && (
                    <dl className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate">
                      {Object.entries(lead.custom_answers).map(([question, answer]) => <div key={question} className="inline-flex gap-1"><dt className="text-steel">{question}:</dt><dd className="text-ink">{answer}</dd></div>)}
                    </dl>
                  )}

                  {/* Contact details with one-click copy */}
                  <div className="flex flex-col items-start gap-2 text-xs text-slate">
                    {lead.email && <div className="inline-flex min-w-0 items-center gap-2">
                      <Mail size={13} className="shrink-0 text-steel" />
                      <span className="break-all">{lead.email}</span>
                      <Button type="button" variant="ghost" onClick={() => handleCopyField(lead, 'email', lead.email)} aria-label={`Copy email for ${lead.name}`} title="Copy email" className="shrink-0 p-1 rounded-md text-steel hover:text-ink hover:bg-surface">
                        {copiedField === `${lead.id}:email` ? <Check size={13} className="text-emerald-700" /> : <Copy size={13} />}
                      </Button>
                    </div>}
                    {lead.phone && <div className="inline-flex min-w-0 items-center gap-2">
                      <Phone size={13} className="shrink-0 text-steel" />
                      <span>{lead.phone}</span>
                      <Button type="button" variant="ghost" onClick={() => handleCopyField(lead, 'phone', lead.phone)} aria-label={`Copy phone for ${lead.name}`} title="Copy phone" className="shrink-0 p-1 rounded-md text-steel hover:text-ink hover:bg-surface">
                        {copiedField === `${lead.id}:phone` ? <Check size={13} className="text-emerald-700" /> : <Copy size={13} />}
                      </Button>
                    </div>}
                  </div>

                  {/* Lead Note */}
                  {lead.note && (
                    <blockquote className="border-l-2 border-brand-blue/30 pl-3 py-1 text-xs text-slate italic leading-relaxed max-w-2xl bg-surface/50 pr-3 rounded-r-lg">
                      &ldquo;{lead.note}&rdquo;
                    </blockquote>
                  )}
                </div>

                {/* Right Metadata & Action */}
                <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-start gap-2 shrink-0">
                  {!showTrash && onUpdateContact && <select aria-label={`Pipeline status for ${lead.name}`} value={lead.status || 'new'} onChange={event => void onUpdateContact(lead, { status: event.target.value as LeadContact['status'] })} className="rounded-lg border border-hairline bg-white px-2 py-1.5 text-xs capitalize">{leadStatuses.map(status => <option key={status} value={status}>{status}</option>)}</select>}
                  {showTrash && onRestoreContact ? <Button variant="secondary" onClick={() => void onRestoreContact(lead)} className="text-xs"><ArchiveRestore size={14}/>Restore</Button> : onArchiveContact && <Button variant="ghost" onClick={() => onArchiveContact(lead)} aria-label={`Move ${lead.name} to trash`} className="text-xs text-red-700"><Trash2 size={14}/>Trash</Button>}
                  <div className="text-[11px] font-mono text-steel">
                    Received by <span className="font-medium text-ink">{lead.employee_name}</span>
                  </div>
                  <div className="text-[10px] font-mono text-steel">
                    {new Date(lead.created_at).toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                    })}
                  </div>

                  <Button variant="ghost"
                    onClick={() => handleCopy(lead)}
                    className="p-1.5 rounded-lg border border-hairline text-slate hover:text-ink hover:bg-[#FFFFFF] transition-colors cursor-pointer text-xs flex items-center gap-1 mt-1"
                    title="Copy lead contact info"
                  >
                    {copiedId === lead.id ? (
                      <>
                        <Check size={12} className="text-[#065F46]" />
                        <span className="text-[11px] text-[#065F46]">Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy size={12} />
                        <span className="text-[11px]">Copy Info</span>
                      </>
                    )}
                  </Button>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
