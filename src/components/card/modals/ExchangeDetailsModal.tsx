import React, { useState } from 'react';
import { X, Send, CheckCircle2, User, Mail, Phone, Building2, MessageSquare, Loader2 } from 'lucide-react';
import { CardLeadForm, Employee } from '../../../types';
import { dataStore } from '../../../lib/store';
import { ThemeConfig } from '../../../utils/themes';
import Button from '../../common/Button';
import { accentInk } from '../../../utils/accent';
import { isNetworkError, queueLead } from '../../../utils/lead-queue';

interface ExchangeDetailsModalProps {
  employee: Employee;
  isOpen: boolean;
  onClose: () => void;
  theme: ThemeConfig;
  onSuccess: (message: string) => void;
  isPreview?: boolean;
  /** The running campaign's form: custom fields. */
  leadForm?: CardLeadForm | null;
  /** Lead capture mode: the form must be completed to see the card, so it cannot be dismissed. */
  gate?: boolean;
}

export const ExchangeDetailsModal: React.FC<ExchangeDetailsModalProps> = ({
  employee,
  isOpen,
  onClose,
  theme,
  onSuccess,
  isPreview = false,
  leadForm = null,
  gate = false,
}) => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [company, setCompany] = useState('');
  const [note, setNote] = useState('');
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [queued, setQueued] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Please provide your name.');
      return;
    }
    if (!email.trim() && !phone.trim()) {
      setError('Please provide either an email address or a phone number.');
      return;
    }
    if (email.trim() && !email.includes('@')) {
      setError('Please provide a valid email address.');
      return;
    }

    const missing = (leadForm?.fields || []).find(field => field.required && !(answers[field.id] || '').trim());
    if (missing) {
      setError(`Please answer: ${missing.label}`);
      return;
    }

    setError(null);
    setSubmitting(true);

    try {
      let savedOffline = false;
      if (!isPreview) {
        const payload = {
          employee_id: employee.id,
          name: name.trim(),
          email: email.trim(),
          phone: phone.trim(),
          company: company.trim(),
          note: note.trim(),
          answers: Object.fromEntries((leadForm?.fields || []).map(field => [field.id, (answers[field.id] || '').trim()]).filter(([, value]) => value)),
        };
        try {
          await dataStore.exchangeContact(employee.id, payload);
        } catch (sendError) {
          // No signal (common at events): keep it on this device and send it when the connection is back.
          if (!isNetworkError(sendError)) throw sendError;
          queueLead(localStorage, employee.id, payload);
          savedOffline = true;
        }
      }
      setQueued(savedOffline);
      setSubmitted(true);
      onSuccess(isPreview ? 'Preview complete — no details were sent.' : savedOffline ? 'Saved. It will be sent when you are back online.' : `Sent your details to ${employee.full_name}!`);
      setTimeout(() => {
        setSubmitted(false);
        setName('');
        setEmail('');
        setPhone('');
        setCompany('');
        setNote('');
        setAnswers({});
        onClose();
      }, 2800);
    } catch (err) {
      console.error('Failed to submit exchange details:', err);
      setError(err instanceof Error ? err.message : 'Something went wrong. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className={`fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 backdrop-blur-sm animate-fade-in ${gate ? 'bg-black/90' : 'bg-black/60'}`} role="dialog" aria-modal="true" aria-label="Contact details form">
      <div
        className={`w-full max-w-md rounded-t-3xl sm:rounded-2xl p-6 sm:p-7 shadow-2xl relative border ${
          theme.isDark
            ? 'bg-[#181715] text-surface border-[#2E2B26]'
            : 'bg-white text-ink border-hairline'
        } max-h-[92vh] overflow-y-auto`}
      >
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-black/5 dark:border-white/10">
          <div>
            <span className="text-[10px] font-mono tracking-widest uppercase text-steel block">
              2-Way Contact Exchange
            </span>
            <h3 className="font-sans text-lg font-normal mt-0.5">
              Connect with {(employee.full_name ?? '').split(' ')[0]}
            </h3>
          </div>
          {!gate && <Button variant="ghost"
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full flex items-center justify-center text-steel hover:text-black dark:hover:text-white transition-colors bg-black/5 dark:bg-white/5"
            aria-label="Close modal"
          >
            <X size={16} />
          </Button>}
        </div>

        {submitted ? (
          <div className="py-10 flex flex-col items-center justify-center text-center animate-fade-in">
            <div className="w-14 h-14 rounded-full bg-emerald-500/10 text-emerald-500 flex items-center justify-center mb-3">
              <CheckCircle2 size={32} />
            </div>
            <h4 className="font-sans text-lg text-emerald-600 dark:text-emerald-400 font-medium">
              {isPreview ? 'Preview complete' : queued ? 'Saved for sending' : 'Details exchanged!'}
            </h4>
            <p className="text-xs text-steel mt-1 max-w-xs mb-4">
              {isPreview ? 'No details were sent or stored in this preview.' : queued ? 'You appear to be offline. Your details are saved on this device and will be sent automatically when you are back online.' : `Your contact details have been shared with ${employee.full_name}.`}
            </p>
            <Button
              type="button"
              onClick={() => {
                setSubmitted(false);
                setName('');
                setEmail('');
                setPhone('');
                setCompany('');
                setNote('');
                setAnswers({});
                onClose();
              }}
              className="px-6 py-2 rounded-full text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white"
            >
              Done
            </Button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-5 space-y-3.5">
            <p className="text-xs text-steel leading-relaxed">
              {gate ? `Share your details to view ${employee.full_name}'s card.` : 'Drop your details below to exchange cards.'} Your info goes directly to {employee.full_name}&apos;s contact inbox.
            </p>

            {error && (
              <div className="p-2.5 rounded-lg bg-red-500/10 border border-red-500/20 text-red-500 text-xs font-mono">
                {error}
              </div>
            )}

            <div>
              <label htmlFor="lead-1" className="text-[10px] font-mono uppercase tracking-wider text-steel block mb-1">
                Your Name <span className="text-red-400">*</span>
              </label>
              <div className="relative">
                <User size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-steel" />
                <input id="lead-1"
                  type="text"
                  required
                  placeholder="e.g. Alex Morgan"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className={`w-full text-xs pl-8 pr-3 py-2.5 rounded-xl border focus:outline-none transition-all ${
                    theme.isDark
                      ? 'bg-[#22201D] border-[#33302A] text-white focus:border-brand-blue'
                      : 'bg-surface border-hairline text-black focus:border-ink'
                  }`}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="lead-2" className="text-[10px] font-mono uppercase tracking-wider text-steel block mb-1">
                  Email <span className="text-[10px] text-slate font-normal">(or Phone)</span>
                </label>
                <div className="relative">
                  <Mail size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-steel" />
                  <input id="lead-2"
                    type="email"
                    placeholder="alex@domain.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className={`w-full text-xs pl-8 pr-3 py-2.5 rounded-xl border focus:outline-none transition-all ${
                      theme.isDark
                        ? 'bg-[#22201D] border-[#33302A] text-white focus:border-brand-blue'
                        : 'bg-surface border-hairline text-black focus:border-ink'
                    }`}
                  />
                </div>
              </div>

              <div>
                <label htmlFor="lead-3" className="text-[10px] font-mono uppercase tracking-wider text-steel block mb-1">
                  Phone <span className="text-[10px] text-slate font-normal">(or Email)</span>
                </label>
                <div className="relative">
                  <Phone size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-steel" />
                  <input id="lead-3"
                    type="tel"
                    placeholder="+1 (555) 000-0000"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className={`w-full text-xs pl-8 pr-3 py-2.5 rounded-xl border focus:outline-none transition-all ${
                      theme.isDark
                        ? 'bg-[#22201D] border-[#33302A] text-white focus:border-brand-blue'
                        : 'bg-surface border-hairline text-black focus:border-ink'
                    }`}
                  />
                </div>
              </div>
            </div>

            <div>
              <label htmlFor="lead-4" className="text-[10px] font-mono uppercase tracking-wider text-steel block mb-1">
                Company or Project (Optional)
              </label>
              <div className="relative">
                <Building2 size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-steel" />
                <input id="lead-4"
                  type="text"
                  placeholder="e.g. Acme AI, Stealth Startup"
                  value={company}
                  onChange={(e) => setCompany(e.target.value)}
                  className={`w-full text-xs pl-8 pr-3 py-2.5 rounded-xl border focus:outline-none transition-all ${
                    theme.isDark
                      ? 'bg-[#22201D] border-[#33302A] text-white focus:border-brand-blue'
                      : 'bg-surface border-hairline text-black focus:border-ink'
                  }`}
                />
              </div>
            </div>

            <div>
              <label htmlFor="lead-5" className="text-[10px] font-mono uppercase tracking-wider text-steel block mb-1">
                Note or Event Context (Optional)
              </label>
              <div className="relative">
                <MessageSquare size={14} className="absolute left-3 top-3 text-steel" />
                <textarea id="lead-5"
                  rows={2}
                  placeholder="Met at keynote session, interested in partnership..."
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  className={`w-full text-xs pl-8 pr-3 py-2 rounded-xl border focus:outline-none resize-none transition-all ${
                    theme.isDark
                      ? 'bg-[#22201D] border-[#33302A] text-white focus:border-brand-blue'
                      : 'bg-surface border-hairline text-black focus:border-ink'
                  }`}
                />
              </div>
            </div>

            {(leadForm?.fields || []).map(field => {
              const inputClass = `w-full text-xs px-3 py-2.5 rounded-xl border focus:outline-none transition-all ${
                theme.isDark
                  ? 'bg-[#22201D] border-[#33302A] text-white focus:border-brand-blue'
                  : 'bg-surface border-hairline text-black focus:border-ink'
              }`;
              return (
                <div key={field.id}>
                  <label htmlFor={`lead-${field.id}`} className="text-[10px] font-mono uppercase tracking-wider text-steel block mb-1">
                    {field.label}{field.required ? <span className="text-red-500"> *</span> : ' (Optional)'}
                  </label>
                  {field.type === 'choice' ? (
                    <select id={`lead-${field.id}`} value={answers[field.id] || ''} onChange={(e) => setAnswers(prev => ({ ...prev, [field.id]: e.target.value }))} className={inputClass} required={field.required}>
                      <option value="">Choose one</option>
                      {field.options.map(option => <option key={option} value={option}>{option}</option>)}
                    </select>
                  ) : field.type === 'longtext' ? (
                    <textarea id={`lead-${field.id}`} rows={2} maxLength={500} value={answers[field.id] || ''} onChange={(e) => setAnswers(prev => ({ ...prev, [field.id]: e.target.value }))} className={`${inputClass} resize-none`} required={field.required} />
                  ) : (
                    <input id={`lead-${field.id}`} type="text" maxLength={500} value={answers[field.id] || ''} onChange={(e) => setAnswers(prev => ({ ...prev, [field.id]: e.target.value }))} className={inputClass} required={field.required} />
                  )}
                </div>
              );
            })}

            <div className="pt-2">
              <Button
                type="submit"
                disabled={submitting}
                className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-xs font-medium uppercase tracking-wider transition-all shadow-md disabled:opacity-50"
                style={{
                  backgroundColor: theme.accent,
                  color: accentInk(theme.accent),
                }}
              >
                {submitting ? (
                  <>
                    <Loader2 size={14} className="animate-spin" />
                    Sending Details...
                  </>
                ) : (
                  <>
                    <Send size={13} />
                    Exchange Information
                  </>
                )}
              </Button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
