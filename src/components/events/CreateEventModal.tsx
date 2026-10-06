import React, { useState, useEffect } from 'react';
import { X, AlertCircle, Plus, Trash2 } from 'lucide-react';
import { EventItem, EventTicketType } from '../../types';
import Button from '../common/Button';
import { useDialogFocus } from '../../hooks/useDialogFocus';

interface CreateEventModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreate: (eventData: Omit<EventItem, 'id' | 'created_at'>) => Promise<void> | void;
}

const DEFAULT_TICKET_TYPES: EventTicketType[] = [
  { id: 'tier-default', name: 'General Admission', price_label: 'Free' },
];

export const CreateEventModal: React.FC<CreateEventModalProps> = ({
  isOpen,
  onClose,
  onCreate,
}) => {
  const dialogRef = useDialogFocus(isOpen, onClose);
  const [name, setName] = useState('');
  const [date, setDate] = useState('');
  const [venue, setVenue] = useState('');
  const [description, setDescription] = useState('');
  const [expectedAttendees, setExpectedAttendees] = useState(0);
  const [ticketTypes, setTicketTypes] = useState<EventTicketType[]>(DEFAULT_TICKET_TYPES);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) {
      setError('');
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleAddTicketType = () => {
    setTicketTypes((prev) => [
      ...prev,
      {
        id: `tier-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: '',
        price_label: '',
      },
    ]);
  };

  const handleRemoveTicketType = (id: string) => {
    setTicketTypes((prev) => prev.filter((t) => t.id !== id));
  };

  const handleUpdateTicketType = (
    index: number,
    field: 'name' | 'price_label',
    value: string
  ) => {
    setTicketTypes((prev) => {
      const next = [...prev];
      next[index] = { ...next[index], [field]: value };
      return next;
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || submitting) return;

    setError('');
    setSubmitting(true);

    try {
      const slug = name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)+/g, '');

      const validTicketTypes = ticketTypes
        .map((t) => ({ ...t, name: t.name.trim() }))
        .filter((t) => t.name.length > 0);

      const finalTicketTypes =
        validTicketTypes.length > 0 ? validTicketTypes : DEFAULT_TICKET_TYPES;

      await onCreate({
        name: name.trim(),
        slug: slug || `event-${Date.now()}`,
        date,
        venue,
        description,
        expected_attendees: expectedAttendees,
        ticket_types: finalTicketTypes,
      });

      // Clear form on success and close
      setName('');
      setDate('');
      setVenue('');
      setDescription('');
      setExpectedAttendees(0);
      setTicketTypes(DEFAULT_TICKET_TYPES);
      setError('');
      onClose();
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : 'Failed to create event. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-sm animate-fade-in font-sans">
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="create-event-title"
        className="w-full max-w-xl bg-white border border-hairline rounded-3xl shadow-2xl flex flex-col overflow-hidden max-h-[92vh]"
      >
        {/* Header */}
        <div className="shrink-0 p-6 border-b border-hairline flex items-center justify-between bg-surface">
          <div>
            <span className="text-[10px] font-mono tracking-widest uppercase text-brand-blue">
              Event Creator Wizard
            </span>
            <h2 id="create-event-title" className="font-sans text-2xl font-normal text-ink mt-0.5">
              Create New Event & Digital Passes
            </h2>
          </div>
          <Button
            variant="ghost"
            type="button"
            onClick={onClose}
            disabled={submitting}
            aria-label="Close dialog"
            className="w-9 h-9 rounded-full bg-black/5 flex items-center justify-center text-steel hover:text-black transition-colors"
          >
            <X size={17} />
          </Button>
        </div>

        {/* Form Body & Fixed Footer */}
        <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0">
          <div className="flex-1 overflow-y-auto p-6 sm:p-7 space-y-4">
            {error && (
              <div
                role="alert"
                className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-start gap-2.5"
              >
                <AlertCircle size={16} className="shrink-0 mt-0.5 text-red-600" />
                <span className="leading-relaxed">{error}</span>
              </div>
            )}

            <div>
              <label htmlFor="event-name" className="text-[10px] font-mono uppercase tracking-wider text-steel block mb-1">
                Event Name *
              </label>
              <input
                id="event-name"
                type="text"
                required
                disabled={submitting}
                placeholder="e.g. Global Tech Summit 2026"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full text-xs sm:text-sm p-3 rounded-xl border border-hairline focus:outline-none focus:border-brand-blue"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="event-date" className="text-[10px] font-mono uppercase tracking-wider text-steel block mb-1">
                  Event Dates *
                </label>
                <input
                  id="event-date"
                  type="text"
                  required
                  disabled={submitting}
                  placeholder="e.g. Oct 14–16, 2026"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full text-xs p-2.5 rounded-xl border border-hairline focus:outline-none focus:border-brand-blue"
                />
              </div>

              <div>
                <label htmlFor="expected-attendees" className="text-[10px] font-mono uppercase tracking-wider text-steel block mb-1">
                  Expected Attendees
                </label>
                <input
                  id="expected-attendees"
                  type="number"
                  min="0"
                  disabled={submitting}
                  value={expectedAttendees}
                  onChange={(e) => setExpectedAttendees(Number(e.target.value))}
                  className="w-full text-xs p-2.5 rounded-xl border border-hairline focus:outline-none focus:border-brand-blue"
                />
              </div>
            </div>

            <div>
              <label htmlFor="event-venue" className="text-[10px] font-mono uppercase tracking-wider text-steel block mb-1">
                Venue Location *
              </label>
              <input
                id="event-venue"
                type="text"
                required
                disabled={submitting}
                placeholder="e.g. Moscone Center, San Francisco / Online"
                value={venue}
                onChange={(e) => setVenue(e.target.value)}
                className="w-full text-xs p-2.5 rounded-xl border border-hairline focus:outline-none focus:border-brand-blue"
              />
            </div>

            <div>
              <label htmlFor="event-description" className="text-[10px] font-mono uppercase tracking-wider text-steel block mb-1">
                Short Description / Overview
              </label>
              <textarea
                id="event-description"
                rows={3}
                disabled={submitting}
                placeholder="Brief summary of event sessions, networking, and pass access..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full text-xs p-2.5 rounded-xl border border-hairline focus:outline-none focus:border-brand-blue resize-none"
              />
            </div>

            {/* Ticket Tiers */}
            <div className="pt-2">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[10px] font-mono uppercase tracking-wider text-steel block">
                  Ticket Tiers & Pass Types
                </span>
                <button
                  type="button"
                  onClick={handleAddTicketType}
                  disabled={submitting}
                  className="text-[11px] font-medium text-brand-blue hover:underline flex items-center gap-1 cursor-pointer"
                >
                  <Plus size={13} />
                  Add tier
                </button>
              </div>

              <div className="space-y-2">
                {ticketTypes.map((t, i) => (
                  <div key={t.id} className="flex items-center gap-2">
                    <input
                      type="text"
                      disabled={submitting}
                      placeholder="Tier Name (e.g. VIP, General)"
                      aria-label={`Tier ${i + 1} Name`}
                      value={t.name}
                      onChange={(e) => handleUpdateTicketType(i, 'name', e.target.value)}
                      className="flex-1 text-xs p-2 rounded-lg border border-hairline bg-surface focus:outline-none focus:border-brand-blue"
                    />
                    <input
                      type="text"
                      disabled={submitting}
                      value={t.price_label || ''}
                      placeholder="Access / Price (e.g. Free, $50)"
                      aria-label={`Tier ${i + 1} Access Label`}
                      onChange={(e) => handleUpdateTicketType(i, 'price_label', e.target.value)}
                      className="w-36 text-xs p-2 rounded-lg border border-hairline bg-surface focus:outline-none focus:border-brand-blue"
                    />
                    {ticketTypes.length > 1 && (
                      <button
                        type="button"
                        disabled={submitting}
                        onClick={() => handleRemoveTicketType(t.id)}
                        aria-label={`Remove ${t.name || `tier ${i + 1}`}`}
                        className="p-1.5 rounded-md text-steel hover:text-red-600 transition-colors"
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Fixed Footer */}
          <footer className="shrink-0 px-6 py-4 border-t border-hairline bg-surface flex items-center justify-between gap-3">
            <p className="text-xs text-slate hidden sm:block">
              Events and passes are created in your active workspace.
            </p>
            <div className="flex items-center gap-2 ml-auto">
              <Button
                variant="ghost"
                type="button"
                onClick={onClose}
                disabled={submitting}
                className="px-4 py-2.5 rounded-xl border border-hairline text-xs font-mono"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                variant="primary"
                disabled={submitting || !name.trim()}
                className="px-5 py-2.5 rounded-xl bg-ink text-white text-xs font-semibold uppercase tracking-wider shadow-sm hover:bg-charcoal transition-colors disabled:opacity-50"
              >
                {submitting ? 'Creating Event...' : 'Create & Publish Event'}
              </Button>
            </div>
          </footer>
        </form>
      </div>
    </div>
  );
};
