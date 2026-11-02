import React from 'react';
import { Calendar, Share2, Mail, Phone, ExternalLink } from 'lucide-react';
import { Employee, CompanySettings } from '../../../types';
import { CardShell } from '../CardShell';
import { dataStore } from '../../../lib/store';
import { resolveCardCompanyName, safeWebUrl, safeMailtoUrl, safeTelUrl } from '../../../utils/presentation';
import Button from '../../common/Button';
import { CardBrandLogo } from './CardBrandLogo';

interface ExecutiveCardProps {
  employee: Employee;
  company: CompanySettings | null;
  theme: string;
  qrDataUrl: string;
  isPreview?: boolean;
}

export const ExecutiveCard: React.FC<ExecutiveCardProps> = ({
  employee,
  company,
  theme,
  qrDataUrl,
  isPreview = false,
}) => {
  const initials = (employee.full_name ?? '')
    .split(' ')
    .filter(Boolean)
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  const handleShare = async (showToast: (msg: string) => void) => {
    const cardUrl = `${window.location.origin}/card/${employee.slug}`;
    if (!isPreview) dataStore.logEvent(employee.id, 'share');
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share({ title: employee.full_name, url: cardUrl });
        showToast('Shared');
        return;
      } catch (err: unknown) {
        if ((err as Error)?.name === 'AbortError') return;
      }
    }
    try {
      await navigator.clipboard.writeText(cardUrl);
      showToast('Link copied');
    } catch {
      showToast('Unable to copy');
    }
  };

  return (
    <CardShell
      employee={employee}
      company={company}
      themeName={theme || 'obsidian'}
      qrDataUrl={qrDataUrl}
      isPreview={isPreview}
      hasAuroraBackground={false}
      primaryActionLabel="Book Conversation"
      secondaryActionLabel="Save Contact"
    >
      {({ showToast }) => (
        <div className="product-card card-base">
          <div className="p-7 sm:p-8 space-y-6">
          {/* Top Wordmark & Share */}
          <div className="flex items-center justify-between">
            <CardBrandLogo company={company} label={resolveCardCompanyName(employee, company)} />
            <Button variant="ghost"
              type="button"
              onClick={() => handleShare(showToast)}
              className="w-8 h-8 rounded-lg border border-white/10 flex items-center justify-center text-[#b4b0a5] hover:text-white transition-colors"
            >
              <Share2 size={13} />
            </Button>
          </div>

          {/* Name & Title (Editorial Serif Typography) */}
          <div className="space-y-1.5 pt-2">
            <h1 className="font-sans text-3xl sm:text-4xl font-normal text-surface tracking-tight leading-none">
              {employee.full_name}
            </h1>
            <p className="text-sm font-sans text-[#b4b0a5] font-light">
              {employee.job_title}
              {employee.location ? ` · ${employee.location}` : ''}
            </p>
          </div>

          {/* Thin Editorial Divider */}
          <div className="h-[1px] w-full bg-white/10" />

          {/* 3:2 Rectangular Portrait with 8px corners (Spec §7) */}
          <div className="w-full aspect-[3/2] rounded-[8px] overflow-hidden bg-black/40 border border-white/10 relative shadow-md">
            {employee.profile_photo_url ? (
              <img
                src={employee.profile_photo_url}
                alt={employee.full_name}
                className="w-full h-full object-cover object-top"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center font-sans text-4xl font-light text-[#b4b0a5]">
                {initials}
              </div>
            )}
          </div>

          {/* Concise Biography */}
          {employee.bio && (
            <div className="space-y-2">
              <span className="text-[10px] font-mono tracking-widest uppercase text-[#b4b0a5] block">
                Executive Profile
              </span>
              <p className="font-sans text-sm text-[#CCC8C0] leading-relaxed">
                {employee.bio}
              </p>
            </div>
          )}

          {/* Appointment Call-To-Action */}
          {safeWebUrl(employee.calendar_url) && (
            <a
              href={safeWebUrl(employee.calendar_url)}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between p-3.5 rounded-lg border border-white/10 hover:border-white/30 transition-all text-xs text-surface"
            >
              <div className="flex items-center gap-2.5">
                <Calendar size={14} className="text-brand-blue" />
                <span className="font-sans">Book a Conversation</span>
              </div>
              <ExternalLink size={12} className="text-[#b4b0a5]" />
            </a>
          )}

          {/* Understated Contact Channels */}
          <div className="pt-2 flex items-center gap-4 text-xs font-mono text-[#b4b0a5]">
            {safeMailtoUrl(employee.email) && (
              <a href={safeMailtoUrl(employee.email)} className="hover:text-white transition-colors flex items-center gap-1.5">
                <Mail size={13} />
                <span>Email</span>
              </a>
            )}
            {safeTelUrl(employee.phone) && (
              <a href={safeTelUrl(employee.phone)} className="hover:text-white transition-colors flex items-center gap-1.5">
                <Phone size={13} />
                <span>Direct Line</span>
              </a>
            )}
            {safeWebUrl(employee.linkedin_url) && (
              <a href={safeWebUrl(employee.linkedin_url)} target="_blank" rel="noopener noreferrer" className="hover:text-white transition-colors flex items-center gap-1.5">
                <span>LinkedIn</span>
                <ExternalLink size={10} />
              </a>
            )}
          </div>
          </div>
        </div>
      )}
    </CardShell>
  );
};
