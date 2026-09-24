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
    e.name.toLowerCase().includes(search.toLowerCase()) ||
    e.venue.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-[#E6DFD8]">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-mono uppercase tracking-widest text-[#CC785C]">
              Event Lifecycle & Digital Passes
            </span>
            <span className="text-[10px] font-mono text-[#8E8B82] bg-[#FAF9F5] px-2 py-0.5 rounded border border-[#E6DFD8]">
              {company?.company_name || 'Organization'}
            </span>
          </div>
          <h1 className="font-serif text-2xl sm:text-3xl text-[#141413] font-normal tracking-tight mt-0.5">
            Event Management Hub
          </h1>
          <p className="text-xs sm:text-sm text-[#6C6A64] mt-1">
            Run full event lifecycles: public registration, digital passes, staff check-in scanning, and attendee lead collection.
          </p>
        </div>

        <Button
          onClick={onOpenCreateModal}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#141413] text-[#FAF9F5] hover:bg-[#252320] transition-colors text-xs font-medium tracking-wide uppercase cursor-pointer self-start sm:self-auto shadow-xs"
        >
          <Plus size={16} />
          <span>Create New Event</span>
        </Button>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-[#E6DFD8] shadow-2xs">
          <span className="text-[10px] font-mono uppercase tracking-wider text-[#8E8B82] block">
            Active & Upcoming Events
          </span>
          <div className="text-3xl font-serif text-[#141413] mt-1">
            {events.length}
          </div>
          <span className="text-[11px] text-[#8E8B82] mt-1 block">
            Configured with digital passes
          </span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-[#E6DFD8] shadow-2xs">
          <span className="text-[10px] font-mono uppercase tracking-wider text-[#8E8B82] block">
            Total Registrations
          </span>
          <div className="text-3xl font-serif text-[#141413] mt-1">
            {registrations.length}
          </div>
          <span className="text-[11px] text-emerald-600 font-mono mt-1 block">
            Confirmed attendee passes
          </span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-[#E6DFD8] shadow-2xs">
          <span className="text-[10px] font-mono uppercase tracking-wider text-[#8E8B82] block">
            Checked-in Attendees
          </span>
          <div className="text-3xl font-serif text-[#141413] mt-1">
            {registrations.filter(r => r.checked_in).length}
          </div>
          <span className="text-[11px] font-mono text-[#CC785C] mt-1 block">
            Verified at door via Gate Scanner
          </span>
        </div>
      </div>

      {/* Events Grid */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-serif text-lg font-normal text-[#141413]">
            All Hosted Events
          </h3>
          <div className="relative w-64">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#8E8B82]" />
            <input
              type="text"
              placeholder="Search events..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 rounded-xl border border-[#E6DFD8] text-xs focus:outline-none focus:border-[#CC785C]"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filteredEvents.map((evt) => {
            const evtRegs = registrations.filter(r => r.event_id === evt.id);
            const checkedInCount = evtRegs.filter(r => r.checked_in).length;
            const regUrl = `${window.location.origin}/event/${evt.slug}`;
            const checkinUrl = `${window.location.origin}/checkin/${evt.id}`;

            return (
              <div
                key={evt.id}
                className="bg-white rounded-2xl border border-[#E6DFD8] p-6 shadow-2xs hover:shadow-md transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-3 mb-2">
                    <div>
                      <span className="text-[10px] font-mono uppercase tracking-widest text-[#CC785C]">
                        {evt.ticket_types.length} Ticket Tiers
                      </span>
                      <h4 className="font-serif text-xl font-normal text-[#141413] mt-0.5">
                        {evt.name}
                      </h4>
                    </div>
                    <span className="px-2.5 py-1 rounded-full text-[10px] font-mono bg-emerald-500/10 text-emerald-600 font-semibold">
                      Live
                    </span>
                  </div>

                  <p className="text-xs text-[#6C6A64] line-clamp-2 mb-4 leading-relaxed">
                    {evt.description}
                  </p>

                  <div className="space-y-1.5 text-xs text-[#8E8B82] font-mono pb-4 border-b border-[#E6DFD8]">
                    <div className="flex items-center gap-2">
                      <Calendar size={13} className="text-[#CC785C]" />
                      <span>{evt.date}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <MapPin size={13} className="text-[#CC785C]" />
                      <span>{evt.venue}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Users size={13} className="text-[#CC785C]" />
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
                      className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl border border-[#E6DFD8] text-xs font-mono text-[#141413] hover:border-black transition-colors text-center"
                    >
                      <ExternalLink size={12} />
                      <span>Intake Page</span>
                    </a>

                    <a
                      href={checkinUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl border border-[#CC785C]/30 bg-[#CC785C]/10 text-xs font-mono text-[#CC785C] hover:bg-[#CC785C]/20 transition-colors text-center"
                    >
                      <QrCode size={12} />
                      <span>Gate Scanner</span>
                    </a>
                  </div>

                  <Button
                    type="button"
                    onClick={() => onSelectEvent(evt)}
                    className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-xs font-medium uppercase tracking-wider text-white bg-[#141413] hover:bg-[#252320] shadow-xs cursor-pointer"
                  >
                    <span>Manage Attendees & Passes ({evtRegs.length})</span>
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
