import React, { useState } from 'react';
import {
  Calendar,
  MapPin,
  CheckCircle2,
  Ticket,
  Download,
  Wallet
} from 'lucide-react';
import { EventItem, EventRegistration } from '../../types';
import { generateQrDataUrl } from '../../utils/qr';
import Button from '../common/Button';
import Input from '../common/Input';

interface PublicEventRegistrationProps {
  eventSlug: string;
  events: EventItem[];
  onRegister: (reg: Omit<EventRegistration, 'id' | 'created_at' | 'checked_in'>) => EventRegistration;
}

export const PublicEventRegistration: React.FC<PublicEventRegistrationProps> = ({
  eventSlug,
  events,
  onRegister,
}) => {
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

    const ticketCode = `PASS-${Math.floor(1000 + Math.random() * 9000)}`;
    const pass = onRegister({
      event_id: event.id,
      name: name.trim(),
      email: email.trim(),
      company: company.trim(),
      ticket_type: ticketType || event.ticket_types[0]?.name || '',
      ticket_code: ticketCode,
    });

    setRegisteredPass(pass);

    const checkinPayload = JSON.stringify({
      passCode: pass.ticket_code,
      name: pass.name,
      eventId: event.id,
    });

    const qrUrl = await generateQrDataUrl(checkinPayload, { width: 300 });
    setQrCodeData(qrUrl);
  };

  if (!event) return <div className="p-8 text-center">Event not found.</div>;

  return (
    <div className="min-h-screen bg-[#FAF9F5] text-[#141413] flex flex-col items-center justify-center p-4 sm:p-6 font-sans">
      <div className="w-full max-w-lg bg-white border border-[#E6DFD8] rounded-3xl shadow-xl overflow-hidden">
        {/* Event Header Banner */}
        <div
          className="p-8 text-white relative overflow-hidden"
          style={{ background: 'linear-gradient(135deg, #181715 0%, #2A2520 100%)' }}
        >
          <div className="flex items-center gap-2 mb-2">
            <span className="text-[10px] font-mono tracking-widest uppercase text-[#CC785C] font-semibold">
              Official Event Intake & Passes
            </span>
          </div>

          <h1 className="font-serif text-2xl sm:text-3xl font-normal leading-tight">
            {event.name}
          </h1>

          <div className="mt-3 space-y-1 text-xs text-white/80 font-mono">
            <div className="flex items-center gap-2">
              <Calendar size={13} className="text-[#CC785C]" />
              <span>{event.date}</span>
            </div>
            <div className="flex items-center gap-2">
              <MapPin size={13} className="text-[#CC785C]" />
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
              <span className="text-[10px] font-mono uppercase tracking-widest text-[#CC785C] block">
                Registration Confirmed
              </span>
              <h2 className="font-serif text-2xl font-normal mt-0.5">
                Here is your official pass, {registeredPass.name.split(' ')[0]}!
              </h2>
              <p className="text-xs text-[#8E8B82] mt-1">
                Present this barcode at the venue entrance scanner for instant check-in.
              </p>
            </div>

            {/* Visual Digital Pass */}
            <div className="bg-[#FAF9F5] border-2 border-dashed border-[#CC785C]/40 rounded-3xl p-6 max-w-sm mx-auto shadow-md space-y-4">
              <div className="w-12 h-2.5 rounded-full bg-black/10 mx-auto" />

              <div>
                <span className="inline-block px-3 py-1 rounded-full text-xs font-mono font-semibold bg-[#CC785C]/15 text-[#CC785C]">
                  {registeredPass.ticket_type}
                </span>
                <h3 className="font-serif text-xl font-normal mt-2">
                  {registeredPass.name}
                </h3>
                {registeredPass.company && (
                  <p className="text-xs text-[#8E8B82] mt-0.5">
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

              <div className="font-mono text-xs font-bold tracking-widest text-[#141413]">
                {registeredPass.ticket_code}
              </div>
            </div>

            {/* Pass Actions */}
            <div className="pt-2 space-y-2 max-w-sm mx-auto">
              <Button
                type="button"
                onClick={() => alert('Pass downloaded! Check your downloads folder.')}
                className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-xs font-semibold uppercase tracking-wider text-white bg-[#141413] hover:bg-[#252320] shadow-sm transition-all"
              >
                <Download size={14} />
                <span>Save Pass to Device</span>
              </Button>

              <Button
                type="button"
                onClick={() => alert('Pass added to Wallet! Ready on lockscreen.')}
                className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-xs font-mono border border-[#E6DFD8] text-[#141413] hover:bg-black/5 transition-all"
              >
                <Wallet size={14} />
                <span>Add to Apple / Google Wallet</span>
              </Button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-6 sm:p-8 space-y-4">
            <p className="text-xs text-[#6C6A64] leading-relaxed">
              Register below to claim your digital event pass and networking badge. Instant confirmation with QR barcode.
            </p>

            <div>
              <label className="text-[10px] font-mono uppercase tracking-wider text-[#8E8B82] block mb-1">
                Full Name *
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Jordan Lee"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full text-xs sm:text-sm p-3 rounded-xl border border-[#E6DFD8] focus:outline-none focus:border-[#CC785C]"
              />
            </div>

            <div>
              <label className="text-[10px] font-mono uppercase tracking-wider text-[#8E8B82] block mb-1">
                Work Email *
              </label>
              <input
                type="email"
                required
                placeholder="jordan@company.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full text-xs sm:text-sm p-3 rounded-xl border border-[#E6DFD8] focus:outline-none focus:border-[#CC785C]"
              />
            </div>

            <div>
              <label className="text-[10px] font-mono uppercase tracking-wider text-[#8E8B82] block mb-1">
                Company / Organization
              </label>
              <input
                type="text"
                placeholder="e.g. OpenAI, DeepMind, Stripe"
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                className="w-full text-xs sm:text-sm p-3 rounded-xl border border-[#E6DFD8] focus:outline-none focus:border-[#CC785C]"
              />
            </div>

            <div>
              <label className="text-[10px] font-mono uppercase tracking-wider text-[#8E8B82] block mb-1">
                Ticket Tier / Pass Type
              </label>
              <Input as="select"
                value={ticketType}
                onChange={(e) => setTicketType(e.target.value)}
                className="w-full text-xs sm:text-sm p-3 rounded-xl border border-[#E6DFD8] focus:outline-none focus:border-[#CC785C] bg-[#FAF9F5]"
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
                className="w-full flex items-center justify-center gap-2 py-3.5 px-4 rounded-xl text-xs font-semibold uppercase tracking-wider text-white bg-[#CC785C] hover:opacity-95 shadow-md transition-all cursor-pointer"
              >
                <Ticket size={15} />
                <span>Claim Official Event Pass</span>
              </Button>
            </div>
          </form>
        )}
      </div>

      <div className="pt-4 text-center">
        <span className="text-[10px] font-mono tracking-widest uppercase text-[#8E8B82]">
          Powered by Zuntra Event Platform
        </span>
      </div>
    </div>
  );
};
