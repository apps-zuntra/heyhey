import { Sparkles, QrCode } from 'lucide-react';
import { Employee, CompanySettings } from '../../../types';
import { CardShell } from '../CardShell';
import { resolveCardCompanyName } from '../../../utils/presentation';
import { ContactActionsRow } from '../widgets/ContactActionsRow';
import { EventPassBadge } from '../widgets/EventPassBadge';
import { CreatorPortfolioWidget } from '../widgets/CreatorPortfolioWidget';
import { ProductShowcaseWidget } from '../widgets/ProductShowcaseWidget';
import { CardBrandLogo } from './CardBrandLogo';
import { accentOnSurface } from '../../../utils/accent';

interface EventPassCardProps {
  employee: Employee;
  company: CompanySettings | null;
  theme: string;
  qrDataUrl: string;
  isPreview?: boolean;
}

export const EventPassCard: React.FC<EventPassCardProps> = ({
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

  const passRole = employee.event_details?.pass_role || employee.job_title || 'Attendee';
  const eventName = employee.event_details?.event_name || company?.company_name || '';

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
        <div className="product-card card-base">
          <div className="p-5 space-y-4">
          {/* Lanyard / Badge Slot Visual */}
          <div className="flex justify-center -mt-2 mb-1">
            <div
              className="w-14 h-2.5 rounded-full border opacity-40 shadow-inner"
              style={{
                backgroundColor: t.isDark ? '#33302A' : '#D5CFC7',
                borderColor: t.isDark ? '#444' : '#B8B2AA',
              }}
            />
          </div>

          {/* Badge Header: Event Name & Role Ribbon */}
          <div
            className="rounded-2xl p-4 border text-center relative overflow-hidden shadow-xs"
            style={{
              backgroundColor: t.isDark ? 'rgba(255, 255, 255, 0.03)' : 'rgba(0, 0, 0, 0.02)',
              borderColor: t.isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.06)',
            }}
          >
            <div className="mb-3 flex justify-center">
              <CardBrandLogo company={company} compact />
            </div>
            <span className="text-[10px] font-mono tracking-widest uppercase text-steel block mb-1">
              Official Digital Pass
            </span>
            <h3 className="font-sans text-lg font-normal text-ink dark:text-surface">
              {eventName}
            </h3>

            <div className="mt-2.5 flex justify-center">
              <span
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono font-semibold uppercase tracking-wider border shadow-xs"
                style={{
                  backgroundColor: `${t.accent}15`,
                  borderColor: `${t.accent}30`,
                  color: accentOnSurface(t.accent, t.isDark ? '#1d1b18' : '#ffffff', 4.8),
                }}
              >
                <Sparkles size={12} />
                {passRole}
              </span>
            </div>
          </div>

          {/* Attendee Profile Section */}
          <div className="text-center pt-1">
            <div className="relative inline-block mb-3">
              <div
                className="w-24 h-24 rounded-full p-1 border-2 shadow-md mx-auto"
                style={{ borderColor: accentOnSurface(t.accent, t.isDark ? '#181715' : '#ffffff', 3) }}
              >
                {employee.profile_photo_url ? (
                  <img
                    src={employee.profile_photo_url}
                    alt={employee.full_name}
                    className="w-full h-full rounded-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full rounded-full bg-[#EFECE6] dark:bg-charcoal flex items-center justify-center font-sans text-2xl font-light text-steel">
                    {initials}
                  </div>
                )}
              </div>
            </div>

            <h2 className="font-sans text-2xl font-normal text-ink dark:text-surface leading-tight">
              {employee.full_name}
            </h2>
            <p className="text-xs font-mono uppercase tracking-wider text-steel mt-1">
              {employee.job_title}
              {employee.department_name ? ` · ${employee.department_name}` : ''}
            </p>
            {resolveCardCompanyName(employee, company) && (
              <p className="text-xs text-steel mt-0.5">
                {resolveCardCompanyName(employee, company)}
              </p>
            )}
          </div>

          {/* Event Pass Details Widget */}
          <EventPassBadge
            details={employee.event_details}
            theme={t}
            onToast={showToast}
          />

          {/* Inline Check-in & Gate QR Code */}
          <div
            className="rounded-2xl p-4 border text-center transition-all cursor-pointer hover:opacity-95"
            style={{
              backgroundColor: t.isDark ? '#1D1B18' : '#FAF9F5',
              borderColor: t.isDark ? '#33302A' : '#E6DFD8',
            }}
            onClick={openQrModal}
          >
            <div className="p-3 bg-white rounded-xl inline-block shadow-inner mx-auto mb-2 border border-black/5">
              {qrDataUrl ? (
                <img
                  src={qrDataUrl}
                  alt="Entry pass QR"
                  className="w-32 h-32 block mx-auto object-contain"
                />
              ) : (
                <div className="w-32 h-32 flex items-center justify-center text-xs text-gray-400 font-mono">
                  Loading QR...
                </div>
              )}
            </div>
            <div className="flex items-center justify-center gap-1.5 text-[11px] font-mono uppercase tracking-wider text-steel">
              <QrCode size={13} className="text-brand-blue" />
              <span>Tap to Enlarge for Gate Scan</span>
            </div>
          </div>

          {/* Quick Contact Actions Row */}
          <div className="pt-1">
            <span className="text-[10px] font-mono uppercase tracking-wider text-steel block text-center mb-2.5">
              Direct Contact
            </span>
            <ContactActionsRow
              employee={employee}
              company={company}
              theme={t}
              variant="circles"
              isPreview={isPreview}
            />
          </div>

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
                Bio & Focus
              </span>
              <p className="whitespace-pre-line">{employee.bio}</p>
            </div>
          )}

          {/* Multi-purpose: Creator or Product Widget */}
          <CreatorPortfolioWidget details={employee.creator_details} theme={t} />
          <ProductShowcaseWidget details={employee.product_details} theme={t} onEnquire={openExchangeModal} />

          {/* Bottom branding footer */}
          <div className="pt-2 pb-4 text-center">
            <span className="text-[10px] font-mono tracking-widest uppercase text-steel/70">
              Powered by HeyHeyy Pass
            </span>
          </div>
          </div>
        </div>
      )}
    </CardShell>
  );
};
