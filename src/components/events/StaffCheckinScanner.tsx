import React, { useState } from 'react';
import {
  CheckCircle2,
  AlertCircle,
  Search,
  ArrowLeft,
  Radio
} from 'lucide-react';
import { EventItem, EventRegistration } from '../../types';
import Button from '../common/Button';
import { QrCameraScanner } from './QrCameraScanner';

interface StaffCheckinScannerProps {
  eventId: string;
  events: EventItem[];
  registrations: EventRegistration[];
  onCheckIn: (ticketCodeOrEmail: string) => Promise<{ success: boolean; message: string; reg?: EventRegistration }>;
  onBackToAdmin: () => void;
}

export const StaffCheckinScanner: React.FC<StaffCheckinScannerProps> = ({
  eventId,
  events,
  registrations,
  onCheckIn,
  onBackToAdmin,
}) => {
  const [busy, setBusy] = useState(false);
  const [scanInput, setScanInput] = useState('');
  const [statusResult, setStatusResult] = useState<{
    success: boolean;
    message: string;
    reg?: EventRegistration;
  } | null>(null);

  const event = events.find((e) => e.id === eventId) || events[0] || {
    id: eventId,
    name: 'Summit Check-in',
    venue: 'Convention Center',
    date: 'Today',
  };

  const eventRegs = registrations.filter((r) => r.event_id === event.id);
  const checkedInCount = eventRegs.filter((r) => r.checked_in).length;

  const submit = async (value: string) => {
    if (!value.trim() || busy) return;
    setBusy(true);
    try { const res = await onCheckIn(value.trim()); setStatusResult(res); if (res.success) setScanInput(''); }
    catch (error) { setStatusResult({ success: false, message: error instanceof Error ? error.message : 'Check-in could not be saved. Try again.' }); }
    finally { setBusy(false); }
  };
  const handleScanSubmit = (e: React.FormEvent) => { e.preventDefault(); void submit(scanInput); };

  return (
    <div className="min-h-screen bg-ink text-surface flex flex-col font-sans">
      {/* Top Staff Navigation Header */}
      <div className="p-4 px-6 border-b border-white/10 flex items-center justify-between bg-[#1C1A17]">
        <div className="flex items-center gap-3">
          <Button variant="ghost"
            type="button"
            onClick={onBackToAdmin}
            className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center hover:bg-white/20 transition-colors cursor-pointer"
          >
            <ArrowLeft size={15} />
          </Button>
          <div>
            <span className="text-[10px] font-mono tracking-widest uppercase text-brand-blue block">
              Staff Door Scanner Mode
            </span>
            <h2 className="font-sans text-lg font-normal leading-tight">
              {event.name}
            </h2>
          </div>
        </div>

        <div className="flex items-center gap-3 text-xs font-mono">
          <span className="px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-400 font-semibold border border-emerald-500/30">
            {checkedInCount} / {eventRegs.length} Checked In
          </span>
        </div>
      </div>

      {/* Main Viewfinder Section */}
      <div className="flex-1 flex flex-col items-center justify-center p-6 text-center max-w-xl mx-auto w-full space-y-6">
        <div className="w-full max-w-sm aspect-square">
          <QrCameraScanner onCode={code => void submit(code)} paused={busy} />
        </div>
        <p className="text-[11px] font-mono text-white/50">Point the camera at the QR on the attendee's badge or pass. A hardware scanner or typing also works below.</p>

        {/* Scan Feedback Banner */}
        {statusResult && (
          <div
            className={`w-full p-4 rounded-2xl border text-sm font-sans flex items-center gap-3 animate-fade-in ${statusResult.success
                ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300'
                : 'bg-red-500/20 border-red-500/40 text-red-300'
              }`}
          >
            {statusResult.success ? (
              <CheckCircle2 size={24} className="flex-shrink-0 text-emerald-400" />
            ) : (
              <AlertCircle size={24} className="flex-shrink-0 text-red-400" />
            )}
            <div className="text-left">
              <div className="font-bold">{statusResult.message}</div>
              {statusResult.reg && (
                <div className="text-xs opacity-80 mt-0.5 font-mono">
                  {statusResult.reg.name} · {statusResult.reg.ticket_type} ({statusResult.reg.ticket_code})
                </div>
              )}
            </div>
          </div>
        )}

        {/* Manual Input Fallback */}
        <form onSubmit={handleScanSubmit} className="w-full max-w-sm space-y-3">
          <div className="relative">
            <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-white/40" />
            <input
              type="text"
              placeholder="Enter pass code or attendee email"
              value={scanInput}
              onChange={(e) => setScanInput(e.target.value)}
              className="w-full pl-9 pr-3 py-3 rounded-xl bg-[#22201D] border border-white/10 text-xs sm:text-sm text-white focus:outline-none focus:border-brand-blue"
            />
          </div>

          <Button
            type="submit"
            disabled={busy}
            className="w-full py-3 px-4 rounded-xl text-xs font-semibold uppercase tracking-wider text-white bg-brand-blue hover:opacity-95 shadow-md transition-all cursor-pointer"
          >
            {busy ? 'Verifying…' : 'Verify & Check In'}
          </Button>
        </form>

        <div className="text-[11px] font-mono text-steel flex items-center justify-center gap-2">
          <Radio size={13} className="text-brand-blue" />
          <span>Cloud verification • Internet connection required</span>
        </div>
      </div>
    </div>
  );
};
