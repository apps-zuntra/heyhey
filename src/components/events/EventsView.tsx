import { publicPageUrl } from '../../utils/presentation';
import React, { useState } from 'react';
import {
  Calendar,
  MapPin,
  Users,
  Plus,
  ExternalLink,
  QrCode,
  Search,
  ArrowRight
} from 'lucide-react';
import { EventItem, EventRegistration, CompanySettings } from '../../types';
import Button from '../common/Button';

interface EventsViewProps {
  company: CompanySettings;
  onOpenCreateModal: () => void;
  onSelectEvent: (event: EventItem) => void;
  events: EventItem[];
  registrations: EventRegistration[];
}

export const EventsView: React.FC<EventsViewProps> = ({
  company,
  onOpenCreateModal,
  onSelectEvent,
  events,
  registrations,
}) => {
  const [search, setSearch] = useState('');

  const filteredEvents = events.filter((e) =>
    (e.name ?? '').toLowerCase().includes(search.toLowerCase()) ||
    (e.venue ?? '').toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-hairline">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-mono uppercase tracking-widest text-brand-blue">
              Registration & networking
            </span>
            <span className="text-[10px] font-mono text-steel bg-surface px-2 py-0.5 rounded border border-hairline">
              {company?.company_name || 'Organization'}
            </span>
          </div>
          <h1 className="font-sans text-2xl sm:text-3xl text-ink font-normal tracking-tight mt-0.5">
            Events
          </h1>
          <p className="text-xs sm:text-sm text-slate mt-1">
            Bring registration, attendee passes, and check-in together.
          </p>
        </div>

        <Button
          onClick={onOpenCreateModal}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-ink text-surface hover:bg-charcoal transition-colors text-xs font-medium tracking-wide uppercase cursor-pointer self-start sm:self-auto shadow-xs"
        >
          <Plus size={16} />
          <span>Create event</span>
        </Button>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-hairline shadow-2xs">
          <span className="text-[10px] font-mono uppercase tracking-wider text-steel block">
            Active & Upcoming Events
          </span>
          <div className="text-3xl font-sans text-ink mt-1">
            {events.length}
          </div>
          <span className="text-[11px] text-steel mt-1 block">
            Configured with digital passes
          </span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-hairline shadow-2xs">
          <span className="text-[10px] font-mono uppercase tracking-wider text-steel block">
            Total Registrations
          </span>
          <div className="text-3xl font-sans text-ink mt-1">
            {registrations.length}
          </div>
          <span className="text-[11px] text-emerald-600 font-mono mt-1 block">
            Confirmed attendee passes
          </span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-hairline shadow-2xs">
          <span className="text-[10px] font-mono uppercase tracking-wider text-steel block">
            Checked-in Attendees
          </span>
          <div className="text-3xl font-sans text-ink mt-1">
            {registrations.filter(r => r.checked_in).length}
          </div>
          <span className="text-[11px] font-mono text-brand-blue mt-1 block">
            Verified at door via Check-in
          </span>
        </div>
      </div>

      {/* Events Grid */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h3 className="font-sans text-lg font-normal text-ink">
            Your events
          </h3>
          <div className="relative w-full sm:w-64">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-steel" />
            <input
              aria-label="Search events"
              type="text"
              placeholder="Search events..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 rounded-xl border border-hairline text-xs focus:outline-none focus:border-brand-blue"
            />
          </div>
        </div>

        {filteredEvents.length === 0 && <section className="card py-12 text-center"><Calendar className="mx-auto text-steel"/><h2 className="text-xl mt-4">{search ? 'No matching events' : 'Bring people together'}</h2><p className="text-sm text-slate mt-2">{search ? 'Try a different name or venue.' : 'Create your first event to open registration and issue attendee passes.'}</p>{!search && <Button className="mt-5" onClick={onOpenCreateModal}>Create an event</Button>}</section>}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filteredEvents.map((evt) => {
            const evtRegs = registrations.filter(r => r.event_id === evt.id);
            const checkedInCount = evtRegs.filter(r => r.checked_in).length;
            const regUrl = publicPageUrl('event', evt.slug);
            const checkinUrl = publicPageUrl('checkin', evt.id);

            return (
              <div
                key={evt.id}
                className="bg-white rounded-2xl border border-hairline p-6 shadow-2xs hover:shadow-md transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-3 mb-2">
                    <div>
                      <span className="text-[10px] font-mono uppercase tracking-widest text-brand-blue">
                        {evt.ticket_types.length} {evt.ticket_types.length === 1 ? 'Ticket Tier' : 'Ticket Tiers'}
                      </span>
                      <h4 className="font-sans text-xl font-normal text-ink mt-0.5">
                        {evt.name}
                      </h4>
                    </div>
                    <span className="px-2.5 py-1 rounded-full text-[10px] font-mono bg-emerald-500/10 text-emerald-600 font-semibold">
                      Live
                    </span>
                  </div>

                  <p className="text-xs text-slate line-clamp-2 mb-4 leading-relaxed">
                    {evt.description}
                  </p>

                  <div className="space-y-1.5 text-xs text-steel font-mono pb-4 border-b border-hairline">
                    <div className="flex items-center gap-2">
                      <Calendar size={13} className="text-brand-blue" />
                      <span>{evt.date}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <MapPin size={13} className="text-brand-blue" />
                      <span>{evt.venue}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Users size={13} className="text-brand-blue" />
                      <span>{evtRegs.length} Registered · {checkedInCount} Checked In</span>
                    </div>
                  </div>
                </div>

                {/* Event Actions Bar */}
                <div className="pt-4 space-y-2">
                  <div className="grid grid-cols-2 gap-2">
                    <a
                      href={regUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-center gap-1.5 py-2 min-h-10 sm:min-h-0 px-3 rounded-xl border border-hairline text-xs font-mono text-ink hover:border-black transition-colors text-center"
                    >
                      <ExternalLink size={12} />
                      <span>Registration page</span>
                    </a>

                    <a
                      href={checkinUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-center gap-1.5 py-2 min-h-10 sm:min-h-0 px-3 rounded-xl border border-hairline bg-white text-xs font-mono text-slate hover:border-ink hover:text-ink transition-colors text-center"
                    >
                      <QrCode size={12} />
                      <span>Check-in</span>
                    </a>
                  </div>

                  <Button
                    type="button"
                    onClick={() => onSelectEvent(evt)}
                    className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-xs font-medium uppercase tracking-wider text-white bg-ink hover:bg-charcoal shadow-xs cursor-pointer"
                  >
                    <span>Manage attendees ({evtRegs.length})</span>
                    <ArrowRight size={13} />
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
