/**
 * PublicCard — Template Router
 * Loads card data and dispatches to the correct card template
 * based on employee.card_template ('minimal' | 'banner').
 * Default is 'minimal' (aurora/frosted glass).
 */
import React, { useEffect, useState } from 'react';
import { AlertCircle } from 'lucide-react';
import { Employee, CompanySettings } from '../../types';
import { dataStore } from '../../lib/store';
import { generateQrDataUrl } from '../../utils/qr';
import { updateCardSEO } from '../../utils/seo';
import { resolveTheme } from '../../utils/themes';
import { MinimalCard } from './templates/MinimalCard';
import { BannerCard } from './templates/BannerCard';
import { ShowcaseCard } from './templates/ShowcaseCard';
import { ExecutiveCard } from './templates/ExecutiveCard';
import { CreatorCard } from './templates/CreatorCard';
import { ConsultantCard } from './templates/ConsultantCard';
import { EventPassCard } from './templates/EventPassCard';
import { LocalBusinessCard } from './templates/LocalBusinessCard';
import { AgencyCard } from './templates/AgencyCard';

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
  const [theme, setTheme] = useState<string>(previewEmployee?.theme_preference || 'ivory');

  /* ─── Sync preview props ─────────────────────────────────────── */
  useEffect(() => {
    if (isPreview && previewEmployee) {
      setEmployee(previewEmployee);
      if (previewEmployee.theme_preference) setTheme(previewEmployee.theme_preference);
    }
  }, [isPreview, previewEmployee]);

  useEffect(() => {
    if (isPreview && previewCompany) setCompany(previewCompany);
  }, [isPreview, previewCompany]);

  /* ─── Load card data ─────────────────────────────────────────── */
  useEffect(() => {
    if (isPreview) return;
    let mounted = true;
    const load = async () => {
      setLoading(true);
      try {
        const emp = await dataStore.getEmployeeBySlug(slug);
        let comp: CompanySettings | null = null;
        if (emp) comp = await dataStore.getCompanySettingsForEmployee(emp);
        else comp = await dataStore.getCompanySettings();

        if (mounted) {
          setEmployee(emp);
          setCompany(comp);
          if (emp?.theme_preference) setTheme(emp.theme_preference);
          else if (comp?.default_theme) setTheme(comp.default_theme);

          if (emp?.is_active) {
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
        if (mounted) setLoading(false);
      }
    };
    load();
    return () => { mounted = false; };
  }, [slug, isPreview]);

  /* ─── Generate QR ────────────────────────────────────────────── */
  useEffect(() => {
    if (!employee) return;
    const cardUrl = `${window.location.origin}/card/${employee.slug}`;
    const t = resolveTheme(theme);
    generateQrDataUrl(cardUrl, {
      width: 280,
      margin: 1,
      color: {
        dark: t.isDark ? '#FFFFFF' : '#141413',
        light: t.isDark ? '#181715' : '#FFFFFF',
      },
    }).then(setQrDataUrl);
  }, [employee, theme]);

  /* ─── Loading state ──────────────────────────────────────────── */
  if (loading) {
    return (
      <div className="h-[100dvh] w-full flex items-center justify-center bg-[#FAF9F5]">
        <div className="w-6 h-6 rounded-full border-2 border-[#CC785C] border-t-transparent animate-spin" />
      </div>
    );
  }

  /* ─── Not found ──────────────────────────────────────────────── */
  if (!employee) {
    return (
      <div className="h-[100dvh] w-full bg-[#FAF9F5] flex items-center justify-center p-6">
        <div className="max-w-sm w-full bg-white border border-[#E6DFD8] rounded-2xl p-8 text-center shadow-sm">
          <div className="w-10 h-10 rounded-full bg-[#F5F0E8] flex items-center justify-center mx-auto mb-3 text-[#8E8B82]">
            <AlertCircle size={20} />
          </div>
          <h2 className="font-serif text-xl text-[#141413] mb-1 font-normal">Card Not Found</h2>
          <p className="text-xs text-[#6C6A64] mb-4">This digital business card does not exist or has moved.</p>
          <a href="/" className="inline-block px-4 py-2 text-xs uppercase tracking-wider text-[#141413] bg-[#FAF9F5] border border-[#E6DFD8] rounded-lg hover:border-[#141413] transition-colors">
            Return Home
          </a>
        </div>
      </div>
    );
  }

  /* ─── Deactivated Employee / Offboarding State (PRD §6.8 & UX Flow §14) ─── */
  if (!employee.is_active && !isPreview) {
    const companyName = company?.company_name || 'the organization';
    const companySite = company?.website || '/';

    return (
      <div className="min-h-[100dvh] w-full bg-[#FAF9F5] flex items-center justify-center p-6 font-sans">
        <div className="max-w-md w-full bg-white border border-[#E6DFD8] rounded-3xl p-8 sm:p-10 text-center shadow-sm space-y-5">
          <div className="w-14 h-14 rounded-2xl bg-[#FAF9F5] border border-[#E6DFD8] flex items-center justify-center mx-auto text-[#141413] font-serif text-xl font-bold shadow-xs">
            {company?.logo_url ? (
              <img src={company.logo_url} alt={companyName} className="w-full h-full object-cover rounded-2xl" />
            ) : (
              (companyName)[0]
            )}
          </div>

          <div>
            <span className="text-[10px] font-mono uppercase tracking-widest text-[#8E8B82] bg-[#FAF9F5] px-2.5 py-1 rounded-full border border-[#E6DFD8]">
              Organizational Notice
            </span>
            <h2 className="font-serif text-2xl text-[#141413] mt-3 font-normal tracking-tight">
              Notice of Departure
            </h2>
            <p className="text-xs text-[#6C6A64] mt-2 leading-relaxed">
              <strong className="text-[#141413]">{employee.full_name}</strong> is no longer with <strong className="text-[#141413]">{companyName}</strong>. 
              This digital card and profile have been deactivated pursuant to corporate governance policies.
            </p>
          </div>

          <div className="p-4 bg-[#FAF9F5] border border-[#E6DFD8] rounded-2xl text-left space-y-1.5 text-xs">
            <span className="text-[10px] font-mono uppercase tracking-wider text-[#8E8B82] font-semibold">
              General Business Inquiries
            </span>
            <div className="text-[#141413] font-medium">{companyName} Head Office</div>
            {company?.website && (
              <a 
                href={company.website} 
                target="_blank" 
                rel="noreferrer" 
                className="text-[#CC785C] hover:underline block font-mono text-[11px]"
              >
                {company.website.replace(/^https?:\/\//, '')}
              </a>
            )}
          </div>

          <div className="pt-2">
            <a
              href={companySite}
              className="inline-flex items-center justify-center w-full px-5 py-3 rounded-xl bg-[#141413] text-[#FAF9F5] hover:bg-[#2A2926] text-xs font-semibold tracking-wide uppercase transition-colors shadow-sm"
            >
              Visit {companyName} Main Site
            </a>
          </div>
        </div>
      </div>
    );
  }

  /* ─── Template dispatch ──────────────────────────────────────── */
  const template = employee.card_template ?? 'minimal';

  const sharedProps = {
    employee,
    company,
    theme,
    qrDataUrl,
    isPreview,
  };

  switch (template) {
    case 'banner':
      return <BannerCard {...sharedProps} />;
    case 'showcase':
      return <ShowcaseCard {...sharedProps} />;
    case 'executive':
      return <ExecutiveCard {...sharedProps} />;
    case 'creator':
      return <CreatorCard {...sharedProps} />;
    case 'consultant':
      return <ConsultantCard {...sharedProps} />;
    case 'event_pass':
      return <EventPassCard {...sharedProps} />;
    case 'local_business':
      return <LocalBusinessCard {...sharedProps} />;
    case 'agency':
      return <AgencyCard {...sharedProps} />;
    case 'minimal':
    default:
      return <MinimalCard {...sharedProps} />;
  }
};
