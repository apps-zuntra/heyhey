import { useState } from 'react';
import { ArrowLeft, Copy, Mail, Phone, Building2 } from 'lucide-react';
import type { LeadContact } from '../../types';
import Button from '../common/Button';

interface ContactDetailProps {
  contact: LeadContact;
  onBack: () => void;
}

export function ContactDetail({ contact, onBack }: ContactDetailProps) {
  const [message, setMessage] = useState('');

  const fields = [
    { icon: Mail, label: 'Email', value: contact.email },
    { icon: Phone, label: 'Phone', value: contact.phone },
    { icon: Building2, label: 'Company', value: contact.company },
  ];

  const handleCopy = async (label: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setMessage(`${label} copied to clipboard.`);
    } catch {
      setMessage('Could not copy automatically. Please select the text.');
    }
  };

  return (
    <div className="max-w-3xl space-y-6">
      <Button variant="ghost" onClick={onBack}>
        <ArrowLeft size={16} /> All contacts
      </Button>

      <header>
        <p className="eyebrow">Captured contact</p>
        <h1 className="text-3xl mt-2 font-normal text-ink">{contact.name || 'New connection'}</h1>
        <p className="text-sm text-slate mt-2">
          Received by {contact.employee_name || 'your card'} ·{' '}
          {new Date(contact.created_at).toLocaleString()}
        </p>
      </header>

      <section className="card space-y-5">
        <div className="space-y-4">
          {fields.map((field) => (
            <div key={field.label} className="flex items-center gap-3">
              <field.icon size={18} className="text-steel shrink-0" />
              <div className="min-w-0 flex-1">
                <p className="text-xs text-slate">{field.label}</p>
                <p className="text-sm break-all mt-0.5 text-ink font-mono">
                  {field.value || 'Not provided'}
                </p>
              </div>
              {field.value && (
                <Button
                  variant="icon"
                  aria-label={`Copy ${field.label}`}
                  onClick={() => handleCopy(field.label, field.value ?? '')}
                >
                  <Copy size={16} />
                </Button>
              )}
            </div>
          ))}
        </div>

        {contact.note && (
          <div className="border-t border-hairline pt-5">
            <h2 className="text-sm font-medium mb-3 text-ink">Their message</h2>
            <blockquote className="border-l-2 border-brand-blue/30 pl-3 py-1.5 text-xs text-slate italic bg-surface/50 rounded-r-lg leading-relaxed">
              {contact.note}
            </blockquote>
          </div>
        )}

        {message && (
          <p role="status" className="text-sm text-slate">
            {message}
          </p>
        )}
      </section>
    </div>
  );
}
