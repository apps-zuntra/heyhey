import React, { useState } from 'react';
import { X } from 'lucide-react';
import { EventItem, EventTicketType } from '../../types';
import Button from '../common/Button';

interface CreateEventModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreate: (eventData: Omit<EventItem, 'id' | 'created_at'>) => void;
}

export const CreateEventModal: React.FC<CreateEventModalProps> = ({
  isOpen,
  onClose,
  onCreate,
}) => {
  const [name, setName] = useState('');
  const [date, setDate] = useState('');
  const [venue, setVenue] = useState('');
  const [description, setDescription] = useState('');
  const [expectedAttendees, setExpectedAttendees] = useState(0);
  const [ticketTypes, setTicketTypes] = useState<EventTicketType[]>([]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    const slug = name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)+/g, '');

    onCreate({
      name: name.trim(),
      slug: slug || `event-${Date.now()}`,
      date,
      venue,
      description,
      expected_attendees: expectedAttendees,
      ticket_types: ticketTypes,
    });

    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-sm animate-fade-in font-sans">
      <div className="w-full max-w-xl bg-white border border-hairline rounded-3xl shadow-2xl flex flex-col overflow-hidden max-h-[92vh]">
        {/* Header */}
        <div className="p-6 border-b border-hairline flex items-center justify-between bg-surface">
          <div>
            <span className="text-[10px] font-mono tracking-widest uppercase text-brand-blue">
              Event Creator Wizard
            </span>
            <h2 className="font-sans text-2xl font-normal text-ink mt-0.5">
              Create New Event & Digital Passes
            </h2>
          </div>
          <Button variant="ghost"
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-black/5 flex items-center justify-center text-steel hover:text-black transition-colors"
          >
            <X size={17} />
          </Button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 sm:p-7 space-y-4">
          <div>
            <label className="text-[10px] font-mono uppercase tracking-wider text-steel block mb-1">
              Event Name *
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Global Tech Summit 2026"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full text-xs sm:text-sm p-3 rounded-xl border border-hairline focus:outline-none focus:border-brand-blue"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-[10px] font-mono uppercase tracking-wider text-steel block mb-1">
                Event Dates *
              </label>
              <input
                type="text"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full text-xs p-2.5 rounded-xl border border-hairline focus:outline-none focus:border-brand-blue"
              />
            </div>

            <div>
              <label className="text-[10px] font-mono uppercase tracking-wider text-steel block mb-1">
                Expected Attendees
              </label>
              <input
                type="number"
                value={expectedAttendees}
                onChange={(e) => setExpectedAttendees(Number(e.target.value))}
                className="w-full text-xs p-2.5 rounded-xl border border-hairline focus:outline-none focus:border-brand-blue"
              />
            </div>
          </div>

          <div>
            <label className="text-[10px] font-mono uppercase tracking-wider text-steel block mb-1">
              Venue Location *
            </label>
            <input
              type="text"
              required
              value={venue}
              onChange={(e) => setVenue(e.target.value)}
              className="w-full text-xs p-2.5 rounded-xl border border-hairline focus:outline-none focus:border-brand-blue"
            />
          </div>

          <div>
            <label className="text-[10px] font-mono uppercase tracking-wider text-steel block mb-1">
              Short Description / Overview
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full text-xs p-2.5 rounded-xl border border-hairline focus:outline-none focus:border-brand-blue resize-none"
            />
          </div>

          {/* Ticket Tiers */}
          <div>
            <span className="text-[10px] font-mono uppercase tracking-wider text-steel block mb-2">
              Ticket Tiers & Pass Types
            </span>
            <div className="space-y-2">
              {ticketTypes.map((t, i) => (
                <div key={t.id} className="flex items-center gap-2">
                  <input
                    type="text"
                    value={t.name}
                    onChange={(e) => {
                      const updated = [...ticketTypes];
                      updated[i].name = e.target.value;
                      setTicketTypes(updated);
                    }}
                    className="flex-1 text-xs p-2 rounded-lg border border-hairline bg-surface"
                  />
                  <input
                    type="text"
                    value={t.price_label || ''}
                    placeholder="Access label"
                    onChange={(e) => {
                      const updated = [...ticketTypes];
                      updated[i].price_label = e.target.value;
                      setTicketTypes(updated);
                    }}
                    className="w-32 text-xs p-2 rounded-lg border border-hairline bg-surface"
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="pt-4 border-t border-hairline flex items-center justify-end gap-2">
            <Button variant="ghost"
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl border border-hairline text-xs font-mono"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-ink text-white text-xs font-semibold uppercase tracking-wider shadow-sm hover:bg-charcoal"
            >
              Create & Publish Event
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};
