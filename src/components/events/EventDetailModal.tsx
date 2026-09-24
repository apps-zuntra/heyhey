import React, { useState } from 'react';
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

interface EventDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  event: EventItem | null;
  registrations: EventRegistration[];
  onToggleCheckIn: (regId: string) => void;
  onAddRegistration: (reg: Omit<EventRegistration, 'id' | 'created_at' | 'checked_in'>) => void;
}

export const EventDetailModal: React.FC<EventDetailModalProps> = ({
  isOpen,
  onClose,
  event,
  registrations,
  onToggleCheckIn,
  onAddRegistration,
}) => {
  const [search, setSearch] = useState('');
  const [walkinName, setWalkinName] = useState('');
  const [walkinEmail, setWalkinEmail] = useState('');
  const [walkinCompany, setWalkinCompany] = useState('');
  const [walkinType, setWalkinType] = useState('Attendee');
  const [showWalkinForm, setShowWalkinForm] = useState(false);

  if (!isOpen || !event) return null;

  const eventRegs = registrations.filter((r) => r.event_id === event.id);
  const filteredRegs = eventRegs.filter((r) =>
    r.name.toLowerCase().includes(search.toLowerCase()) ||
    r.email.toLowerCase().includes(search.toLowerCase()) ||
    r.ticket_code.toLowerCase().includes(search.toLowerCase())
  );

  const checkedInCount = eventRegs.filter((r) => r.checked_in).length;
  const regUrl = `${window.location.origin}/event/${event.slug}`;
  const checkinUrl = `${window.location.origin}/checkin/${event.id}`;

  const handleExportCsv = () => {
    const headers = ['Attendee Name', 'Email', 'Company', 'Ticket Type', 'Ticket Code', 'Checked In'];
    const rows = filteredRegs.map((r) => [
      `"${r.name.replace(/"/g, '""')}"`,
      `"${r.email.replace(/"/g, '""')}"`,
      `"${(r.company || '').replace(/"/g, '""')}"`,
      `"${r.ticket_type}"`,
      `"${r.ticket_code}"`,
      r.checked_in ? 'YES' : 'NO',
    ]);
    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const encoded = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encoded);
    link.setAttribute('download', `${event.slug}-attendees.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleWalkinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!walkinName.trim() || !walkinEmail.trim()) return;
    const ticketCode = `PASS-${Math.floor(1000 + Math.random() * 9000)}`;
    onAddRegistration({
      event_id: event.id,
      name: walkinName.trim(),
      email: walkinEmail.trim(),
      company: walkinCompany.trim(),
      ticket_type: walkinType,
      ticket_code: ticketCode,
    });
    setWalkinName('');
    setWalkinEmail('');
    setWalkinCompany('');
    setShowWalkinForm(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-sm animate-fade-in font-sans">
      <div className="w-full max-w-4xl bg-white border border-[#E6DFD8] rounded-3xl shadow-2xl flex flex-col overflow-hidden max-h-[92vh]">
        {/* Header */}
        <div className="p-6 border-b border-[#E6DFD8] flex items-center justify-between bg-[#FAF9F5]">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-mono tracking-widest uppercase text-[#CC785C]">
                Event Passes & Attendee Roster
              </span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-emerald-500/10 text-emerald-600 font-semibold">
                {checkedInCount} / {eventRegs.length} Checked In
              </span>
            </div>
            <h2 className="font-serif text-2xl font-normal text-[#141413] mt-0.5">
              {event.name}
            </h2>
            <div className="flex items-center gap-4 text-xs font-mono text-[#8E8B82] mt-1">
              <span className="flex items-center gap-1.5"><Calendar size={13} /> {event.date}</span>
              <span className="flex items-center gap-1.5"><MapPin size={13} /> {event.venue}</span>
            </div>
          </div>

          <Button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-black/5 flex items-center justify-center text-[#8E8B82] hover:text-black transition-colors"
          >
            <X size={17} />
          </Button>
        </div>

        {/* Action bar */}
        <div className="p-4 px-6 border-b border-[#E6DFD8] flex flex-wrap items-center justify-between gap-3 bg-white">
          <div className="flex items-center gap-2">
            <a
              href={regUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#E6DFD8] text-xs font-mono hover:border-black transition-colors"
            >
              <ExternalLink size={12} />
              <span>Public Registration Link</span>
            </a>
            <a
              href={checkinUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#CC785C]/30 bg-[#CC785C]/10 text-xs font-mono text-[#CC785C] hover:bg-[#CC785C]/20 transition-colors"
            >
              <QrCode size={12} />
              <span>Open Staff Gate Scanner</span>
            </a>
          </div>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              onClick={() => setShowWalkinForm(!showWalkinForm)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#141413] text-white text-xs font-mono cursor-pointer"
            >
              <Plus size={13} />
              <span>Register Walk-in</span>
            </Button>

            <Button
              type="button"
              onClick={handleExportCsv}
              disabled={filteredRegs.length === 0}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#E6DFD8] text-xs font-mono hover:border-black transition-colors cursor-pointer disabled:opacity-50"
            >
              <Download size={13} />
              <span>Export CSV</span>
            </Button>
          </div>
        </div>

        {/* Walk-in Form Drawer */}
        {showWalkinForm && (
          <form onSubmit={handleWalkinSubmit} className="p-4 px-6 bg-[#FAF9F5] border-b border-[#E6DFD8] grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
            <div>
              <label className="text-[10px] font-mono uppercase text-[#8E8B82] block mb-1">Attendee Name *</label>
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
              <label className="text-[10px] font-mono uppercase text-[#8E8B82] block mb-1">Email *</label>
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
              <label className="text-[10px] font-mono uppercase text-[#8E8B82] block mb-1">Ticket Type</label>
              <Input as="select"
                value={walkinType}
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
              className="py-2 px-3 rounded-lg bg-[#CC785C] text-white text-xs font-mono uppercase font-semibold cursor-pointer"
            >
              Issue Pass
            </Button>
          </form>
        )}

        {/* Attendees Table */}
        <div className="flex-1 overflow-y-auto p-6">
          <div className="mb-4">
            <div className="relative max-w-sm">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#8E8B82]" />
              <input
                type="text"
                placeholder="Filter attendees by name, email, pass code..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 rounded-xl border border-[#E6DFD8] text-xs focus:outline-none focus:border-[#CC785C]"
              />
            </div>
          </div>

          <div className="border border-[#E6DFD8] rounded-2xl overflow-hidden shadow-2xs">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#FAF9F5] border-b border-[#E6DFD8] font-mono text-[10px] uppercase text-[#8E8B82]">
                <tr>
                  <th className="p-3 pl-4">Attendee</th>
                  <th className="p-3">Company</th>
                  <th className="p-3">Ticket Tier</th>
                  <th className="p-3">Pass Code</th>
                  <th className="p-3">Check-In Status</th>
                  <th className="p-3 text-right pr-4">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6DFD8]">
                {filteredRegs.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="p-8 text-center text-xs text-[#8E8B82]">
                      No attendees registered yet. Share the registration link or register walk-ins above!
                    </td>
                  </tr>
                ) : (
                  filteredRegs.map((reg) => (
                    <tr key={reg.id} className="hover:bg-[#FAF9F5]/60 transition-colors">
                      <td className="p-3 pl-4 font-medium text-[#141413]">
                        <div>{reg.name}</div>
                        <div className="text-[11px] text-[#8E8B82] font-mono">{reg.email}</div>
                      </td>
                      <td className="p-3 text-[#6C6A64]">
                        {reg.company || '—'}
                      </td>
                      <td className="p-3">
                        <span className="inline-block px-2 py-0.5 rounded-md text-[10px] font-mono font-semibold bg-[#CC785C]/10 text-[#CC785C]">
                          {reg.ticket_type}
                        </span>
                      </td>
                      <td className="p-3 font-mono font-bold text-[#141413]">
                        {reg.ticket_code}
                      </td>
                      <td className="p-3">
                        {reg.checked_in ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-mono text-emerald-600 font-semibold">
                            <Check size={13} />
                            Checked In
                          </span>
                        ) : (
                          <span className="text-[11px] font-mono text-[#8E8B82]">
                            Not Arrived
                          </span>
                        )}
                      </td>
                      <td className="p-3 text-right pr-4">
                        <Button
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
