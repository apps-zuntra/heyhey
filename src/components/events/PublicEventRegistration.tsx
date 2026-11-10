import { downloadText, escapeHtml as escape } from '../../utils/presentation';
import React, { useState } from 'react';
import {
  Calendar,
  MapPin,
  CheckCircle2,
  Ticket,
  Download
} from 'lucide-react';
import { EventItem, EventRegistration } from '../../types';
import { generateQrDataUrl } from '../../utils/qr';
import Button from '../common/Button';
import Input from '../common/Input';

interface PublicEventRegistrationProps {
  eventSlug: string;
  events: EventItem[];
  onRegister: (reg: Omit<EventRegistration, 'id' | 'created_at' | 'checked_in'>) => Promise<EventRegistration>;
}

export const PublicEventRegistration: React.FC<PublicEventRegistrationProps> = ({
  eventSlug,
  events,
  onRegister,
}) => {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [company, setCompany] = useState('');
  const [ticketType, setTicketType] = useState('');
  const [registeredPass, setRegisteredPass] = useState<EventRegistration | null>(null);
  const [qrCodeData, setQrCodeData] = useState<string>('');

  const event = events.find(e => e.slug === eventSlug);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!event || !name.trim() || !email.trim()) return;

    if (submitting) return;
    setSubmitting(true); setError('');
    try {
    const pass = await onRegister({
      event_id: event.id,
      name: name.trim(),
      email: email.trim(),
      company: company.trim(),
      ticket_type: ticketType || event.ticket_types[0]?.name || '',
      ticket_code: '', // The server generates the credential.
    });

    setRegisteredPass(pass);

    const checkinPayload = JSON.stringify({
      passCode: pass.ticket_code,
      name: pass.name,
      eventId: event.id,
    });

    const qrUrl = await generateQrDataUrl(checkinPayload, { width: 300 });
    setQrCodeData(qrUrl);
    } catch (err) { setError(err instanceof Error ? err.message : 'Registration failed. Please try again.'); }
    finally { setSubmitting(false); }
  };

  if (!event) return <div className="p-8 text-center">Event not found.</div>;

  return (
    <div className="min-h-screen bg-surface text-ink flex flex-col items-center justify-center p-4 sm:p-6 font-sans">
      {error && <p role="alert" className="mb-4 text-red-700">{error}</p>}
      <div className="w-full max-w-lg bg-white border border-hairline rounded-3xl shadow-xl overflow-hidden">
        {/* Event Header Banner */}
        <div
          className="p-8 text-ink-deep relative overflow-hidden"
          style={{ background: 'var(--color-yellow-light)' }}
        >
          <div className="flex items-center gap-2 mb-2">
            <span className="text-[10px] font-mono tracking-widest uppercase text-brand-blue font-semibold">
              Event registration
            </span>
          </div>

          <h1 className="font-sans text-2xl sm:text-3xl font-normal leading-tight">
            {event.name}
          </h1>

          <div className="mt-3 space-y-1 text-xs text-slate font-mono">
            <div className="flex items-center gap-2">
              <Calendar size={13} className="text-brand-blue" />
              <span>{event.date}</span>
            </div>
            <div className="flex items-center gap-2">
              <MapPin size={13} className="text-brand-blue" />
              <span className="truncate">{event.venue}</span>
            </div>
          </div>
        </div>

        {/* Content Body */}
        {registeredPass ? (
          <div className="p-6 sm:p-8 text-center space-y-5 animate-fade-in">
            <div className="w-14 h-14 rounded-full bg-emerald-500/10 text-emerald-600 flex items-center justify-center mx-auto shadow-xs">
              <CheckCircle2 size={32} />
            </div>

            <div>
              <span className="text-[10px] font-mono uppercase tracking-widest text-brand-blue block">
                Registration Confirmed
              </span>
              <h2 className="font-sans text-2xl font-normal mt-0.5">
                Here is your official pass, {(registeredPass.name ?? '').split(' ')[0]}!
              </h2>
              <p className="text-xs text-steel mt-1">
                Present this QR code at the venue entrance scanner for instant check-in.
              </p>
            </div>

            {/* Visual Digital Pass */}
            <div className="bg-surface border-2 border-dashed border-brand-blue/40 rounded-3xl p-6 max-w-sm mx-auto shadow-md space-y-4">
              <div className="w-12 h-2.5 rounded-full bg-black/10 mx-auto" />

              <div>
                <span className="inline-block px-3 py-1 rounded-full text-xs font-mono font-semibold bg-brand-blue/15 text-brand-blue">
                  {registeredPass.ticket_type}
                </span>
                <h3 className="font-sans text-xl font-normal mt-2">
                  {registeredPass.name}
                </h3>
                {registeredPass.company && (
                  <p className="text-xs text-steel mt-0.5">
                    {registeredPass.company}
                  </p>
                )}
              </div>

              <div className="p-3 bg-white rounded-2xl border border-black/10 inline-block shadow-inner mx-auto">
                {qrCodeData ? (
                  <img src={qrCodeData} alt="Pass Code" className="w-40 h-40 object-contain block mx-auto" />
                ) : (
                  <div className="w-40 h-40 flex items-center justify-center font-mono text-xs text-gray-400">
                    Generating Pass QR...
                  </div>
                )}
              </div>

              <div className="font-mono text-xs font-bold tracking-widest text-ink">
                {registeredPass.ticket_code}
              </div>
            </div>

            {/* Pass Actions */}
            <div className="pt-2 space-y-2 max-w-sm mx-auto">
              <Button
                type="button"
                onClick={() => downloadText(`<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Event pass</title></head><body style="background:#f0edf5;font:16px Arial;padding:30px;text-align:center"><main style="background:white;max-width:420px;margin:auto;padding:40px;border-radius:24px"><p>EVENT PASS</p><h1>${escape(event.name)}</h1><h2>${escape(registeredPass.name)}</h2><p>${escape(registeredPass.ticket_type)}</p><p>${escape(event.date)} · ${escape(event.venue)}</p><img alt="Admission QR code" src="${qrCodeData}" width="240" height="240"><p style="overflow-wrap:anywhere">${escape(registeredPass.ticket_code)}</p><p>Keep this admission credential private.</p></main></body></html>`, 'event-pass.html', 'text/html')}
                className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-xs font-semibold uppercase tracking-wider text-white bg-ink hover:bg-charcoal shadow-sm transition-all"
              >
                <Download size={14} />
                <span>Save Pass to Device</span>
              </Button>

              <p className="text-xs text-slate">Save your pass to open it offline, or print the saved file. Keep its admission QR code private.</p>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-6 sm:p-8 space-y-4">
            <p className="text-xs text-slate leading-relaxed">
              Register below to claim your digital event pass and networking badge. Your admission QR will appear after registration.
            </p>

            <div>
              <label htmlFor="event-reg-1" className="text-[10px] font-mono uppercase tracking-wider text-steel block mb-1">
                Full Name *
              </label>
              <input id="event-reg-1"
                type="text"
                required
                placeholder="e.g. Jordan Lee"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full text-xs sm:text-sm p-3 rounded-xl border border-hairline focus:outline-none focus:border-brand-blue"
              />
            </div>

            <div>
              <label htmlFor="event-reg-2" className="text-[10px] font-mono uppercase tracking-wider text-steel block mb-1">
                Work Email *
              </label>
              <input id="event-reg-2"
                type="email"
                required
                placeholder="jordan@company.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full text-xs sm:text-sm p-3 rounded-xl border border-hairline focus:outline-none focus:border-brand-blue"
              />
            </div>

            <div>
              <label htmlFor="event-reg-3" className="text-[10px] font-mono uppercase tracking-wider text-steel block mb-1">
                Company / Organization
              </label>
              <input id="event-reg-3"
                type="text"
                placeholder="e.g. OpenAI, DeepMind, Stripe"
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                className="w-full text-xs sm:text-sm p-3 rounded-xl border border-hairline focus:outline-none focus:border-brand-blue"
              />
            </div>

            <div>
              <label htmlFor="event-reg-4" className="text-[10px] font-mono uppercase tracking-wider text-steel block mb-1">
                Ticket Tier / Pass Type
              </label>
              <Input id="event-reg-4" as="select"
                value={ticketType}
                onChange={(e) => setTicketType(e.target.value)}
                className="w-full text-xs sm:text-sm p-3 rounded-xl border border-hairline focus:outline-none focus:border-brand-blue bg-surface"
              >
                {event.ticket_types.map((t) => (
                  <option key={t.id} value={t.name}>
                    {t.name} {t.price_label ? `(${t.price_label})` : ''}
                  </option>
                ))}
              </Input>
            </div>

            <div className="pt-3">
              <Button
                type="submit"
                disabled={submitting}
                className="w-full flex items-center justify-center gap-2 py-3.5 px-4 rounded-xl text-xs font-semibold uppercase tracking-wider text-white bg-brand-blue hover:opacity-95 shadow-md transition-all cursor-pointer"
              >
                <Ticket size={15} />
                <span>Claim Official Event Pass</span>
              </Button>
            </div>
          </form>
        )}
      </div>

      <div className="pt-4 text-center">
        <span className="text-[10px] font-mono tracking-widest uppercase text-steel">
          Powered by HeyHeyy Event Platform
        </span>
      </div>
    </div>
  );
};
