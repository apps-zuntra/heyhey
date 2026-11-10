import React, { useEffect, useState } from 'react';
import { normalizeAccent, accentInk, accentOnSurface } from '../../utils/accent';
import './card-accent.css';
import './card-layout.css';
import { Check } from 'lucide-react';
import { CardLeadForm, Employee, CompanySettings } from '../../types';
import { ThemeConfig, resolveTheme } from '../../utils/themes';
import { downloadVCard } from '../../utils/vcard';
import { dataStore } from '../../lib/store';
import { CardActionDock } from './CardActionDock';
import { ExchangeDetailsModal } from './modals/ExchangeDetailsModal';
import { ShareQrModal } from './modals/ShareQrModal';
import { AuroraBackground } from './AuroraBackground';

interface CardShellProps {
  employee: Employee;
  company: CompanySettings | null;
  themeName: string;
  qrDataUrl: string;
  isPreview?: boolean;
  hasAuroraBackground?: boolean;
  primaryActionLabel?: string;
  secondaryActionLabel?: string;
  hideActionDock?: boolean;
  children: (props: {
    theme: ThemeConfig;
    saveContact: () => void;
    openExchangeModal: () => void;
    openQrModal: () => void;
    showToast: (msg: string) => void;
  }) => React.ReactNode;
}

export const CardShell: React.FC<CardShellProps> = ({
  employee,
  company,
  themeName,
  qrDataUrl,
  isPreview = false,
  hasAuroraBackground = false,
  primaryActionLabel = 'Save Contact',
  secondaryActionLabel = 'Exchange Info',
  hideActionDock = false,
  children,
}) => {
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [isExchangeModalOpen, setIsExchangeModalOpen] = useState(false);
  const [isQrModalOpen, setIsQrModalOpen] = useState(false);
  // A running campaign can add custom fields and (lead capture mode) require the form before the card is shown.
  const [leadForm, setLeadForm] = useState<CardLeadForm | null>(null);
  const gateKey = leadForm ? `heyheyy.gate.${leadForm.campaign_id}.${employee.id}` : '';
  const [gatePassed, setGatePassed] = useState(false);
  useEffect(() => {
    if (isPreview || !employee.id) return;
    let active = true;
    dataStore.getCardLeadForm(employee.id).then(form => { if (active) setLeadForm(form); });
    return () => { active = false; };
  }, [employee.id, isPreview]);
  useEffect(() => {
    try { setGatePassed(Boolean(gateKey) && localStorage.getItem(gateKey) === '1'); } catch { setGatePassed(false); }
  }, [gateKey]);
  const gateActive = Boolean(leadForm?.gate) && !gatePassed && !isPreview;

  const accentOverride = normalizeAccent(employee.accent_color);
  const baseTheme = resolveTheme(themeName);
  const theme = accentOverride ? { ...baseTheme, accent: accentOverride } : baseTheme;

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3200);
  };

  const handleSaveContact = () => {
    downloadVCard(employee, company);
    if (!isPreview) {
      dataStore.logEvent(employee.id, 'save_contact');
    }
    showToast('Contact downloaded — open file to add to Contacts');
  };

  const handleOpenExchange = () => {
    setIsExchangeModalOpen(true);
  };

  const handleOpenQr = () => {
    setIsQrModalOpen(true);
  };

  /* Shell styling following Blueprint §5 */
  const outerContainerClass = isPreview
    ? `w-full h-full relative flex flex-col overflow-hidden ${theme.bgBase} ${theme.isDark ? 'dark' : ''}`
    : `min-h-[100dvh] w-full ${theme.bgBase} ${theme.isDark ? 'dark' : ''} flex items-center justify-center p-0 sm:py-8 sm:px-4 transition-colors duration-500 relative`;

  const cardInnerClass = isPreview
    ? `w-full h-full mx-auto ${theme.cardBg} border rounded-2xl flex flex-col overflow-hidden relative shadow-sm ${theme.isDark ? 'dark text-surface' : 'text-ink'}`
    : `w-full sm:max-w-[440px] min-h-[100dvh] sm:min-h-0 sm:h-auto mx-auto ${theme.cardBg} border sm:rounded-[28px] sm:shadow-2xl flex flex-col overflow-hidden relative transition-all ${theme.isDark ? 'dark text-surface' : 'text-ink'}`;

  return (
    <div className={`public-card-shell ${outerContainerClass}${accentOverride ? ' has-custom-accent' : ''}`} style={accentOverride ? ({
      '--card-accent': accentOverride,
      '--card-on-accent': accentInk(accentOverride),
      '--card-accent-on-light': accentOnSurface(accentOverride, '#ffffff'),
      '--card-accent-on-dark': accentOnSurface(accentOverride, '#181715'),
    } as React.CSSProperties) : undefined}>
      {hasAuroraBackground && <AuroraBackground theme={themeName} inCard={isPreview} />}

      {/* Floating Toast Notification */}
      {toastMessage && (
        <div className="fixed top-5 left-1/2 -translate-x-1/2 z-50 bg-ink text-surface text-xs font-medium px-4 py-2 rounded-full shadow-lg border border-charcoal flex items-center gap-2 animate-fade-in pointer-events-none">
          <Check size={13} className="text-brand-blue" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Card Card Box */}
      <div
        className={`public-card-frame min-h-0 min-w-0 ${cardInnerClass}`}
        style={{
          borderColor: theme.isDark ? 'rgba(255, 255, 255, 0.10)' : 'rgba(0, 0, 0, 0.08)',
        }}
      >
        {accentOverride && !hideActionDock && <div aria-hidden="true" className="card-accent-bar" />}
        {/* Scrollable content area */}
        <div className="public-card-scroll min-h-0 min-w-0 flex-1 overflow-y-auto overscroll-contain">
          {children({
            theme,
            saveContact: handleSaveContact,
            openExchangeModal: handleOpenExchange,
            openQrModal: handleOpenQr,
            showToast,
          })}
        </div>

        {/* Sticky Action Dock */}
        {!hideActionDock && (
          <CardActionDock
            theme={theme}
            accent={accentOverride}
            onSaveContact={handleSaveContact}
            onExchangeDetails={handleOpenExchange}
            onOpenQrModal={handleOpenQr}
            primaryLabel={primaryActionLabel}
            secondaryLabel={secondaryActionLabel}
          />
        )}
      </div>

      {/* Modals */}
      <ExchangeDetailsModal
        employee={employee}
        isOpen={isExchangeModalOpen || gateActive}
        onClose={() => {
          if (gateActive) { try { localStorage.setItem(gateKey, '1'); } catch { /* ignore */ } setGatePassed(true); }
          setIsExchangeModalOpen(false);
        }}
        theme={theme}
        onSuccess={showToast}
        isPreview={isPreview}
        leadForm={leadForm}
        gate={gateActive}
      />

      <ShareQrModal
        employee={employee}
        isOpen={isQrModalOpen}
        onClose={() => setIsQrModalOpen(false)}
        theme={theme}
        allowDownload={company?.card_settings?.allowPublicQrDownload !== false}
        qrDataUrl={qrDataUrl}
        onSuccess={showToast}
      />
    </div>
  );
};
