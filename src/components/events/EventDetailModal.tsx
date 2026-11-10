import { csvDocument } from '../../utils/csv';
import { publicPageUrl, downloadText } from '../../utils/presentation';
import React, { useState } from 'react';
import { attendanceSummary, attendeesFromCsv, badgeSheetHtml, type ImportRow } from '../../utils/event-door';
import { parseCsv } from '../../utils/csv';
import { generateQrDataUrl } from '../../utils/qr';
import {
  X,
  Check,
  Download,
  ExternalLink,
  QrCode,
  Search,
  Plus,
  Calendar,
  MapPin
} from 'lucide-react';
import { EventItem, EventRegistration } from '../../types';
import Button from '../common/Button';
import Input from '../common/Input';
import { useDialogFocus } from '../../hooks/useDialogFocus';

type ClaimStatus = { with_card: number; unsent: number; sent: number; claimed: number };

interface EventDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  event: EventItem | null;
  registrations: EventRegistration[];
  onToggleCheckIn: (regId: string) => void;
  onImportAttendees?: (eventId: string, rows: ImportRow[]) => Promise<{ added: number; skipped: number; invalid: { row: number; reason: string }[] }>;
  onCreateCards?: (eventId: string) => Promise<{ created: number; total: number }>;
  onSendCards?: (eventId: string) => Promise<{ sent: number; failed: number; status: ClaimStatus }>;
  onClaimStatus?: (eventId: string) => Promise<ClaimStatus>;
  onLoadBadges?: (eventId: string) => Promise<{ registration_id: string; name: string; company: string; ticket_type: string; slug: string }[]>;
  onAddRegistration: (reg: Omit<EventRegistration, 'id' | 'created_at' | 'checked_in'>) => Promise<void> | void;
}

