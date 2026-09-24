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
  UserPlus,
  Send,
  X,
  ExternalLink,
  Ticket,
  ShoppingBag
} from 'lucide-react';
import { Employee, CompanySettings } from '../../types';
import { dataStore } from '../../lib/store';
import { downloadVCard } from '../../utils/vcard';
import { generateQrDataUrl, downloadQrCode } from '../../utils/qr';
import { updateCardSEO } from '../../utils/seo';
import { AuroraBackground } from './AuroraBackground';
import { resolveTheme } from '../../utils/themes';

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

  // Modals for NFC, QR, and Lead Exchange
  const [showNfcModal, setShowNfcModal] = useState(false);
  const [showQrModal, setShowQrModal] = useState(false);
  const [showExchangeModal, setShowExchangeModal] = useState(false);

  // Lead capture form state
  const [leadName, setLeadName] = useState('');
  const [leadEmail, setLeadEmail] = useState('');
  const [leadPhone, setLeadPhone] = useState('');
  const [leadCompany, setLeadCompany] = useState('');
  const [leadNote, setLeadNote] = useState('');
  const [sendingLead, setSendingLead] = useState(false);
  const [leadSubmitted, setLeadSubmitted] = useState(false);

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
        const emp = await dataStore.getEmployeeBySlug(slug);
        let comp: CompanySettings | null = null;
        if (emp) {
          comp = await dataStore.getCompanySettingsForEmployee(emp);
        } else {
          comp = await dataStore.getCompanySettings();
        }
        if (isMounted) {
          setEmployee(emp);
          setCompany(comp);
          if (emp?.theme_preference) {
            setTheme(emp.theme_preference);
          } else if (comp?.default_theme) {
            setTheme(comp.default_theme);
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

  const handleExchangeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!employee || !leadName.trim() || !leadEmail.trim()) return;

    setSendingLead(true);
    try {
      await dataStore.exchangeContact(employee.id, {
        employee_id: employee.id,
        name: leadName.trim(),
        email: leadEmail.trim(),
        phone: leadPhone.trim(),
        company: leadCompany.trim(),
        note: leadNote.trim(),
      });

      setLeadSubmitted(true);
      showToast(`Shared info with ${employee.full_name}!`);
      setTimeout(() => {
        setShowExchangeModal(false);
        setLeadSubmitted(false);
        setLeadName('');
        setLeadEmail('');
        setLeadPhone('');
        setLeadCompany('');
        setLeadNote('');
      }, 1500);
    } catch (err) {
      console.error('Failed to submit lead:', err);
      showToast('Failed to send contact info');
    } finally {
      setSendingLead(false);
    }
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
    ? `w-full max-w-[390px] h-full min-h-[600px] max-h-[720px] mx-auto ${bgCard} border rounded-2xl p-4 sm:p-5 flex flex-col justify-between overflow-hidden select-none relative shadow-sm`
    : `w-full sm:max-w-[400px] h-[100dvh] sm:h-auto sm:min-h-[660px] sm:max-h-[760px] mx-auto ${bgCard} border sm:rounded-[28px] sm:shadow-xl p-4 sm:p-5 flex flex-col justify-between overflow-hidden relative`;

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

        {/* Top: Logo + Harmonized Controls */}
        <div className="flex items-center justify-between shrink-0 pb-2 relative z-10 border-b border-black/[0.04] dark:border-white/[0.04]">
          <div className="flex items-center gap-2 max-w-[65%]">
            {company?.logo_url ? (
              <img
                src={company.logo_url}
                alt={company.company_name || 'Logo'}
                className="h-6 max-h-7 w-auto max-w-[140px] object-contain"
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

          <div className="flex items-center gap-1.5">
            {/* NFC Tap Shortcut - Harmonized Pill */}
            <button
              onClick={() => setShowNfcModal(true)}
              className={`h-7 px-2.5 rounded-full border text-[10px] font-medium flex items-center gap-1.5 transition-all shadow-2xs cursor-pointer ${
                isDark 
                  ? 'bg-[#1C1B18]/70 border-[#2E2C28] text-[#D5CEC5] hover:text-[#FAF9F5] hover:border-[#CC785C]' 
                  : 'bg-[#FFFFFF]/80 border-[#E6DFD8] text-[#6C6A64] hover:text-[#141413] hover:border-[#CC785C]'
              }`}
              title="NFC Tap Enabled"
            >
              <Radio size={12} style={{ color: currentTheme.accent }} />
              <span className="font-mono tracking-wider">NFC</span>
            </button>

            {/* Native Share - Harmonized Rounded Button */}
            <button
              onClick={handleShareCard}
              className={`h-7 w-7 rounded-full border flex items-center justify-center transition-all shadow-2xs cursor-pointer ${
                isDark 
                  ? 'bg-[#1C1B18]/70 border-[#2E2C28] text-[#D5CEC5] hover:text-[#FAF9F5] hover:border-[#CC785C]' 
                  : 'bg-[#FFFFFF]/80 border-[#E6DFD8] text-[#6C6A64] hover:text-[#141413] hover:border-[#CC785C]'
              }`}
              title="Share card"
            >
              {copiedLink ? <Check size={12} className={accentColor} /> : <Share2 size={12} />}
            </button>
          </div>
        </div>

        {/* Dynamic Card Profile Section by Archetype */}
        <div className="flex flex-col items-center text-center pt-1.5 pb-1 relative z-10 shrink-0 w-full">
          {/* 1. EVENT & SPEAKER PASS ARCHETYPE */}
          {employee.card_type === 'event_pass' ? (
            <div className="w-full flex flex-col items-center">
              {/* Event Lanyard Ribbon */}
              <div className="flex items-center justify-between w-full px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-600 dark:text-amber-400 font-mono text-[9px] font-bold tracking-wider uppercase mb-2">
                <span className="flex items-center gap-1.5">
                  <Ticket size={11} />
                  <span>{employee.event_details?.pass_role || 'Attendee Pass'}</span>
                </span>
                <span>#{employee.event_details?.ticket_code || employee.employee_id}</span>
              </div>

              {/* Speaker Headshot with Halo */}
              <div className={`w-[84px] h-[84px] sm:w-[92px] sm:h-[92px] rounded-full overflow-hidden border-2 ${isDark ? 'border-amber-500/40 bg-[#201F1C]' : 'border-amber-500/40 bg-[#FAF9F5]'} p-0.5 shadow-sm mb-2 shrink-0 transition-transform hover:scale-[1.02]`}>
                {employee.profile_photo_url ? (
                  <img
                    src={employee.profile_photo_url}
                    alt={employee.full_name}
                    className="w-full h-full object-cover rounded-full"
                  />
                ) : (
                  <div className={`w-full h-full flex items-center justify-center ${isDark ? 'bg-[#252320] text-[#FAF9F5]' : 'bg-[#F5F0E8] text-[#141413]'} font-serif text-2xl font-medium rounded-full`}>
                    {initials}
                  </div>
                )}
              </div>

              <h1 className={`font-serif text-[22px] sm:text-[24px] ${textPrimary} font-normal tracking-tight leading-snug mb-0.5`}>
                {employee.full_name}
              </h1>

              <p className={`font-sans text-xs font-semibold ${accentColor} leading-tight mb-1`}>
                {employee.job_title}
              </p>

              <div className={`text-[10px] font-mono ${textMuted} tracking-wide uppercase px-2 py-0.5 rounded bg-black/5 dark:bg-white/5`}>
                {employee.event_details?.event_name || company?.company_name} • {employee.event_details?.event_dates || '2026'}
              </div>

              {employee.bio && (
                <p className={`text-[11px] ${textMuted} max-w-[290px] leading-relaxed mt-1.5 line-clamp-2`}>
                  {employee.bio}
                </p>
              )}
            </div>
          ) : employee.card_type === 'product_showcase' ? (
            /* 2. PRODUCT / ASSET SHOWCASE ARCHETYPE */
            <div className="w-full flex flex-col items-center">
              {/* Product Hero Shot */}
              <div className="w-full h-26 sm:h-28 rounded-xl overflow-hidden border border-black/10 dark:border-white/10 relative mb-2 shadow-xs group">
                <img
                  src={employee.profile_photo_url || 'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?q=80&w=600&auto=format&fit=crop'}
                  alt={employee.full_name}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
                {employee.product_details?.price_label && (
                  <div className="absolute bottom-2 left-2 bg-[#141413]/85 backdrop-blur-xs text-[#FAF9F5] px-2.5 py-0.5 rounded-full font-mono text-[10px] font-bold shadow-xs">
                    {employee.product_details.price_label}
                  </div>
                )}
              </div>

              <h1 className={`font-serif text-[20px] sm:text-[22px] ${textPrimary} font-normal tracking-tight leading-snug mb-0.5 truncate max-w-full`}>
                {employee.product_details?.item_name || employee.full_name}
              </h1>

              <p className={`font-sans text-xs ${accentColor} font-medium leading-tight mb-1 truncate max-w-[300px]`}>
                {employee.product_details?.tagline || employee.job_title}
              </p>

              {/* Highlight chips */}
              {employee.product_details?.highlights && employee.product_details.highlights.length > 0 && (
                <div className="flex flex-wrap items-center justify-center gap-1 my-1">
                  {employee.product_details.highlights.slice(0, 3).map((h, i) => (
                    <span key={i} className="text-[9px] font-mono px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20 font-medium">
                      {h}
                    </span>
                  ))}
                </div>
              )}
            </div>
          ) : employee.card_type === 'creator' ? (
            /* 3. CREATOR & PORTFOLIO ARCHETYPE */
            <div className="w-full flex flex-col items-center">
              <div className={`w-[84px] h-[84px] sm:w-[90px] sm:h-[90px] rounded-full overflow-hidden border-2 ${isDark ? 'border-indigo-500/40 bg-[#201F1C]' : 'border-indigo-500/40 bg-[#FAF9F5]'} p-0.5 shadow-sm mb-2 shrink-0 transition-transform hover:scale-[1.02]`}>
                {employee.profile_photo_url ? (
                  <img
                    src={employee.profile_photo_url}
                    alt={employee.full_name}
                    className="w-full h-full object-cover rounded-full"
                  />
                ) : (
                  <div className={`w-full h-full flex items-center justify-center ${isDark ? 'bg-[#252320] text-[#FAF9F5]' : 'bg-[#F5F0E8] text-[#141413]'} font-serif text-2xl font-medium rounded-full`}>
                    {initials}
                  </div>
                )}
              </div>

              <h1 className={`font-serif text-[22px] sm:text-[24px] ${textPrimary} font-normal tracking-tight leading-snug mb-0.5`}>
                {employee.full_name}
              </h1>

              <p className="font-mono text-[10px] tracking-wider uppercase font-semibold text-indigo-600 dark:text-indigo-400 mb-1">
                {employee.creator_details?.creator_badge || employee.job_title}
              </p>

              {employee.creator_details?.featured_project_title && (
                <a
                  href={employee.creator_details.featured_project_url || '#'}
                  target="_blank"
                  rel="noreferrer"
                  className="w-full max-w-[280px] px-2.5 py-1.5 rounded-lg border border-indigo-500/20 bg-indigo-500/5 hover:bg-indigo-500/10 transition-colors flex items-center justify-between text-left text-xs mb-1"
                >
                  <span className="truncate text-[10px] font-medium text-[#141413] dark:text-[#FAF9F5]">
                    ✨ {employee.creator_details.featured_project_title}
                  </span>
                  <ExternalLink size={11} className="text-[#8E8B82] shrink-0 ml-1" />
                </a>
              )}
            </div>
          ) : (
            /* 4. DIGITAL BUSINESS CARD ARCHETYPE (DEFAULT) */
            <div className="w-full flex flex-col items-center">
              <div className={`w-[92px] h-[92px] sm:w-[100px] sm:h-[100px] rounded-full overflow-hidden border-2 ${isDark ? 'border-[#2D2B28] bg-[#201F1C]' : 'border-[#E6DFD8] bg-[#FAF9F5]'} p-0.5 shadow-sm mb-2 shrink-0 transition-transform hover:scale-[1.02]`}>
                {employee.profile_photo_url ? (
                  <img
                    src={employee.profile_photo_url}
                    alt={employee.full_name}
                    className="w-full h-full object-cover rounded-full"
                  />
                ) : (
                  <div className={`w-full h-full flex items-center justify-center ${isDark ? 'bg-[#252320] text-[#FAF9F5]' : 'bg-[#F5F0E8] text-[#141413]'} font-serif text-2xl font-medium rounded-full`}>
                    {initials}
                  </div>
                )}
              </div>

              <h1 className={`font-serif text-[23px] sm:text-[25px] ${textPrimary} font-normal tracking-tight leading-snug mb-0.5`}>
                {employee.full_name}
              </h1>

              <p className={`font-sans text-xs sm:text-[13px] font-medium ${accentColor} leading-tight mb-0.5`}>
                {employee.job_title}
              </p>

              <p className={`font-sans text-[10px] ${textMuted} uppercase tracking-wider font-semibold`}>
                {company?.company_name || 'Zuntra Digital'} {employee.department_name ? `• ${employee.department_name}` : ''}
              </p>

              {employee.bio && (
                <p className={`text-[11px] ${textMuted} max-w-[290px] leading-relaxed mt-1 line-clamp-2`}>
                  {employee.bio}
                </p>
              )}
            </div>
          )}
        </div>

        {/* Unified Action Hierarchy: Primary CTA + Labeled Channels */}
        <div className="w-full space-y-2.5 relative z-10 shrink-0">
          {/* Dual Action Buttons */}
          <div className="grid grid-cols-2 gap-2 w-full">
            {employee.card_type === 'product_showcase' ? (
              <>
                <button
                  onClick={() => {
                    setLeadNote(`Inquiry regarding ${employee.product_details?.item_name || employee.full_name}`);
                    setShowExchangeModal(true);
                  }}
                  className={`flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-full ${ctaBtn} active:scale-[0.98] transition-all text-[11px] font-semibold tracking-wider uppercase cursor-pointer shadow-xs`}
                >
                  <ShoppingBag size={13} />
                  <span className="truncate">{employee.product_details?.cta_label || 'Inquire & Tour'}</span>
                </button>

                <a
                  href={employee.product_details?.brochure_url || employee.website_url || '#'}
                  target="_blank"
                  rel="noreferrer"
                  className={`flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-full border text-[11px] font-semibold tracking-wider uppercase cursor-pointer transition-all active:scale-[0.98] shadow-xs ${
                    isDark
                      ? 'bg-[#1C1B18]/85 border-[#2E2C28] text-[#FAF9F5] hover:border-[#CC785C]'
                      : 'bg-white/90 border-[#E6DFD8] text-[#141413] hover:border-[#CC785C]'
                  }`}
                >
                  <ExternalLink size={13} style={{ color: currentTheme.accent }} />
                  <span className="truncate">View Specs</span>
                </a>
              </>
            ) : (
              <>
                <button
                  onClick={handleSaveContact}
                  className={`flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-full ${ctaBtn} active:scale-[0.98] transition-all text-[11px] font-semibold tracking-wider uppercase cursor-pointer shadow-xs`}
                >
                  <Download size={13} />
                  <span className="truncate">
                    {employee.card_type === 'event_pass' ? 'Save Pass' : 'Save Contact'}
                  </span>
                </button>

                <button
                  onClick={() => setShowExchangeModal(true)}
                  className={`flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-full border text-[11px] font-semibold tracking-wider uppercase cursor-pointer transition-all active:scale-[0.98] shadow-xs ${
                    isDark
                      ? 'bg-[#1C1B18]/85 border-[#2E2C28] text-[#FAF9F5] hover:border-[#CC785C]'
                      : 'bg-white/90 border-[#E6DFD8] text-[#141413] hover:border-[#CC785C]'
                  }`}
                >
                  <UserPlus size={13} style={{ color: currentTheme.accent }} />
                  <span className="truncate">
                    {employee.card_type === 'creator' ? 'Collab' : 'Connect'}
                  </span>
                </button>
              </>
            )}
          </div>

          {/* Labeled Quick Contact Channels (Filtered by Channel Visibility) */}
          <div className="flex items-center justify-around gap-1.5 px-1 py-0.5">
            {/* Call */}
            {employee.phone && employee.channel_visibility?.phone !== false && (
              <a
                href={`tel:${employee.phone.replace(/\s+/g, '')}`}
                onClick={() => handleContactClick('phone')}
                className="flex flex-col items-center gap-1 group cursor-pointer"
                title={`Call: ${employee.phone}`}
              >
                <div className={`w-11 h-11 rounded-full border ${isDark ? 'border-[#2E2C28] bg-[#201F1C]/80 text-[#FAF9F5] group-hover:border-[#CC785C]' : 'border-[#EAE4DC] bg-[#FAF9F5]/90 text-[#141413] group-hover:border-[#CC785C] group-hover:bg-[#F5F0E8]'} backdrop-blur-xs flex items-center justify-center transition-all shadow-2xs group-hover:scale-105 active:scale-95`}>
                  <Phone size={15} />
                </div>
                <span className={`text-[10px] font-medium tracking-wide ${textMuted} group-hover:${textPrimary} transition-colors`}>
                  Call
                </span>
              </a>
            )}

            {/* Email */}
            {employee.email && employee.channel_visibility?.email !== false && (
              <a
                href={`mailto:${employee.email}`}
                onClick={() => handleContactClick('email')}
                className="flex flex-col items-center gap-1 group cursor-pointer"
                title={`Email: ${employee.email}`}
              >
                <div className={`w-11 h-11 rounded-full border ${isDark ? 'border-[#2E2C28] bg-[#201F1C]/80 text-[#FAF9F5] group-hover:border-[#CC785C]' : 'border-[#EAE4DC] bg-[#FAF9F5]/90 text-[#141413] group-hover:border-[#CC785C] group-hover:bg-[#F5F0E8]'} backdrop-blur-xs flex items-center justify-center transition-all shadow-2xs group-hover:scale-105 active:scale-95`}>
                  <Mail size={15} />
                </div>
                <span className={`text-[10px] font-medium tracking-wide ${textMuted} group-hover:${textPrimary} transition-colors`}>
                  Email
                </span>
              </a>
            )}

            {/* LinkedIn */}
            {employee.linkedin_url && employee.channel_visibility?.linkedin !== false && (
              <a
                href={employee.linkedin_url}
                target="_blank"
                rel="noreferrer"
                onClick={() => handleContactClick('linkedin')}
                className="flex flex-col items-center gap-1 group cursor-pointer"
                title="LinkedIn Profile"
              >
                <div className={`w-11 h-11 rounded-full border ${isDark ? 'border-[#2E2C28] bg-[#201F1C]/80 text-[#FAF9F5] group-hover:border-[#CC785C]' : 'border-[#EAE4DC] bg-[#FAF9F5]/90 text-[#141413] group-hover:border-[#CC785C] group-hover:bg-[#F5F0E8]'} backdrop-blur-xs flex items-center justify-center transition-all shadow-2xs group-hover:scale-105 active:scale-95`}>
                  <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24">
                    <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z"/>
                  </svg>
                </div>
                <span className={`text-[10px] font-medium tracking-wide ${textMuted} group-hover:${textPrimary} transition-colors`}>
                  LinkedIn
                </span>
              </a>
            )}

            {/* WhatsApp */}
            {employee.whatsapp_number && employee.channel_visibility?.whatsapp !== false && (
              <a
                href={`https://wa.me/${employee.whatsapp_number.replace(/[^0-9]/g, '')}`}
                target="_blank"
                rel="noreferrer"
                className="flex flex-col items-center gap-1 group cursor-pointer"
                title={`WhatsApp: ${employee.whatsapp_number}`}
              >
                <div className={`w-11 h-11 rounded-full border ${isDark ? 'border-[#2E2C28] bg-[#201F1C]/80 text-[#FAF9F5] group-hover:border-[#CC785C]' : 'border-[#EAE4DC] bg-[#FAF9F5]/90 text-[#141413] group-hover:border-[#CC785C] group-hover:bg-[#F5F0E8]'} backdrop-blur-xs flex items-center justify-center transition-all shadow-2xs group-hover:scale-105 active:scale-95`}>
                  <MessageSquare size={15} />
                </div>
                <span className={`text-[10px] font-medium tracking-wide ${textMuted} group-hover:${textPrimary} transition-colors`}>
                  Message
                </span>
              </a>
            )}

            {/* Calendar */}
            {employee.calendar_url && employee.channel_visibility?.calendar !== false && (
              <a
                href={employee.calendar_url}
                target="_blank"
                rel="noreferrer"
                onClick={() => handleContactClick('calendar')}
                className="flex flex-col items-center gap-1 group cursor-pointer"
                title="Book Meeting"
              >
                <div className={`w-11 h-11 rounded-full border ${isDark ? 'border-[#2E2C28] bg-[#201F1C]/80 text-[#FAF9F5] group-hover:border-[#CC785C]' : 'border-[#EAE4DC] bg-[#FAF9F5]/90 text-[#141413] group-hover:border-[#CC785C] group-hover:bg-[#F5F0E8]'} backdrop-blur-xs flex items-center justify-center transition-all shadow-2xs group-hover:scale-105 active:scale-95`}>
                  <Calendar size={15} />
                </div>
                <span className={`text-[10px] font-medium tracking-wide ${textMuted} group-hover:${textPrimary} transition-colors`}>
                  Book
                </span>
              </a>
            )}
          </div>
        </div>

        {/* Direct Scannable QR Code (Prominent, Centered, Instant Scan) */}
        <div className="flex flex-col items-center justify-center shrink-0 relative z-10">
          <div 
            onClick={() => setShowQrModal(true)}
            title="Tap for full-screen view"
            className={`p-2.5 rounded-2xl border ${
              isDark ? 'bg-white border-white/20' : 'bg-white border-[#E6DFD8]'
            } shadow-sm transition-all hover:scale-[1.02] cursor-pointer group`}
          >
            {qrDataUrl ? (
              <img
                src={qrDataUrl}
                alt={`QR code for ${employee.full_name}`}
                className="w-22 h-22 sm:w-24 sm:h-24 object-contain rounded-lg"
              />
            ) : (
              <div className="w-22 h-22 sm:w-24 sm:h-24 bg-[#FAF9F5] animate-pulse rounded-lg" />
            )}
          </div>
          <p className="text-[10px] font-mono tracking-[0.2em] text-[#8E8B82] uppercase mt-1.5 font-medium select-none">
            {employee.card_type === 'event_pass'
              ? 'FAST PASS SCAN'
              : employee.card_type === 'product_showcase'
              ? 'SCAN TO VIEW ASSET'
              : employee.card_type === 'creator'
              ? 'SCAN TO EXPLORE'
              : 'SCAN TO CONNECT'}
          </p>
        </div>

        {/* Bottom: Subtle Brand Footprint */}
        <div className="text-center shrink-0 relative z-10 pt-1">
          <p className="text-[10px] font-sans text-[#8E8B82] tracking-wider uppercase">
            {company?.company_name || 'Zuntra Digital'}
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

      {/* Exchange Contact / Lead Capture Modal */}
      {showExchangeModal && (
        <div className="fixed inset-0 z-50 bg-[#141413]/70 backdrop-blur-xs flex items-center justify-center p-4 animate-fade-in">
          <div className={`${isDark ? 'bg-[#181715] border-[#2E2C28]' : 'bg-[#FFFFFF] border-[#E6DFD8]'} border rounded-2xl w-full max-w-sm p-5 shadow-2xl relative`}>
            <div className="flex items-center justify-between pb-3 mb-3 border-b border-black/10 dark:border-white/10">
              <div className="flex items-center gap-2.5">
                <div
                  className="w-8 h-8 rounded-full flex items-center justify-center shrink-0"
                  style={{ backgroundColor: `${currentTheme.accent}20` }}
                >
                  <UserPlus size={15} style={{ color: currentTheme.accent }} />
                </div>
                <div>
                  <h3 className={`font-serif text-base leading-tight ${textPrimary}`}>
                    Connect
                  </h3>
                  <p className={`text-[10px] ${textMuted}`}>
                    Share your contact info with {employee?.full_name}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowExchangeModal(false)}
                className={`p-1 rounded-lg ${textMuted} hover:${textPrimary} cursor-pointer transition-colors`}
              >
                <X size={16} />
              </button>
            </div>

            {leadSubmitted ? (
              <div className="py-6 text-center space-y-2 animate-fade-in">
                <div
                  className="w-12 h-12 rounded-full mx-auto flex items-center justify-center"
                  style={{ backgroundColor: `${currentTheme.accent}20` }}
                >
                  <Check size={22} style={{ color: currentTheme.accent }} />
                </div>
                <h4 className={`font-serif text-base ${textPrimary}`}>
                  Contact Details Sent!
                </h4>
                <p className={`text-xs ${textMuted}`}>
                  {employee?.full_name} will be in touch with you shortly.
                </p>
              </div>
            ) : (
              <form onSubmit={handleExchangeSubmit} className="space-y-3">
                <div>
                  <label className={`block text-[11px] font-medium mb-1 ${textPrimary}`}>
                    Your Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={leadName}
                    onChange={(e) => setLeadName(e.target.value)}
                    placeholder="Jane Doe"
                    className={`w-full h-9 px-3 text-xs rounded-lg border ${
                      isDark 
                        ? 'bg-[#1F1E1B] border-[#2E2C28] text-[#FAF9F5]' 
                        : 'bg-[#FAF9F5] border-[#E6DFD8] text-[#141413]'
                    } focus:outline-hidden focus:border-[#CC785C]`}
                  />
                </div>

                <div>
                  <label className={`block text-[11px] font-medium mb-1 ${textPrimary}`}>
                    Your Email Address *
                  </label>
                  <input
                    type="email"
                    required
                    value={leadEmail}
                    onChange={(e) => setLeadEmail(e.target.value)}
                    placeholder="jane@company.com"
                    className={`w-full h-9 px-3 text-xs rounded-lg border ${
                      isDark 
                        ? 'bg-[#1F1E1B] border-[#2E2C28] text-[#FAF9F5]' 
                        : 'bg-[#FAF9F5] border-[#E6DFD8] text-[#141413]'
                    } focus:outline-hidden focus:border-[#CC785C]`}
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className={`block text-[11px] font-medium mb-1 ${textPrimary}`}>
                      Phone Number
                    </label>
                    <input
                      type="tel"
                      value={leadPhone}
                      onChange={(e) => setLeadPhone(e.target.value)}
                      placeholder="+1 (555) 000-0000"
                      className={`w-full h-9 px-3 text-xs rounded-lg border ${
                        isDark 
                          ? 'bg-[#1F1E1B] border-[#2E2C28] text-[#FAF9F5]' 
                          : 'bg-[#FAF9F5] border-[#E6DFD8] text-[#141413]'
                      } focus:outline-hidden focus:border-[#CC785C]`}
                    />
                  </div>

                  <div>
                    <label className={`block text-[11px] font-medium mb-1 ${textPrimary}`}>
                      Company / Role
                    </label>
                    <input
                      type="text"
                      value={leadCompany}
                      onChange={(e) => setLeadCompany(e.target.value)}
                      placeholder="Acme Corp"
                      className={`w-full h-9 px-3 text-xs rounded-lg border ${
                        isDark 
                          ? 'bg-[#1F1E1B] border-[#2E2C28] text-[#FAF9F5]' 
                          : 'bg-[#FAF9F5] border-[#E6DFD8] text-[#141413]'
                      } focus:outline-hidden focus:border-[#CC785C]`}
                    />
                  </div>
                </div>

                <div>
                  <label className={`block text-[11px] font-medium mb-1 ${textPrimary}`}>
                    Note / Context
                  </label>
                  <input
                    type="text"
                    value={leadNote}
                    onChange={(e) => setLeadNote(e.target.value)}
                    placeholder="Met at conference / Interested in partnership"
                    className={`w-full h-9 px-3 text-xs rounded-lg border ${
                      isDark 
                        ? 'bg-[#1F1E1B] border-[#2E2C28] text-[#FAF9F5]' 
                        : 'bg-[#FAF9F5] border-[#E6DFD8] text-[#141413]'
                    } focus:outline-hidden focus:border-[#CC785C]`}
                  />
                </div>

                <button
                  type="submit"
                  disabled={sendingLead}
                  className={`w-full py-2.5 rounded-full ${ctaBtn} text-xs font-semibold uppercase tracking-wider cursor-pointer transition-all flex items-center justify-center gap-1.5 mt-2 disabled:opacity-50`}
                >
                  <Send size={13} />
                  <span>{sendingLead ? 'Sending...' : 'Send My Info'}</span>
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* End Modals */}
    </div>
  );
};
