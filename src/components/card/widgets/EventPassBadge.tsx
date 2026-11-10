import React, { useState } from 'react';
import { Ticket, Calendar, MapPin, ExternalLink, Copy, Check, Sparkles } from 'lucide-react';
import { EventPassDetails } from '../../../types';
import { ThemeConfig } from '../../../utils/themes';
import { safeWebUrl } from '../../../utils/presentation';
import Button from '../../common/Button';
import { accentOnSurface } from '../../../utils/accent';

interface EventPassBadgeProps {
  details?: EventPassDetails;
  theme: ThemeConfig;
  onToast?: (msg: string) => void;
}

export const EventPassBadge: React.FC<EventPassBadgeProps> = ({
  details,
  theme,
  onToast,
}) => {
  const [copiedCode, setCopiedCode] = useState(false);

  if (!details || (!details.event_name && !details.pass_role)) {
    return null;
  }

  const handleCopyTicket = async () => {
    if (!details.ticket_code) return;
    try {
      await navigator.clipboard.writeText(details.ticket_code);
      setCopiedCode(true);
      if (onToast) onToast('Pass code copied');
      setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      if (onToast) onToast('Unable to copy');
    }
  };

  const isDark = theme.isDark;
  const accentForeground = accentOnSurface(theme.accent, isDark ? '#1d1b18' : '#ffffff', 4.8);

  return (
    <div
      className={`rounded-2xl p-4 border relative overflow-hidden transition-all ${
        isDark
          ? 'bg-[#1D1B18] border-[#33302A]'
          : 'bg-surface border-hairline'
      }`}
    >
      {/* Decorative pass badge watermark */}
      <div
        className="absolute -right-4 -bottom-4 w-24 h-24 rounded-full opacity-5 pointer-events-none"
        style={{ backgroundColor: theme.accent }}
      />

      {/* Role Ribbon & Ticket Code */}
      <div className="flex items-center justify-between gap-2 mb-3">
        <span
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-mono uppercase tracking-widest font-semibold border shadow-xs"
          style={{
            backgroundColor: `${theme.accent}15`,
            borderColor: `${theme.accent}40`,
            color: accentForeground,
          }}
        >
          <Sparkles size={11} />
          {details.pass_role || 'Attendee Pass'}
        </span>

        {details.ticket_code && (
          <Button variant="ghost"
            type="button"
            onClick={handleCopyTicket}
            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-mono border transition-all ${
              copiedCode
                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-500'
                : isDark
                ? 'bg-[#22201D] border-[#33302A] text-steel hover:text-white'
                : 'bg-white border-hairline text-steel hover:text-black'
            }`}
            title="Click to copy ticket code"
          >
            <Ticket size={11} />
            <span>{details.ticket_code}</span>
            {copiedCode ? <Check size={10} /> : <Copy size={10} />}
          </Button>
        )}
      </div>

      {/* Event Title */}
      {details.event_name && (
        <h4 className="font-sans text-base font-normal tracking-tight mb-2">
          {details.event_name}
        </h4>
      )}

      {/* Event Details Grid */}
      <div className="space-y-1.5 text-xs text-steel font-sans">
        {details.event_dates && (
          <div className="flex items-center gap-2">
            <Calendar size={13} className="text-steel flex-shrink-0" />
            <span>{details.event_dates}</span>
          </div>
        )}

        {details.venue && (
          <div className="flex items-center gap-2">
            <MapPin size={13} className="text-steel flex-shrink-0" />
            <span className="truncate">{details.venue}</span>
          </div>
        )}
      </div>

      {/* Schedule / Slides Link */}
      {safeWebUrl(details.schedule_url) && (
        <div className="mt-3 pt-3 border-t border-black/5 dark:border-white/5 flex items-center justify-between">
          <span className="text-[10px] font-mono uppercase tracking-wider text-steel">
            Event Agenda & Slides
          </span>
          <a
            href={safeWebUrl(details.schedule_url)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-xs font-mono font-medium hover:underline"
            style={{ color: accentForeground }}
          >
            <span>View Schedule</span>
            <ExternalLink size={11} />
          </a>
        </div>
      )}
    </div>
  );
};
