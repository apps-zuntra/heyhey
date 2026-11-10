import React from 'react';
import { QrCode, Radio } from 'lucide-react';
import { Employee, CompanySettings } from '../../../types';
import { CardShell } from '../CardShell';
import { ContactActionsRow } from '../widgets/ContactActionsRow';
import { EventPassBadge } from '../widgets/EventPassBadge';
import { ProductShowcaseWidget } from '../widgets/ProductShowcaseWidget';
import { CreatorPortfolioWidget } from '../widgets/CreatorPortfolioWidget';
import { resolveCardCompanyName } from '../../../utils/presentation';
import Button from '../../common/Button';
import { CardBrandLogo } from './CardBrandLogo';
import { accentOnSurface } from '../../../utils/accent';

const BANNER_GRADIENTS: Record<string, string> = {
  ivory:    'linear-gradient(135deg, #e8d9c8 0%, #d4b896 50%, #c9a882 100%)',
  obsidian: 'linear-gradient(135deg, #1a1916 0%, #2a2723 50%, #1e1c19 100%)',
  emerald:  'linear-gradient(135deg, #0a2016 0%, #143828 50%, #0d2a1c 100%)',
  indigo:   'linear-gradient(135deg, #0b0f19 0%, #1a2540 50%, #0f1628 100%)',
  sunset:   'linear-gradient(135deg, #2a0f1e 0%, #3d1a2e 50%, #281018 100%)',
  frost:    'linear-gradient(135deg, #dbeafe 0%, #bfdbfe 50%, #c7d2fe 100%)',
};

interface BannerCardProps {
  employee: Employee;
  company: CompanySettings | null;
  theme: string;
  qrDataUrl: string;
  isPreview?: boolean;
}

export const BannerCard: React.FC<BannerCardProps> = ({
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

  const bannerGradient = BANNER_GRADIENTS[theme] || BANNER_GRADIENTS.ivory;
  const focalX = Math.min(100, Math.max(0, employee.artwork_settings?.focal_x ?? 50));
  const overlayStrength = Math.min(55, Math.max(0, employee.artwork_settings?.overlay_strength ?? 18));

  return (
    <CardShell
      employee={employee}
      company={company}
      themeName={theme}
      qrDataUrl={qrDataUrl}
      isPreview={isPreview}
      hasAuroraBackground={false}
      primaryActionLabel="Save Contact"
      secondaryActionLabel="Exchange Info"
    >
      {({ theme: t, openExchangeModal, openQrModal, showToast }) => (
        <div className="banner-card card-base">
          <div>
          {/* Cover Banner with QR Button */}
          <div
            className="w-full h-32 sm:h-36 relative flex items-start justify-end p-3 transition-colors overflow-hidden"
            style={employee.cover_photo_url ? { backgroundImage: `url(${employee.cover_photo_url})`, backgroundSize: 'cover', backgroundPosition: `${focalX}% center` } : { background: bannerGradient }}
          >
            {employee.cover_photo_url && <span aria-hidden="true" className="absolute inset-0 bg-black" style={{ opacity: overlayStrength / 100 }} />}
            {/* Direct QR button on top-right of banner */}
            <Button variant="ghost"
              type="button"
              onClick={openQrModal}
              className="relative w-8 h-8 rounded-full bg-black/30 hover:bg-black/50 text-white backdrop-blur-sm flex items-center justify-center transition-colors shadow-sm active:scale-95"
              aria-label="Enlarge QR Code"
            >
              <QrCode size={15} />
            </Button>
          </div>

          {/* Profile Avatar overlapping banner */}
          <div className="px-5 relative -mt-12 mb-3 flex items-end justify-between">
            <div
              className="w-24 h-24 rounded-full p-1 bg-white dark:bg-[#181715] shadow-lg border-2 transition-transform"
              style={{ borderColor: accentOnSurface(t.accent, t.isDark ? '#181715' : '#ffffff', 3) }}
            >
              {employee.profile_photo_url ? (
                <img
                  src={employee.profile_photo_url}
                  alt={employee.full_name}
                  className="w-full h-full rounded-full object-cover"
                />
              ) : (
                <div className="w-full h-full rounded-full bg-[#EFECE6] dark:bg-charcoal flex items-center justify-center font-sans text-2xl text-steel">
                  {initials}
                </div>
              )}
            </div>

            {(resolveCardCompanyName(employee, company) || company?.logo_url) && (
              <CardBrandLogo company={company} label={resolveCardCompanyName(employee, company)} compact />
            )}
          </div>

          {/* Identity details */}
          <div className="px-5 mb-4">
            <h2 className="font-sans text-2xl font-normal text-ink dark:text-surface tracking-tight">
              {employee.full_name}
            </h2>
            <p className="text-xs font-mono uppercase tracking-wider text-steel mt-0.5">
              {employee.job_title}
              {employee.department_name ? ` · ${employee.department_name}` : ''}
            </p>
            {employee.location && (
              <p className="text-[11px] text-steel mt-0.5">
                {employee.location}
              </p>
            )}
          </div>

          <div className="px-5 space-y-4 pb-6">
            {/* Contact Rows */}
            <ContactActionsRow
              employee={employee}
              company={company}
              theme={t}
              variant="rows"
              isPreview={isPreview}
            />

            {/* About / Bio */}
            {employee.bio && (
              <div
                className="rounded-2xl p-4 border text-xs text-slate dark:text-[#A8A49C] leading-relaxed"
                style={{
                  backgroundColor: t.isDark ? 'rgba(255, 255, 255, 0.02)' : 'rgba(0, 0, 0, 0.02)',
                  borderColor: t.isDark ? 'rgba(255, 255, 255, 0.06)' : 'rgba(0, 0, 0, 0.05)',
                }}
              >
                <span className="text-[10px] font-mono uppercase tracking-wider text-steel block mb-1">
                  About
                </span>
                <p className="whitespace-pre-line">{employee.bio}</p>
              </div>
            )}

            {/* Specialized Multi-purpose Widgets */}
            <EventPassBadge details={employee.event_details} theme={t} onToast={showToast} />
            <ProductShowcaseWidget details={employee.product_details} theme={t} onEnquire={openExchangeModal} />
            <CreatorPortfolioWidget details={employee.creator_details} theme={t} />

            {/* Quick NFC Bar */}
            <div
              onClick={openQrModal}
              className="rounded-2xl p-3 border flex items-center justify-between cursor-pointer hover:opacity-90 transition-all"
              style={{
                backgroundColor: t.isDark ? 'rgba(255, 255, 255, 0.03)' : 'rgba(0, 0, 0, 0.02)',
                borderColor: t.isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.06)',
              }}
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-white p-1 border shadow-xs flex items-center justify-center flex-shrink-0">
                  {qrDataUrl ? (
                    <img src={qrDataUrl} alt="QR Thumbnail" className="w-full h-full object-contain" />
                  ) : (
                    <QrCode size={15} className="text-black" />
                  )}
                </div>
                <div>
                  <span className="text-xs font-sans font-medium text-ink dark:text-surface block">
                    Instant QR & NFC Card
                  </span>
                  <span className="text-[10px] font-mono text-steel block">
                    Tap to share or download
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-1 text-[10px] font-mono text-brand-blue">
                <Radio size={12} />
                <span>NFC Ready</span>
              </div>
            </div>

            {/* Footer Attribution */}
            <div className="pt-2 text-center">
              <span className="text-[10px] font-mono tracking-widest uppercase text-steel/70">
                Powered by HeyHeyy
              </span>
            </div>
          </div>
          </div>
        </div>
      )}
    </CardShell>
  );
};
