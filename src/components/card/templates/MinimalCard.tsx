import React from 'react';
import { Download, UserPlus, Radio, Share2, Phone, Mail, MessageSquare, Calendar, Globe, QrCode } from 'lucide-react';
import { Employee, CompanySettings } from '../../../types';
import { CardShell } from '../CardShell';
import { EventPassBadge } from '../widgets/EventPassBadge';
import { ProductShowcaseWidget } from '../widgets/ProductShowcaseWidget';
import { CreatorPortfolioWidget } from '../widgets/CreatorPortfolioWidget';
import { dataStore } from '../../../lib/store';
import { downloadVCard } from '../../../utils/vcard';
import { resolveCardCompanyName, safeWebUrl } from '../../../utils/presentation';
import Button from '../../common/Button';
import { CardBrandLogo } from './CardBrandLogo';
import { accentInk, accentOnSurface } from '../../../utils/accent';

const LinkedinIcon = () => (
  <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
    <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z"/>
  </svg>
);

interface MinimalCardProps {
  employee: Employee;
  company: CompanySettings | null;
  theme: string;
  qrDataUrl: string;
  isPreview?: boolean;
}

export const MinimalCard: React.FC<MinimalCardProps> = ({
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
        await navigator.share({
          title: `${employee.full_name}'s Digital Card`,
          text: `Connect with ${employee.full_name}`,
          url: cardUrl,
        });
        showToast('Shared');
        return;
      } catch (err: unknown) {
        if ((err as Error)?.name === 'AbortError') return;
      }
    }
    try {
      await navigator.clipboard.writeText(cardUrl);
      showToast('Card link copied');
    } catch {
      showToast('Unable to copy');
    }
  };

  const logChannel = (channel: 'email' | 'phone' | 'linkedin' | 'website' | 'calendar') => {
    if (isPreview) return;
    const map = {
      email: 'email_click',
      phone: 'phone_click',
      linkedin: 'linkedin_click',
      website: 'website_click',
      calendar: 'calendar_click',
    } as const;
    dataStore.logEvent(employee.id, map[channel]);
  };

  const vis = employee.channel_visibility || {};
  const cleanPhone = (employee.phone || '').replace(/\s+/g, '');
  const cleanWa = (employee.whatsapp_number || employee.phone || '').replace(/\D/g, '');
  const waUrl = cleanWa
    ? `https://wa.me/${cleanWa}?text=${encodeURIComponent(`Hi ${employee.full_name}, I just viewed your digital card!`)}`
    : '';

  const channels = [
    {
      id: 'email',
      visible: vis.email !== false && !!employee.email,
      icon: <Mail size={17} />,
      label: 'Email',
      href: `mailto:${employee.email}`,
      onClick: () => logChannel('email'),
    },
    {
      id: 'linkedin',
      visible: vis.linkedin !== false && !!employee.linkedin_url && !!safeWebUrl(employee.linkedin_url),
      icon: <LinkedinIcon />,
      label: 'LinkedIn',
      href: safeWebUrl(employee.linkedin_url),
      target: '_blank',
      onClick: () => logChannel('linkedin'),
    },
    {
      id: 'phone',
      visible: vis.phone !== false && !!employee.phone,
      icon: <Phone size={17} />,
      label: 'Call',
      href: `tel:${cleanPhone}`,
      onClick: () => logChannel('phone'),
    },
    {
      id: 'whatsapp',
      visible: vis.whatsapp !== false && !!(employee.whatsapp_number || employee.phone),
      icon: <MessageSquare size={17} />,
      label: 'WhatsApp',
      href: waUrl,
      target: '_blank',
      onClick: () => logChannel('phone'),
    },
    {
      id: 'calendar',
      visible: vis.calendar !== false && !!employee.calendar_url && !!safeWebUrl(employee.calendar_url),
      icon: <Calendar size={17} />,
      label: 'Meeting',
      href: safeWebUrl(employee.calendar_url),
      target: '_blank',
      onClick: () => logChannel('calendar'),
    },
    {
      id: 'website',
      visible: vis.website !== false && !!employee.website_url && !!safeWebUrl(employee.website_url),
      icon: <Globe size={17} />,
      label: 'Website',
      href: safeWebUrl(employee.website_url),
      target: '_blank',
      onClick: () => logChannel('website'),
    },
  ].filter(c => c.visible);

  const handleSaveContact = (showToast: (msg: string) => void) => {
    if (!company) return;
    downloadVCard(employee, company);
    if (!isPreview) dataStore.logEvent(employee.id, 'save_contact');
    showToast('Contact downloaded — open file to add to Contacts');
  };

  return (
    <CardShell
      employee={employee}
      company={company}
      themeName={theme}
      qrDataUrl={qrDataUrl}
      isPreview={isPreview}
      hasAuroraBackground={true}
      hideActionDock={true}
      primaryActionLabel="SAVE CONTACT"
      secondaryActionLabel="CONNECT"
    >
      {({ theme: t, openExchangeModal, openQrModal, showToast }) => (
        <div className="p-5 sm:p-6 space-y-4 sm:space-y-5 pb-8">
          {/* Top Brand & Utility Header */}
          <div className="flex items-center justify-between">
            {/* Logo */}
            <div className="flex items-center gap-2">
              {company?.logo_url?.trim() ? (
                <CardBrandLogo company={company} label={resolveCardCompanyName(employee, company)} />
              ) : (
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded-full bg-gradient-to-tr from-brand-blue via-[#D97706] to-[#3B82F6] p-[1.5px] shadow-xs">
                    <div className="w-full h-full bg-white dark:bg-ink rounded-full flex items-center justify-center">
                      <div className="w-2.5 h-2.5 rounded-full bg-gradient-to-br from-brand-blue to-[#3B82F6]" />
                    </div>
                  </div>
                  <div className="flex flex-col">
                    <span className="font-sans font-extrabold text-xs tracking-wider text-ink dark:text-surface leading-none">
                      HEYHEYY
                    </span>
                    <span className="font-sans text-[8px] tracking-widest text-steel uppercase leading-tight">
                      DIGITAL
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Top Right: NFC, QR Modal, Share */}
            <div className="flex items-center gap-1.5 sm:gap-2">
              <Button variant="ghost"
                type="button"
                onClick={() => showToast('NFC active — tap phone to transfer')}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-mono border border-black/10 dark:border-white/10 bg-white/70 dark:bg-black/30 backdrop-blur-sm text-[#55534E] dark:text-[#CCC8C0] shadow-2xs hover:bg-white transition-colors"
                title="NFC Tap Enabled"
              >
                <Radio size={12} style={{ color: accentOnSurface(t.accent, t.isDark ? '#181715' : '#ffffff') }} />
                <span>NFC</span>
              </Button>
              <Button variant="ghost"
                type="button"
                onClick={openQrModal}
                className="w-8 h-8 rounded-full border border-black/10 dark:border-white/10 bg-white/70 dark:bg-black/30 backdrop-blur-sm flex items-center justify-center text-[#55534E] dark:text-[#CCC8C0] hover:bg-white dark:hover:bg-charcoal transition-colors shadow-2xs cursor-pointer"
                title="View Full QR Code"
                aria-label="View QR Code"
              >
                <QrCode size={13} />
              </Button>
              <Button variant="ghost"
                type="button"
                onClick={() => handleShare(showToast)}
                className="w-8 h-8 rounded-full border border-black/10 dark:border-white/10 bg-white/70 dark:bg-black/30 backdrop-blur-sm flex items-center justify-center text-[#55534E] dark:text-[#CCC8C0] hover:bg-white dark:hover:bg-charcoal transition-colors shadow-2xs cursor-pointer"
                aria-label="Share card"
              >
                <Share2 size={13} />
              </Button>
            </div>
          </div>

          {/* Profile Identity (Centered Portrait & Clean Typography) */}
          <div className="text-center pt-0.5">
            <div className="relative inline-block mb-2.5">
              <div
                className="w-24 h-24 sm:w-28 sm:h-28 rounded-full p-1 bg-white/60 dark:bg-[#181715]/60 backdrop-blur-md shadow-lg border mx-auto transition-transform"
                style={{ borderColor: 'rgba(255, 255, 255, 0.4)' }}
              >
                {employee.profile_photo_url ? (
                  <img
                    src={employee.profile_photo_url}
                    alt={employee.full_name}
                    className="w-full h-full rounded-full object-cover shadow-inner"
                  />
                ) : (
                  <div className="w-full h-full rounded-full bg-[#EFECE6] dark:bg-charcoal flex items-center justify-center font-medium leading-none font-sans text-2xl text-steel">
                    {initials}
                  </div>
                )}
              </div>
            </div>

            <h1 className="font-sans text-2xl sm:text-3xl font-medium text-ink dark:text-surface tracking-tight">
              {employee.full_name}
            </h1>

            <p className="font-sans font-semibold text-xs sm:text-sm text-ink dark:text-surface mt-1">
              {employee.job_title}
            </p>

            <p className="font-mono text-[10px] tracking-wider text-steel uppercase mt-0.5">
              {resolveCardCompanyName(employee, company)}
              {employee.department_name ? ` • ${employee.department_name.toUpperCase()}` : ''}
            </p>

            {employee.bio && (
              <p className="text-xs text-slate dark:text-[#A8A49C] leading-relaxed mt-2 max-w-[320px] mx-auto">
                {employee.bio}
              </p>
            )}
          </div>

          {/* Action Pills: [ SAVE CONTACT ] and [ CONNECT ] Side by Side */}
          <div className="grid grid-cols-2 gap-2.5 pt-0.5">
            <Button
              type="button"
              onClick={() => handleSaveContact(showToast)}
              style={{
                backgroundColor: t.accent || '#141413',
                color: accentInk(t.accent || '#141413'),
              }}
              className="min-h-11 flex items-center justify-center gap-2 py-3 px-3 rounded-xl text-xs font-semibold uppercase tracking-wider shadow-sm active:scale-[0.98] transition-all hover:opacity-90 cursor-pointer"
            >
              <Download size={14} className="stroke-[2.5]" />
              <span>SAVE CONTACT</span>
            </Button>

            <Button variant="ghost"
              type="button"
              onClick={openExchangeModal}
              className="min-h-11 flex items-center justify-center gap-2 py-3 px-3 rounded-xl text-xs font-semibold uppercase tracking-wider bg-white dark:bg-[#22201D] text-ink dark:text-surface border border-black/10 dark:border-white/10 hover:border-black/30 shadow-sm active:scale-[0.98] transition-all cursor-pointer"
            >
              <UserPlus size={14} />
              <span>CONNECT</span>
            </Button>
          </div>

          {/* Circular Channels with labels underneath */}
          {channels.length > 0 && (
            <div className="flex items-center justify-center gap-5 sm:gap-6 pt-1 flex-wrap">
              {channels.map((c) => (
                <a
                  key={c.id}
                  href={c.href}
                  target={c.target}
                  rel={c.target ? 'noopener noreferrer' : undefined}
                  onClick={c.onClick}
                  className="flex flex-col items-center gap-1.5 group cursor-pointer"
                >
                  <div className="w-11 h-11 rounded-full bg-white dark:bg-[#22201D] border border-black/10 dark:border-white/10 shadow-sm flex items-center justify-center text-ink dark:text-surface group-hover:scale-105 transition-all group-hover:border-brand-blue">
                    {c.icon}
                  </div>
                  <span className="text-[10px] sm:text-[11px] font-sans text-slate dark:text-[#A8A49C] group-hover:text-black dark:group-hover:text-white transition-colors">
                    {c.label}
                  </span>
                </a>
              ))}
            </div>
          )}

          {/* Centered QR Code Card */}
          <div className="pt-1 text-center">
            <div
              onClick={openQrModal}
              className="bg-white dark:bg-[#1E1C19] rounded-[24px] p-3.5 sm:p-4 border border-black/10 dark:border-white/10 shadow-md inline-block mx-auto cursor-pointer hover:scale-[1.02] transition-transform"
              title="Click to expand QR full screen"
            >
              {qrDataUrl ? (
                <img
                  src={qrDataUrl}
                  alt={`QR code for ${employee.full_name}`}
                  className="w-36 h-36 sm:w-44 sm:h-44 object-contain block mx-auto rounded-lg"
                />
              ) : (
                <div className="w-36 h-36 flex items-center justify-center text-xs text-gray-400 font-mono">
                  Loading QR...
                </div>
              )}
            </div>

            <div className="mt-2.5 space-y-0.5">
              <span className="text-[10px] font-mono tracking-[0.2em] uppercase text-steel block font-medium">
                S C A N &nbsp; T O &nbsp; C O N N E C T
              </span>
              <span className="text-[9px] font-mono tracking-widest uppercase text-steel/70 block">
                HEYHEYY DIGITAL CARDS
              </span>
            </div>
          </div>

          {/* Multi-purpose additions if configured */}
          <EventPassBadge details={employee.event_details} theme={t} onToast={showToast} />
          <ProductShowcaseWidget details={employee.product_details} theme={t} onEnquire={openExchangeModal} />
          <CreatorPortfolioWidget details={employee.creator_details} theme={t} />
        </div>
      )}
    </CardShell>
  );
};