export const EventDetailModal: React.FC<EventDetailModalProps> = ({
  isOpen,
  onClose,
  event,
  registrations,
  onToggleCheckIn,
  onAddRegistration,
  onImportAttendees,
  onCreateCards,
  onSendCards,
  onClaimStatus,
  onLoadBadges,
}) => {
  const dialogRef = useDialogFocus(isOpen, onClose);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [search, setSearch] = useState('');
  const [walkinName, setWalkinName] = useState('');
  const [walkinEmail, setWalkinEmail] = useState('');
  const [walkinCompany, setWalkinCompany] = useState('');
  const [walkinType, setWalkinType] = useState('');
  const [showWalkinForm, setShowWalkinForm] = useState(false);
  const [printing, setPrinting] = useState(false);
  const [importing, setImporting] = useState(false);
  const [importNote, setImportNote] = useState('');
  const [claimStatus, setClaimStatus] = useState<ClaimStatus | null>(null);
  const eventId = event?.id;
  React.useEffect(() => { setClaimStatus(null); if (isOpen && eventId && onClaimStatus) onClaimStatus(eventId).then(setClaimStatus).catch(() => undefined); }, [isOpen, eventId, onClaimStatus]);

  if (!isOpen || !event) return null;

  const eventRegs = registrations.filter((r) => r.event_id === event.id);
  const filteredRegs = eventRegs.filter((r) =>
    (r.name ?? '').toLowerCase().includes(search.toLowerCase()) ||
    (r.email ?? '').toLowerCase().includes(search.toLowerCase()) ||
    (r.ticket_code ?? '').toLowerCase().includes(search.toLowerCase())
  );

  const checkedInCount = eventRegs.filter((r) => r.checked_in).length;
  const regUrl = publicPageUrl('event', event.slug);
  const checkinUrl = publicPageUrl('checkin', event.id);

  const attendance = attendanceSummary(eventRegs);
  const handleCreateCards = async () => {
    if (!onCreateCards) return;
    setImportNote(''); setImporting(true);
    try {
      const result = await onCreateCards(event.id);
      setImportNote(result.created ? `Created ${result.created} attendee card${result.created === 1 ? '' : 's'}. Each shows only the name, role, company and event details publicly.` : 'Every attendee already has a card.');
    } catch (err) { setImportNote(err instanceof Error ? err.message : 'Cards could not be created.'); }
    finally { setImporting(false); }
  };

  const handleSendCards = async () => {
    if (!onSendCards) return;
    if (!window.confirm('Email every attendee a private link to claim their card? Each will confirm their email with a code before it becomes theirs.')) return;
    setImportNote(''); setImporting(true);
    try {
      const result = await onSendCards(event.id);
      setClaimStatus(result.status);
      setImportNote(`Sent ${result.sent} email${result.sent === 1 ? '' : 's'}${result.failed ? `, ${result.failed} could not be sent (press the button again to retry)` : ''}.`);
    } catch (err) { setImportNote(err instanceof Error ? err.message : 'The emails could not be sent.'); }
    finally { setImporting(false); }
  };

  const handlePrintBadges = async () => {
    if (!onLoadBadges) return;
    setPrinting(true); setImportNote('');
    try {
      const rows = await onLoadBadges(event.id);
      if (rows.length === 0) { setImportNote('Create the attendee cards first. Each badge QR opens that attendee\'s card.'); return; }
      const qr: Record<string, string> = {};
      const items = [];
      for (const row of rows) {
        const url = publicPageUrl('card', row.slug);
        qr[row.registration_id] = await generateQrDataUrl(url, { width: 300 });
        items.push({ key: row.registration_id, name: row.name, company: row.company, ticket_type: row.ticket_type, caption: url.replace(/^https?:\/\//, '') });
      }
      downloadText(badgeSheetHtml(event.name, items, qr), `${event.slug}-badges.html`, 'text/html');
      if (rows.length < eventRegs.length) setImportNote(`Printed ${rows.length} of ${eventRegs.length}. The others have no card yet: use Create attendee cards.`);
    } catch (err) { setImportNote(err instanceof Error ? err.message : 'Badges could not be prepared.'); }
    finally { setPrinting(false); }
  };

  const handleImportFile = async (file: File | undefined) => {
    if (!file || !onImportAttendees) return;
    setImportNote('');
    if (file.size > 2_000_000) { setImportNote('That file is too large. Keep it under 2 MB.'); return; }
    const parsed = attendeesFromCsv(parseCsv(await file.text()));
    if (parsed.error) { setImportNote(parsed.error); return; }
    setImporting(true);
    try {
      const result = await onImportAttendees(event.id, parsed.rows);
      const bad = result.invalid.length ? ` Skipped rows: ${result.invalid.slice(0, 5).map(i => `${i.row + 1} (${i.reason})`).join(', ')}${result.invalid.length > 5 ? '…' : ''}.` : '';
      setImportNote(`Added ${result.added}, skipped ${result.skipped} (already registered or invalid).${bad}`);
    } catch (err) { setImportNote(err instanceof Error ? err.message : 'The import failed. Nothing was changed.'); }
    finally { setImporting(false); }
  };

  const handleExportCsv = () => {
    const headers = ['Attendee Name', 'Email', 'Company', 'Ticket Type', 'Ticket Code', 'Checked In'];
    const rows = filteredRegs.map(r => [r.name, r.email, r.company, r.ticket_type, r.ticket_code, r.checked_in ? 'YES' : 'NO']);
    downloadText(csvDocument([headers, ...rows]), `${event.slug}-attendees.csv`, 'text/csv;charset=utf-8;');
  };

  const handleWalkinSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!walkinName.trim() || !walkinEmail.trim()) return;
    setSaving(true); setSaveError('');
    try {
    await onAddRegistration({
      event_id: event.id,
      name: walkinName.trim(),
      email: walkinEmail.trim(),
      company: walkinCompany.trim(),
      ticket_type: event.ticket_types.some(t => t.name === walkinType) ? walkinType : event.ticket_types[0]?.name || 'Attendee',
      ticket_code: '', // The server issues the actual ticket code.
    });
    setWalkinName('');
    setWalkinEmail('');
    setWalkinCompany('');
    setShowWalkinForm(false);
    } catch (err) { setSaveError(err instanceof Error ? err.message : 'Registration failed. Please try again.'); }
    finally { setSaving(false); }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-sm animate-fade-in font-sans">
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="event-detail-title"
        className="w-full max-w-4xl bg-white border border-hairline rounded-3xl shadow-2xl flex flex-col overflow-hidden max-h-[92vh]"
      >
        {saveError && <p role="alert" className="p-4 text-sm text-red-700">{saveError}</p>}
        {/* Header */}
        <div className="p-6 border-b border-hairline flex items-center justify-between bg-surface">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-mono tracking-widest uppercase text-brand-blue">
                Event Passes & Attendee Roster
              </span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-emerald-500/10 text-emerald-600 font-semibold">
                {checkedInCount} / {eventRegs.length} Checked In
              </span>
            </div>
            <h2 id="event-detail-title" className="font-sans text-2xl font-normal text-ink mt-0.5">
              {event.name}
            </h2>
            <div className="flex items-center gap-4 text-xs font-mono text-steel mt-1">
              <span className="flex items-center gap-1.5"><Calendar size={13} /> {event.date}</span>
              <span className="flex items-center gap-1.5"><MapPin size={13} /> {event.venue}</span>
            </div>
          </div>

          <Button
            variant="ghost"
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="w-9 h-9 rounded-full bg-black/5 flex items-center justify-center text-steel hover:text-black transition-colors"
          >
            <X size={17} />
          </Button>
        </div>

        {/* Action bar */}
        <div className="p-4 px-6 border-b border-hairline flex flex-wrap items-center justify-between gap-3 bg-white">
          <div className="flex items-center gap-2">
            <a
              href={regUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-hairline text-xs font-mono hover:border-black transition-colors"
            >
              <ExternalLink size={12} />
              <span>Public Registration Link</span>
            </a>
            <a
              href={checkinUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-brand-blue/30 bg-brand-blue/10 text-xs font-mono text-brand-blue hover:bg-brand-blue/20 transition-colors"
            >
              <QrCode size={12} />
              <span>Open Staff Gate Scanner</span>
            </a>
          </div>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              onClick={() => setShowWalkinForm(!showWalkinForm)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-ink text-white text-xs font-mono cursor-pointer"
            >
              <Plus size={13} />
              <span>Register Walk-in</span>
            </Button>

            <Button variant="ghost"
              type="button"
              onClick={handleExportCsv}
              disabled={filteredRegs.length === 0}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-hairline text-xs font-mono hover:border-black transition-colors cursor-pointer disabled:opacity-50"
            >
              <Download size={13} />
              <span>Export CSV</span>
            </Button>
            <Button variant="ghost"
              type="button"
              onClick={handlePrintBadges}
              disabled={eventRegs.length === 0 || printing}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-hairline text-xs font-mono hover:border-black transition-colors cursor-pointer disabled:opacity-50"
            >
              <Download size={13} />
              <span>{printing ? 'Preparing…' : 'Print badges'}</span>
            </Button>
            {onCreateCards && (
              <Button variant="ghost" type="button" onClick={handleCreateCards} disabled={eventRegs.length === 0 || importing}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-hairline text-xs font-mono hover:border-black transition-colors cursor-pointer disabled:opacity-50">
                <Plus size={13} /><span>Create attendee cards</span>
              </Button>
            )}
            {onSendCards && (
              <Button variant="ghost" type="button" onClick={handleSendCards} disabled={!claimStatus || claimStatus.with_card === 0 || importing}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-hairline text-xs font-mono hover:border-black transition-colors cursor-pointer disabled:opacity-50">
                <span>Email cards to attendees</span>
              </Button>
            )}
            {onImportAttendees && (
              <label className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-hairline text-xs font-mono hover:border-black transition-colors cursor-pointer ${importing ? 'opacity-50 pointer-events-none' : ''}`}>
                <Plus size={13} />
                <span>{importing ? 'Importing…' : 'Import attendees (CSV)'}</span>
                <input type="file" accept=".csv,text/csv" className="sr-only" onChange={e => { void handleImportFile(e.target.files?.[0]); e.target.value = ''; }} />
              </label>
            )}
          </div>
        </div>

        {claimStatus && claimStatus.with_card > 0 && <p className="px-6 py-2 text-xs font-mono bg-surface border-b border-hairline" aria-label="Card claim status">Cards: {claimStatus.claimed} claimed · {claimStatus.sent} emailed, not claimed yet · {claimStatus.unsent} not emailed</p>}
        {importNote && <p role="status" className="px-6 py-2 text-xs font-mono bg-surface border-b border-hairline">{importNote}</p>}
        {attendance.total > 0 && (
          <div className="px-6 py-3 border-b border-hairline bg-surface text-xs font-mono flex flex-wrap gap-x-6 gap-y-1" aria-label="Attendance summary">
            <span><strong>{attendance.rate}%</strong> attended ({attendance.checkedIn}/{attendance.total})</span>
            {attendance.byType.map(row => <span key={row.type} className="text-steel">{row.type}: {row.checkedIn}/{row.total}</span>)}
            {attendance.timeline.length > 0 && <span className="text-steel">Busiest hour: {[...attendance.timeline].sort((a, b) => b.count - a.count)[0].hour.slice(11)} UTC ({[...attendance.timeline].sort((a, b) => b.count - a.count)[0].count})</span>}
          </div>
        )}

        {/* Walk-in Form Drawer */}
        {showWalkinForm && (
          <form onSubmit={handleWalkinSubmit} className="p-4 px-6 bg-surface border-b border-hairline grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
            <div>
              <label className="text-[10px] font-mono uppercase text-steel block mb-1">Attendee Name *</label>
              <input
                type="text"
                required
                placeholder="Alex Vance"
                value={walkinName}
                onChange={(e) => setWalkinName(e.target.value)}
                className="w-full text-xs p-2 rounded-lg border bg-white focus:outline-none"
              />
            </div>
            <div>
              <label className="text-[10px] font-mono uppercase text-steel block mb-1">Email *</label>
              <input
                type="email"
                required
                placeholder="alex@domain.com"
                value={walkinEmail}
                onChange={(e) => setWalkinEmail(e.target.value)}
                className="w-full text-xs p-2 rounded-lg border bg-white focus:outline-none"
              />
            </div>
            <div>
              <label className="text-[10px] font-mono uppercase text-steel block mb-1">Ticket Type</label>
              <Input as="select"
                value={event.ticket_types.some(t => t.name === walkinType) ? walkinType : event.ticket_types[0]?.name || ''}
                onChange={(e) => setWalkinType(e.target.value)}
                className="w-full text-xs p-2 rounded-lg border bg-white focus:outline-none"
              >
                {event.ticket_types.map((t) => (
                  <option key={t.id} value={t.name}>{t.name}</option>
                ))}
              </Input>
            </div>
            <Button
              type="submit"
              disabled={saving}
              className="py-2 px-3 rounded-lg bg-brand-blue text-white text-xs font-mono uppercase font-semibold cursor-pointer"
            >
              Issue Pass
            </Button>
          </form>
        )}

        {/* Attendees Table */}
        <div className="flex-1 overflow-y-auto p-6">
          <div className="mb-4">
            <div className="relative max-w-sm">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-steel" />
              <input
                type="text"
                placeholder="Filter attendees by name, email, pass code..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 rounded-xl border border-hairline text-xs focus:outline-none focus:border-brand-blue"
              />
            </div>
          </div>

          <div className="border border-hairline rounded-2xl overflow-hidden shadow-2xs">
            <table className="w-full text-left text-xs">
              <thead className="bg-surface border-b border-hairline font-mono text-[10px] uppercase text-steel">
                <tr>
                  <th className="p-3 pl-4">Attendee</th>
                  <th className="p-3">Company</th>
                  <th className="p-3">Ticket Tier</th>
                  <th className="p-3">Pass Code</th>
                  <th className="p-3">Check-In Status</th>
                  <th className="p-3 text-right pr-4">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline">
                {filteredRegs.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="p-8 text-center text-xs text-steel">
                      No attendees registered yet. Share the registration link or register walk-ins above!
                    </td>
                  </tr>
                ) : (
                  filteredRegs.map((reg) => (
                    <tr key={reg.id} className="hover:bg-surface/60 transition-colors">
                      <td className="p-3 pl-4 font-medium text-ink">
                        <div>{reg.name}</div>
                        <div className="text-[11px] text-steel font-mono">{reg.email}</div>
                      </td>
                      <td className="p-3 text-slate">
                        {reg.company || '—'}
                      </td>
                      <td className="p-3">
                        <span className="inline-block px-2 py-0.5 rounded-md text-[10px] font-mono font-semibold bg-brand-blue/10 text-brand-blue">
                          {reg.ticket_type}
                        </span>
                      </td>
                      <td className="p-3 font-mono font-bold text-ink">
                        {reg.ticket_code}
                      </td>
                      <td className="p-3">
                        {reg.checked_in ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-mono text-emerald-600 font-semibold">
                            <Check size={13} />
                            Checked In
                          </span>
                        ) : (
                          <span className="text-[11px] font-mono text-steel">
                            Not Arrived
                          </span>
                        )}
                      </td>
                      <td className="p-3 text-right pr-4">
                        <Button variant="ghost"
                          type="button"
                          onClick={() => onToggleCheckIn(reg.id)}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-mono transition-all cursor-pointer ${
                            reg.checked_in
                              ? 'bg-red-500/10 text-red-600 hover:bg-red-500/20'
                              : 'bg-emerald-500/10 text-emerald-600 hover:bg-emerald-500/20 font-semibold'
                          }`}
                        >
                          {reg.checked_in ? 'Undo Check-in' : 'Mark Checked In'}
                        </Button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
