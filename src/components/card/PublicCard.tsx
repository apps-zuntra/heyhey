import React, { useEffect, useState } from 'react';
import { 
  Phone, 
  Mail, 
  Share2, 
  Check, 
  Download, 
  MessageSquare,
  AlertCircle,
  Calendar,
  Radio,
  CreditCard,
  Palette,
  X
} from 'lucide-react';
import { Employee, CompanySettings } from '../../types';
import { dataStore } from '../../lib/store';
import { downloadVCard } from '../../utils/vcard';
import { generateQrDataUrl, downloadQrCode } from '../../utils/qr';
import { updateCardSEO } from '../../utils/seo';
import { AuroraBackground } from './AuroraBackground';
import { resolveTheme, THEMES } from '../../utils/themes';

interface PublicCardProps {
  slug: string;
  isPreview?: boolean;
  previewEmployee?: Employee;
  previewCompany?: CompanySettings;
}

export const PublicCard: React.FC<PublicCardProps> = ({
  slug,
  isPreview = false,
  previewEmployee,
  previewCompany,
}) => {
  const [employee, setEmployee] = useState<Employee | null>(previewEmployee || null);
  const [company, setCompany] = useState<CompanySettings | null>(previewCompany || null);
  const [loading, setLoading] = useState(!previewEmployee);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);
  const [theme, setTheme] = useState<string>(previewEmployee?.theme_preference || 'ivory');

  // Modals for NFC, QR, and Theme Selection
  const [showNfcModal, setShowNfcModal] = useState(false);
  const [showQrModal, setShowQrModal] = useState(false);
  const [showThemeModal, setShowThemeModal] = useState(false);

  // Sync if preview props change
  useEffect(() => {
    if (isPreview && previewEmployee) {
      setEmployee(previewEmployee);
      if (previewEmployee.theme_preference) {
        setTheme(previewEmployee.theme_preference);
      }
    }
  }, [isPreview, previewEmployee]);

  useEffect(() => {
    if (isPreview && previewCompany) {
      setCompany(previewCompany);
    }
  }, [isPreview, previewCompany]);

  // Load employee and company data
  useEffect(() => {
    if (isPreview) return;

    let isMounted = true;
    const loadData = async () => {
      setLoading(true);
      try {
        const [emp, comp] = await Promise.all([
          dataStore.getEmployeeBySlug(slug),
          dataStore.getCompanySettings(),
        ]);
        if (isMounted) {
          setEmployee(emp);
          setCompany(comp);
          if (emp?.theme_preference) {
            setTheme(emp.theme_preference);
          }
          if (emp && emp.is_active) {
            updateCardSEO(emp, comp);
            dataStore.logEvent(emp.id, 'view', {
              referrer: document.referrer || 'direct',
              userAgent: navigator.userAgent,
            });
          }
        }
      } catch (err) {
        console.error('Failed to load card:', err);
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    loadData();
    return () => {
      isMounted = false;
    };
  }, [slug, isPreview]);

  // Generate QR Code
  useEffect(() => {
    if (!employee) return;
    const cardUrl = `${window.location.origin}/card/${employee.slug}`;
    const darkColor = theme === 'dark' ? '#FAF9F5' : '#141413';
    const lightColor = theme === 'dark' ? '#171614' : '#FFFFFF';
    
    generateQrDataUrl(cardUrl, {
      width: 260,
      margin: 1,
      color: {
        dark: darkColor,
        light: lightColor,
      },
    }).then(setQrDataUrl);
  }, [employee, theme]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 2400);
  };

  const handleSaveContact = () => {
    if (!employee || !company) return;
    downloadVCard(employee, company);
    if (!isPreview) {
      dataStore.logEvent(employee.id, 'save_contact');
    }
    showToast('Contact saved (.vcf)');
  };

  const handleShareCard = async () => {
    if (!employee) return;
    const cardUrl = `${window.location.origin}/card/${employee.slug}`;
    const shareData = {
      title: `${employee.full_name} | ${company?.company_name || 'Zuntra Digital'}`,
      text: `Digital business card for ${employee.full_name}`,
      url: cardUrl,
    };

    if (!isPreview) {
      dataStore.logEvent(employee.id, 'share');
    }

    if (navigator.share && navigator.canShare && navigator.canShare(shareData)) {
      try {
        await navigator.share(shareData);
        showToast('Shared');
        return;
      } catch (err: unknown) {
        if ((err as Error)?.name === 'AbortError') return;
      }
    }

    // Fallback: Copy link
    try {
      await navigator.clipboard.writeText(cardUrl);
      setCopiedLink(true);
      showToast('Link copied to clipboard');
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      showToast('Unable to copy link');
    }
  };

  const handleDownloadQr = () => {
    if (!employee) return;
    const cardUrl = `${window.location.origin}/card/${employee.slug}`;
    downloadQrCode(cardUrl, `${employee.slug}-qr.png`);
    if (!isPreview) {
      dataStore.logEvent(employee.id, 'qr_scan', { action: 'qr_downloaded' });
    }
    showToast('QR code downloaded');
  };

  const handleDownloadWalletPass = () => {
    if (!employee) return;
    const cardUrl = `${window.location.origin}/card/${employee.slug}`;
    downloadQrCode(cardUrl, `${employee.slug}-apple-wallet-pass.png`);
    showToast('Offline Wallet pass saved');
  };

  const handleContactClick = (type: 'email' | 'phone' | 'linkedin' | 'website' | 'calendar') => {
    if (!employee || isPreview) return;
    const eventTypeMap = {
      email: 'email_click' as const,
      phone: 'phone_click' as const,
      linkedin: 'linkedin_click' as const,
      website: 'website_click' as const,
      calendar: 'calendar_click' as const,
    };
    dataStore.logEvent(employee.id, eventTypeMap[type]);
  };

  if (loading) {
    return (
      <div className={`h-[100dvh] w-full flex items-center justify-center relative overflow-hidden ${theme === 'dark' ? 'bg-[#0C0B0A] text-[#A09D96]' : 'bg-[#FAF9F5] text-[#6C6A64]'}`}>
        <AuroraBackground theme={theme} />
        <div className="w-6 h-6 rounded-full border-2 border-[#CC785C] border-t-transparent animate-spin relative z-10" />
      </div>
    );
  }

  // Handle Card Not Found
  if (!employee) {
    return (
      <div className="h-[100dvh] w-full bg-[#FAF9F5] flex items-center justify-center p-6 relative overflow-hidden">
        <AuroraBackground theme="light" />
        <div className="max-w-sm w-full bg-[#FFFFFF]/90 backdrop-blur-xs border border-[#E6DFD8] rounded-2xl p-8 text-center shadow-xs relative z-10">
          <div className="w-10 h-10 rounded-full bg-[#F5F0E8] border border-[#E6DFD8] flex items-center justify-center mx-auto mb-3 text-[#8E8B82]">
            <AlertCircle size={20} />
          </div>
          <h2 className="font-serif text-xl text-[#141413] mb-1 font-normal">Card Not Found</h2>
          <p className="text-xs text-[#6C6A64] mb-4">
            This digital business card does not exist or has moved.
          </p>
          <a
            href="/"
            className="inline-block px-4 py-2 text-xs uppercase tracking-wider text-[#141413] bg-[#FAF9F5] border border-[#E6DFD8] rounded-lg hover:border-[#141413] transition-colors"
          >
            Return Home
          </a>
        </div>
      </div>
    );
  }

  // Handle Inactive Card
  if (!employee.is_active && !isPreview) {
    return (
      <div className="h-[100dvh] w-full bg-[#FAF9F5] flex items-center justify-center p-6 relative overflow-hidden">
        <AuroraBackground theme="light" />
        <div className="max-w-sm w-full bg-[#FFFFFF]/90 backdrop-blur-xs border border-[#E6DFD8] rounded-2xl p-8 text-center shadow-xs relative z-10">
          <div className="text-[10px] uppercase tracking-widest text-[#8E8B82] mb-1 font-mono">
            {company?.company_name || 'Zuntra Digital'}
          </div>
          <h2 className="font-serif text-xl text-[#141413] mb-2 font-normal">Card Inactive</h2>
          <p className="text-xs text-[#6C6A64]">
            This visiting card has been deactivated. Please contact the company directly.
          </p>
        </div>
      </div>
    );
  }

  const initials = employee.full_name
    .split(' ')
    .filter(Boolean)
    .map(p => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  // Dynamic Theme Colors
  const currentTheme = resolveTheme(theme);
  const isDark = currentTheme.isDark;
  const bgCanvas = currentTheme.bgBase;
  const bgCard = `${currentTheme.cardBg} backdrop-blur-md`;
  const textPrimary = currentTheme.textPrimary;
  const textMuted = currentTheme.textMuted;
  const accentColor = currentTheme.accent;
  const ctaBtn = `${currentTheme.buttonBg} ${currentTheme.buttonText} shadow-xs transition-all`;

  const cardWrapperClass = isPreview
    ? `w-full max-w-[390px] h-full min-h-[660px] max-h-[760px] mx-auto ${bgCard} border rounded-2xl p-5 flex flex-col justify-between overflow-hidden select-none relative shadow-sm`
    : `w-full sm:max-w-[400px] h-[100dvh] sm:h-auto sm:min-h-[720px] sm:max-h-[840px] mx-auto ${bgCard} border sm:rounded-[28px] sm:shadow-xl p-4 sm:p-6 flex flex-col justify-between overflow-hidden relative`;

  return (
    <div className={isPreview ? "w-full relative" : `h-[100dvh] w-full ${bgCanvas} flex items-center justify-center sm:p-4 overflow-hidden transition-colors duration-500 relative`}>
      {/* Outer Ambient Aurora Layer */}
      <AuroraBackground theme={theme} />

      {/* Toast Feedback */}
      {toastMessage && (
        <div className="fixed top-5 left-1/2 -translate-x-1/2 z-50 bg-[#141413] text-[#FAF9F5] text-xs font-medium px-4 py-2 rounded-full shadow-lg border border-[#252320] flex items-center gap-2 animate-fade-in pointer-events-none">
          <Check size={13} className="text-[#CC785C]" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Complete One-Viewport Business Card */}
      <div className={cardWrapperClass}>
        {/* In-Card Ambient Aurora Layer */}
        <AuroraBackground theme={theme} inCard={true} />

        {/* Top: Logo + Theme Toggle + NFC + Share */}
        <div className="flex items-center justify-between shrink-0 pb-1 relative z-10">
          <div className="flex items-center gap-2 max-w-[65%]">
            {company?.logo_url ? (
              <img
                src={company.logo_url}
                alt={company.company_name || 'Logo'}
                className="h-7 max-h-8 w-auto max-w-[150px] object-contain"
              />
            ) : (
              <div className="flex items-center gap-2">
                <div className="w-5 h-5 rounded bg-[#141413] dark:bg-[#FAF9F5] text-[#FAF9F5] dark:text-[#141413] flex items-center justify-center font-serif text-[10px] font-bold shrink-0">
                  {company?.company_name ? company.company_name.charAt(0) : 'Z'}
                </div>
                <span className={`font-sans font-semibold text-[11px] tracking-wider uppercase truncate ${textPrimary}`}>
                  {company?.company_name || 'Zuntra Digital'}
                </span>
              </div>
            )}
          </div>

          <div className="flex items-center gap-1">
            {/* NFC Tap Shortcut */}
            <button
              onClick={() => setShowNfcModal(true)}
              className={`w-7 h-7 rounded-full flex items-center justify-center ${textMuted} hover:${textPrimary} hover:bg-black/5 dark:hover:bg-white/5 transition-colors cursor-pointer`}
              title="NFC Tap Enabled"
            >
              <Radio size={14} style={{ color: currentTheme.accent }} />
            </button>

            {/* Background Theme Selector */}
            <button
              onClick={() => setShowThemeModal(true)}
              className={`w-7 h-7 rounded-full flex items-center justify-center ${textMuted} hover:${textPrimary} hover:bg-black/5 dark:hover:bg-white/5 transition-colors cursor-pointer`}
              title="Choose background theme"
            >
              <Palette size={14} style={{ color: currentTheme.accent }} />
            </button>

            {/* Native Share */}
            <button
              onClick={handleShareCard}
              className={`w-7 h-7 rounded-full flex items-center justify-center ${textMuted} hover:${textPrimary} hover:bg-black/5 dark:hover:bg-white/5 transition-colors cursor-pointer`}
              title="Share card"
            >
              {copiedLink ? <Check size={14} className={accentColor} /> : <Share2 size={14} />}
            </button>
          </div>
        </div>

        {/* Center Profile: Headshot, Name, Title, Company */}
        <div className="flex flex-col items-center text-center my-auto py-1 relative z-10">
          {/* Circular Headshot (~84-90px) */}
          <div className={`w-[84px] h-[84px] sm:w-[90px] sm:h-[90px] rounded-full overflow-hidden border ${isDark ? 'border-[#2D2B28] bg-[#201F1C]' : 'border-[#E6DFD8] bg-[#FAF9F5]'} p-1 shadow-2xs mb-2.5 shrink-0`}>
            {employee.profile_photo_url ? (
              <img
                src={employee.profile_photo_url}
                alt={employee.full_name}
                className="w-full h-full object-cover rounded-full"
              />
            ) : (
              <div className={`w-full h-full flex items-center justify-center ${isDark ? 'bg-[#252320] text-[#FAF9F5]' : 'bg-[#F5F0E8] text-[#141413]'} font-serif text-xl font-medium rounded-full`}>
                {initials}
              </div>
            )}
          </div>

          {/* Full Name */}
          <h1 className={`font-serif text-[22px] sm:text-[25px] ${textPrimary} font-normal tracking-tight leading-tight mb-0.5`}>
            {employee.full_name}
          </h1>

          {/* Job Title */}
          <p className={`font-sans text-xs sm:text-[13px] font-medium ${accentColor} mb-0.5`}>
            {employee.job_title}
          </p>

          {/* Company Name */}
          <p className={`font-sans text-[10px] ${textMuted} uppercase tracking-wider`}>
            {company?.company_name || 'Zuntra Digital'}
          </p>
        </div>

        {/* Primary CTA: Wide Pill "SAVE CONTACT" Button (matching screenshot) */}
        <div className="shrink-0 mb-3 px-1 relative z-10">
          <button
            onClick={handleSaveContact}
            className={`w-full flex items-center justify-center gap-2 py-3 px-6 rounded-full ${ctaBtn} active:scale-[0.99] transition-all text-xs font-semibold tracking-wider uppercase cursor-pointer shadow-sm`}
          >
            <Download size={15} />
            <span>SAVE CONTACT</span>
          </button>
        </div>

        {/* Circular Action Icons Row (Call, Email, LinkedIn, WhatsApp, Calendar) */}
        <div className="flex items-center justify-center gap-3.5 shrink-0 mb-3.5 relative z-10">
          {/* Call direct */}
          {employee.phone && (
            <a
              href={`tel:${employee.phone.replace(/\s+/g, '')}`}
              onClick={() => handleContactClick('phone')}
              className={`w-11 h-11 rounded-full border ${isDark ? 'border-[#2E2C28] bg-[#201F1C]/80 text-[#FAF9F5] hover:border-[#CC785C]' : 'border-[#EAE4DC] bg-[#FAF9F5]/90 text-[#141413] hover:border-[#CC785C] hover:bg-[#F5F0E8]'} backdrop-blur-xs flex items-center justify-center transition-all shadow-2xs hover:scale-105 active:scale-95`}
              title={`Call: ${employee.phone}`}
              aria-label="Call direct"
            >
              <Phone size={16} />
            </a>
          )}

          {/* Email me */}
          {employee.email && (
            <a
              href={`mailto:${employee.email}`}
              onClick={() => handleContactClick('email')}
              className={`w-11 h-11 rounded-full border ${isDark ? 'border-[#2E2C28] bg-[#201F1C]/80 text-[#FAF9F5] hover:border-[#CC785C]' : 'border-[#EAE4DC] bg-[#FAF9F5]/90 text-[#141413] hover:border-[#CC785C] hover:bg-[#F5F0E8]'} backdrop-blur-xs flex items-center justify-center transition-all shadow-2xs hover:scale-105 active:scale-95`}
              title={`Email: ${employee.email}`}
              aria-label="Send email"
            >
              <Mail size={16} />
            </a>
          )}

          {/* LinkedIn profile */}
          {employee.linkedin_url && (
            <a
              href={employee.linkedin_url}
              target="_blank"
              rel="noreferrer"
              onClick={() => handleContactClick('linkedin')}
              className={`w-11 h-11 rounded-full border ${isDark ? 'border-[#2E2C28] bg-[#201F1C]/80 text-[#FAF9F5] hover:border-[#CC785C]' : 'border-[#EAE4DC] bg-[#FAF9F5]/90 text-[#141413] hover:border-[#CC785C] hover:bg-[#F5F0E8]'} backdrop-blur-xs flex items-center justify-center transition-all shadow-2xs hover:scale-105 active:scale-95`}
              title="LinkedIn profile"
              aria-label="Connect on LinkedIn"
            >
              <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z"/>
              </svg>
            </a>
          )}

          {/* WhatsApp / Message */}
          {employee.whatsapp_number && (
            <a
              href={`https://wa.me/${employee.whatsapp_number.replace(/[^0-9]/g, '')}`}
              target="_blank"
              rel="noreferrer"
              className={`w-11 h-11 rounded-full border ${isDark ? 'border-[#2E2C28] bg-[#201F1C]/80 text-[#FAF9F5] hover:border-[#CC785C]' : 'border-[#EAE4DC] bg-[#FAF9F5]/90 text-[#141413] hover:border-[#CC785C] hover:bg-[#F5F0E8]'} backdrop-blur-xs flex items-center justify-center transition-all shadow-2xs hover:scale-105 active:scale-95`}
              title={`WhatsApp: ${employee.whatsapp_number}`}
              aria-label="Message on WhatsApp"
            >
              <MessageSquare size={16} />
            </a>
          )}

          {/* Schedule Meeting action */}
          {employee.calendar_url && (
            <a
              href={employee.calendar_url}
              target="_blank"
              rel="noreferrer"
              onClick={() => handleContactClick('calendar')}
              className={`w-11 h-11 rounded-full border ${isDark ? 'border-[#2E2C28] bg-[#201F1C]/80 text-[#FAF9F5] hover:border-[#CC785C]' : 'border-[#EAE4DC] bg-[#FAF9F5]/90 text-[#141413] hover:border-[#CC785C] hover:bg-[#F5F0E8]'} backdrop-blur-xs flex items-center justify-center transition-all shadow-2xs hover:scale-105 active:scale-95`}
              title="Schedule Intro Call"
              aria-label="Schedule Meeting"
            >
              <Calendar size={16} />
            </a>
          )}
        </div>

        {/* Embedded QR Code Card + SCAN TO CONNECT (matching screenshot) */}
        <div className="flex flex-col items-center justify-center shrink-0 mb-3 relative z-10">
          <div 
            onClick={() => setShowQrModal(true)}
            title="Click to enlarge QR Code"
            className={`p-3 rounded-2xl border ${isDark ? 'bg-[#141413]/90 border-[#2E2C28]' : 'bg-[#FFFFFF]/90 border-[#EAE4DC]'} backdrop-blur-xs shadow-2xs cursor-pointer hover:border-[#CC785C] transition-all`}
          >
            {qrDataUrl ? (
              <img
                src={qrDataUrl}
                alt={`QR code for ${employee.full_name}`}
                className="w-28 h-28 sm:w-32 sm:h-32 object-contain rounded-lg"
              />
            ) : (
              <div className="w-28 h-28 sm:w-32 sm:h-32 bg-[#FAF9F5] animate-pulse rounded-lg" />
            )}
          </div>
          <p className="text-[10px] font-mono tracking-[0.25em] text-[#8E8B82] uppercase mt-2 select-none font-medium">
            SCAN TO CONNECT
          </p>
        </div>

        {/* Quick Utility Strip: Offline Wallet Pass */}
        <div className="flex items-center justify-center gap-3 shrink-0 py-1 border-t border-black/5 dark:border-white/5 relative z-10">
          <button
            onClick={handleDownloadWalletPass}
            className={`text-[11px] font-medium ${accentColor} hover:underline transition-colors cursor-pointer flex items-center gap-1.5`}
          >
            <CreditCard size={12} />
            <span>Save Offline Pass</span>
          </button>
        </div>

        {/* Bottom: Subtle Brand Footprint */}
        <div className="pt-1.5 text-center shrink-0 relative z-10">
          <p className="text-[10px] font-sans text-[#8E8B82] tracking-wider uppercase">
            {company?.company_name || 'Zuntra Digital'} Cards
          </p>
        </div>
      </div>

      {/* Dynamic QR Code Modal */}
      {showQrModal && (
        <div className="fixed inset-0 z-50 bg-[#141413]/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className={`${isDark ? 'bg-[#171614] border-[#2D2B28]' : 'bg-[#FFFFFF] border-[#E6DFD8]'} border rounded-2xl w-full max-w-xs p-6 shadow-xl text-center relative animate-fade-in`}>
            <button
              onClick={() => setShowQrModal(false)}
              className={`absolute top-4 right-4 p-1 rounded-lg ${textMuted} hover:${textPrimary} transition-colors`}
            >
              <X size={16} />
            </button>

            <span className={`text-[10px] font-mono uppercase tracking-widest ${accentColor} block mb-1`}>
              Scan to Connect
            </span>
            <h3 className={`font-serif text-lg ${textPrimary} mb-4`}>
              {employee.full_name}
            </h3>

            <div className={`p-3 rounded-xl border ${isDark ? 'bg-[#0C0B0A] border-[#2D2B28]' : 'bg-[#FAF9F5] border-[#E6DFD8]'} inline-block mb-4`}>
              {qrDataUrl && (
                <img
                  src={qrDataUrl}
                  alt={`QR for ${employee.full_name}`}
                  className="w-48 h-48 object-contain"
                />
              )}
            </div>

            <div className="flex gap-2 justify-center">
              <button
                onClick={handleDownloadQr}
                className="px-3.5 py-1.5 rounded-lg text-xs font-medium text-[#FAF9F5] bg-[#141413] hover:bg-[#252320] transition-colors cursor-pointer"
              >
                Download PNG
              </button>
              <button
                onClick={handleDownloadWalletPass}
                className="px-3.5 py-1.5 rounded-lg text-xs font-medium text-[#141413] bg-[#FAF9F5] border border-[#E6DFD8] hover:border-[#141413] transition-colors cursor-pointer"
              >
                Save Pass
              </button>
            </div>
          </div>
        </div>
      )}

      {/* NFC Tap Compatibility Modal */}
      {showNfcModal && (
        <div className="fixed inset-0 z-50 bg-[#141413]/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className={`${isDark ? 'bg-[#171614] border-[#2D2B28]' : 'bg-[#FFFFFF] border-[#E6DFD8]'} border rounded-2xl w-full max-w-sm p-6 shadow-xl relative animate-fade-in`}>
            <button
              onClick={() => setShowNfcModal(false)}
              className={`absolute top-4 right-4 p-1 rounded-lg ${textMuted} hover:${textPrimary} transition-colors`}
            >
              <X size={16} />
            </button>

            <div className="flex items-center gap-2 mb-1 text-xs font-mono uppercase tracking-wider text-[#CC785C]">
              <Radio size={14} />
              <span>NFC Tap Enabled</span>
            </div>
            <h3 className={`font-serif text-lg ${textPrimary} mb-2`}>
              Physical Card & Tag Setup
            </h3>
            <p className={`text-xs ${textMuted} mb-4 leading-relaxed`}>
              This digital card URL can be written to any standard NTAG213/215/216 physical card, bamboo token, or metal badge. Tapping against an iPhone or Android phone opens this card instantly with zero apps required.
            </p>

            <div className={`p-3 rounded-lg border ${isDark ? 'bg-[#0C0B0A] border-[#2D2B28]' : 'bg-[#FAF9F5] border-[#E6DFD8]'} mb-4`}>
              <span className={`text-[10px] font-mono ${textMuted} block mb-1`}>NFC Direct URL Target:</span>
              <div className={`font-mono text-xs ${textPrimary} truncate select-all`}>
                {window.location.origin}/card/{employee.slug}
              </div>
            </div>

            <button
              onClick={() => {
                navigator.clipboard.writeText(`${window.location.origin}/card/${employee.slug}`);
                showToast('NFC URL copied to clipboard');
                setShowNfcModal(false);
              }}
              className="w-full py-2.5 rounded-xl bg-[#141413] text-[#FAF9F5] text-xs font-medium uppercase tracking-wider transition-colors cursor-pointer"
            >
              Copy NFC Target URL
            </button>
          </div>
        </div>
      )}

      {/* Multi-Theme Selector Modal */}
      {showThemeModal && (
        <div className="fixed inset-0 z-50 bg-[#141413]/70 backdrop-blur-xs flex items-center justify-center p-4 animate-fade-in">
          <div className={`${isDark ? 'bg-[#181715] border-[#2E2C28]' : 'bg-[#FFFFFF] border-[#E6DFD8]'} border rounded-2xl w-full max-w-sm p-5 shadow-2xl relative`}>
            <div className="flex items-center justify-between pb-3 mb-4 border-b border-black/10 dark:border-white/10">
              <div className="flex items-center gap-2">
                <Palette size={16} style={{ color: currentTheme.accent }} />
                <h3 className={`font-serif text-base ${currentTheme.textPrimary}`}>
                  Background Themes
                </h3>
              </div>
              <button
                onClick={() => setShowThemeModal(false)}
                className={`p-1 rounded-lg ${textMuted} hover:${textPrimary} cursor-pointer`}
              >
                <X size={16} />
              </button>
            </div>

            <p className={`text-xs ${textMuted} mb-3.5`}>
              Choose from 6 ambient atmospheric background themes:
            </p>

            <div className="grid grid-cols-2 gap-2.5">
              {Object.values(THEMES).map((t) => (
                <button
                  key={t.id}
                  onClick={() => {
                    setTheme(t.id);
                    showToast(`Applied ${t.name}`);
                    setShowThemeModal(false);
                  }}
                  className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between h-20 relative overflow-hidden ${
                    currentTheme.id === t.id
                      ? 'border-2 shadow-md ring-2 ring-offset-1'
                      : isDark
                      ? 'border-[#2E2C28] hover:border-[#4A4742]'
                      : 'border-[#E6DFD8] hover:border-[#141413]'
                  } ${t.bgBase}`}
                  style={{
                    borderColor: currentTheme.id === t.id ? t.accent : undefined,
                  }}
                >
                  <div className="flex items-center justify-between w-full">
                    <div
                      className="w-4 h-4 rounded-full border border-white/20 shadow-2xs"
                      style={{ backgroundColor: t.accent }}
                    />
                    {currentTheme.id === t.id && (
                      <Check size={14} className={t.isDark ? 'text-white' : 'text-black'} />
                    )}
                  </div>
                  <div>
                    <div className={`text-xs font-medium leading-none ${t.textPrimary}`}>
                      {t.name}
                    </div>
                    <div className={`text-[10px] truncate mt-1 ${t.textMuted}`}>
                      {t.subtitle}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
