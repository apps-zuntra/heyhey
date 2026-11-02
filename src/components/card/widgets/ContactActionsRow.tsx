import React from 'react';
import { Phone, Mail, MessageSquare, Calendar, Globe, ExternalLink } from 'lucide-react';
import { Employee, CompanySettings } from '../../../types';
import { ThemeConfig } from '../../../utils/themes';
import { dataStore } from '../../../lib/store';
import { safeWebUrl } from '../../../utils/presentation';

const LinkedinIcon = () => (
  <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24">
    <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z"/>
  </svg>
);

interface ContactActionsRowProps {
  employee: Employee;
  company: CompanySettings | null;
  theme: ThemeConfig;
  variant?: 'circles' | 'rows';
  isPreview?: boolean;
}

export const ContactActionsRow: React.FC<ContactActionsRowProps> = ({
  employee,
  theme,
  variant = 'circles',
  isPreview = false,
}) => {
  const vis = employee.channel_visibility || {};
  const isDark = theme.isDark;

  const logClick = (type: 'email' | 'phone' | 'linkedin' | 'website' | 'calendar') => {
    if (isPreview) return;
    const map = {
      email: 'email_click',
      phone: 'phone_click',
      linkedin: 'linkedin_click',
      website: 'website_click',
      calendar: 'calendar_click',
    } as const;
    dataStore.logEvent(employee.id, map[type]);
  };

  const cleanPhone = (employee.phone || '').replace(/\s+/g, '');
  const cleanWa = (employee.whatsapp_number || employee.phone || '').replace(/\D/g, '');
  const waUrl = cleanWa
    ? `https://wa.me/${cleanWa}?text=${encodeURIComponent(`Hi ${employee.full_name}, I just viewed your digital card!`)}`
    : '';

  const channels = [
    {
      id: 'phone',
      visible: vis.phone !== false && !!employee.phone,
      icon: <Phone size={14} />,
      label: 'Call',
      value: employee.phone,
      href: `tel:${cleanPhone}`,
      onClick: () => logClick('phone'),
    },
    {
      id: 'email',
      visible: vis.email !== false && !!employee.email,
      icon: <Mail size={14} />,
      label: 'Email',
      value: employee.email,
      href: `mailto:${employee.email}`,
      onClick: () => logClick('email'),
    },
    {
      id: 'whatsapp',
      visible: vis.whatsapp !== false && !!(employee.whatsapp_number || employee.phone),
      icon: <MessageSquare size={14} />,
      label: 'WhatsApp',
      value: employee.whatsapp_number || employee.phone,
      href: waUrl,
      onClick: () => logClick('phone'),
    },
    {
      id: 'calendar',
      visible: vis.calendar !== false && !!employee.calendar_url && !!safeWebUrl(employee.calendar_url),
      icon: <Calendar size={14} />,
      label: 'Book Call',
      value: 'Schedule 15 mins',
      href: safeWebUrl(employee.calendar_url),
      target: '_blank',
      onClick: () => logClick('calendar'),
    },
    {
      id: 'linkedin',
      visible: vis.linkedin !== false && !!employee.linkedin_url && !!safeWebUrl(employee.linkedin_url),
      icon: <LinkedinIcon />,
      label: 'LinkedIn',
      value: 'Connect on LinkedIn',
      href: safeWebUrl(employee.linkedin_url),
      target: '_blank',
      onClick: () => logClick('linkedin'),
    },
    {
      id: 'website',
      visible: vis.website !== false && !!employee.website_url && !!safeWebUrl(employee.website_url),
      icon: <Globe size={14} />,
      label: 'Website',
      value: employee.website_url ? employee.website_url.replace(/^https?:\/\//, '') : '',
      href: safeWebUrl(employee.website_url),
      target: '_blank',
      onClick: () => logClick('website'),
    },
  ].filter(c => c.visible);

  if (channels.length === 0) return null;

  if (variant === 'circles') {
    return (
      <div className="flex items-center justify-center gap-2.5 flex-wrap">
        {channels.map((c) => (
          <a
            key={c.id}
            href={c.href}
            target={c.target}
            rel={c.target ? 'noopener noreferrer' : undefined}
            onClick={c.onClick}
            title={c.label}
            className={`w-10 h-10 rounded-full flex items-center justify-center border transition-all active:scale-95 ${
              isDark
                ? 'bg-[#22201D] border-[#33302A] text-surface hover:border-steel'
                : 'bg-white border-hairline text-ink hover:border-ink shadow-xs'
            }`}
          >
            {c.icon}
          </a>
        ))}
      </div>
    );
  }

  // Row variant
  return (
    <div className="space-y-2">
      {channels.map((c) => (
        <a
          key={c.id}
          href={c.href}
          target={c.target}
          rel={c.target ? 'noopener noreferrer' : undefined}
          onClick={c.onClick}
          className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl border text-xs transition-all active:scale-[0.99] ${
            isDark
              ? 'bg-[#22201D] border-[#33302A] text-surface hover:border-steel'
              : 'bg-white border-hairline text-ink hover:border-ink shadow-xs'
          }`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <span className={`${isDark ? 'text-[#b4b0a5]' : 'text-slate'} flex-shrink-0`}>{c.icon}</span>
            <div className="truncate">
              <span className={`text-[10px] uppercase font-mono tracking-wider ${isDark ? 'text-[#b4b0a5]' : 'text-slate'} block leading-none mb-0.5`}>
                {c.label}
              </span>
              <span className="font-normal truncate block text-xs">
                {c.value}
              </span>
            </div>
          </div>
          <ExternalLink size={12} className={`${isDark ? 'text-[#b4b0a5]' : 'text-slate'} flex-shrink-0 ml-2`} />
        </a>
      ))}
    </div>
  );
};
