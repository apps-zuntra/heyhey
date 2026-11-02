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
import { publicCardUrl, safeWebUrl } from '../../utils/presentation';
import { MinimalCard } from './templates/MinimalCard';
import { BannerCard } from './templates/BannerCard';
import { ShowcaseCard } from './templates/ShowcaseCard';
import { ExecutiveCard } from './templates/ExecutiveCard';
import { CreatorCard } from './templates/CreatorCard';
import { ConsultantCard } from './templates/ConsultantCard';
import { EventPassCard } from './templates/EventPassCard';
import { LocalBusinessCard } from './templates/LocalBusinessCard';
import { AgencyCard } from './templates/AgencyCard';
import { ConnectionCard } from './templates/ConnectionCard';
import { IdentityCard } from './templates/IdentityCard';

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
  const [loadError, setLoadError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [loading, setLoading] = useState(!previewEmployee);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [theme, setTheme] = useState<string>(previewEmployee?.theme_preference || 'ivory');
  const [servingCached, setServingCached] = useState(false);

  /* ─── Sync preview props ─────────────────────────────────────── */
  useEffect(() => {
    if (isPreview && previewEmployee) {
      setEmployee(previewEmployee);
      setTheme(previewEmployee.theme_preference || 'ivory');
    }
  }, [isPreview, previewEmployee?.theme_preference, previewEmployee?.card_template, previewEmployee]);

  useEffect(() => {
    if (isPreview && previewCompany) setCompany(previewCompany);
  }, [isPreview, previewCompany]);

  /* ─── Load card data ─────────────────────────────────────────── */
  useEffect(() => {
    if (isPreview) return;
    let mounted = true;
    const load = async () => {
      setLoading(true);
      setLoadError('');
      try {
        const card = await dataStore.getPublicCard(slug);
        const emp = card?.employee || null;
        const comp = card?.company || null;

        if (mounted) {
          setEmployee(emp);
          setCompany(comp);
          setServingCached(false);
          if (emp && comp) {
            try { localStorage.setItem(`zuntra_public_card:${slug}`, JSON.stringify({ employee: emp, company: comp, cachedAt: Date.now() })); } catch { /* offline cache is optional */ }
          }
          if (emp?.theme_preference) setTheme(emp.theme_preference);
          else if (comp?.default_theme) setTheme(comp.default_theme);

          if (emp?.is_active && comp) {
            updateCardSEO(emp, comp);
            let visitorId = '';
            try { visitorId = sessionStorage.getItem('zuntra_public_session') || crypto.randomUUID(); sessionStorage.setItem('zuntra_public_session', visitorId); } catch { visitorId = 'anonymous-session'; }
            const query = new URLSearchParams(window.location.search);
            let source = query.get('utm_source') || 'direct';
            if (source === 'direct' && document.referrer) { try { source = new URL(document.referrer).hostname || 'referral'; } catch { source = 'referral'; } }
            dataStore.logEvent(emp.id, 'view', {
              visitor_id: visitorId,
              source: source.slice(0, 120),
              device: window.matchMedia('(max-width: 640px)').matches ? 'mobile' : window.matchMedia('(max-width: 1024px)').matches ? 'tablet' : 'desktop',
            });
          }
        }
      } catch (err) {
        if (mounted) {
          try {
            const cached = JSON.parse(localStorage.getItem(`zuntra_public_card:${slug}`) || 'null');
            if (cached?.employee && cached?.company && Date.now() - Number(cached.cachedAt) < 7 * 86400000) {
              setEmployee(cached.employee); setCompany(cached.company); setTheme(cached.employee.theme_preference || cached.company.default_theme || 'ivory'); setServingCached(true);
            } else setLoadError(err instanceof Error ? err.message : 'This card could not be loaded. Please try again.');
          } catch { setLoadError(err instanceof Error ? err.message : 'This card could not be loaded. Please try again.'); }
        }
      } finally {
        if (mounted) setLoading(false);
      }
    };
    load();
    return () => { mounted = false; };
  }, [slug, isPreview, attempt]);

  /* ─── Generate QR ────────────────────────────────────────────── */
  useEffect(() => {
    if (!employee) return;
    const cardUrl = publicCardUrl(employee.slug);
    generateQrDataUrl(cardUrl, {
      width: 280,
      margin: 1,
      color: {
        dark: '#1c1c1e',
        light: '#FFFFFF',
      },
    }).then(setQrDataUrl);
  }, [employee, theme]);

  /* ─── Loading state ──────────────────────────────────────────── */
  if (loading) {
    return (
      <div className="h-[100dvh] w-full flex items-center justify-center bg-surface">
        <div className="w-6 h-6 rounded-full border-2 border-brand-blue border-t-transparent animate-spin" />
      </div>
    );
  }

  if (loadError) return <main className="min-h-screen bg-surface flex items-center justify-center p-6"><section className="bg-white rounded-2xl p-8 max-w-md space-y-4"><h1 className="text-2xl">Unable to load this card</h1><p role="alert">{loadError}</p><button className="btn btn-primary" onClick={() => setAttempt(n => n + 1)}>Try again</button></section></main>;

  /* ─── Not found ──────────────────────────────────────────────── */
  if (!employee) {
    return (
      <div className="h-[100dvh] w-full bg-surface flex items-center justify-center p-6">
        <div className="max-w-sm w-full bg-white border border-hairline rounded-2xl p-8 text-center shadow-sm">
          <div className="w-10 h-10 rounded-full bg-surface-yellow flex items-center justify-center mx-auto mb-3 text-steel">
            <AlertCircle size={20} />
          </div>
          <h2 className="font-sans text-xl text-ink mb-1 font-normal">Card Not Found</h2>
          <p className="text-xs text-slate mb-4">This digital business card does not exist or has moved.</p>
          <a href="/" className="inline-block px-4 py-2 text-xs uppercase tracking-wider text-ink bg-surface border border-hairline rounded-lg hover:border-ink transition-colors">
            Return Home
          </a>
        </div>
      </div>
    );
  }

  /* ─── Deactivated Employee / Offboarding State (PRD §6.8 & UX Flow §14) ─── */
  if (!employee.is_active && !isPreview) {
    const companyName = company?.company_name || 'the organization';
    const companySite = safeWebUrl(company?.website) || '/';

    return (
      <div className="min-h-[100dvh] w-full bg-surface flex items-center justify-center p-6 font-sans">
        <div className="max-w-md w-full bg-white border border-hairline rounded-3xl p-8 sm:p-10 text-center shadow-sm space-y-5">
          <div className="w-14 h-14 rounded-2xl bg-surface border border-hairline flex items-center justify-center mx-auto text-ink font-sans text-xl font-bold shadow-xs">
            {company?.logo_url ? (
              <img
                src={company.logo_url}
                alt={companyName}
                className="w-full h-full object-cover rounded-2xl"
                onError={(e) => { e.currentTarget.style.display = 'none'; }}
              />
            ) : (
              (companyName)?.[0] ?? '?'
            )}
          </div>

          <div>
            <span className="text-[10px] font-mono uppercase tracking-widest text-steel bg-surface px-2.5 py-1 rounded-full border border-hairline">
              Organizational Notice
            </span>
            <h2 className="font-sans text-2xl text-ink mt-3 font-normal tracking-tight">
              Notice of Departure
            </h2>
            <p className="text-xs text-slate mt-2 leading-relaxed">
              <strong className="text-ink">{employee.full_name}</strong> is no longer with <strong className="text-ink">{companyName}</strong>.
              This digital card and profile have been deactivated pursuant to corporate governance policies.
            </p>
          </div>

          <div className="p-4 bg-surface border border-hairline rounded-2xl text-left space-y-1.5 text-xs">
            <span className="text-[10px] font-mono uppercase tracking-wider text-steel font-semibold">
              General Business Inquiries
            </span>
            <div className="text-ink font-medium">{companyName} Head Office</div>
            {company?.website && safeWebUrl(company.website) && (
              <a
                href={safeWebUrl(company.website)!}
                target="_blank"
                rel="noreferrer"
                className="text-brand-blue hover:underline block font-mono text-[11px]"
              >
                {company.website.replace(/^https?:\/\//, '')}
              </a>
            )}
          </div>

          <div className="pt-2">
            <a
              href={companySite}
              className="inline-flex items-center justify-center w-full px-5 py-3 rounded-xl bg-ink text-surface hover:bg-[#2A2926] text-xs font-semibold tracking-wide uppercase transition-colors shadow-sm"
            >
              Visit {companyName} Main Site
            </a>
          </div>
        </div>
      </div>
    );
  }

  /* ─── Template dispatch ──────────────────────────────────────── */
  const template = employee.card_template || 'minimal';
  const cardType = employee.card_type || 'business';

  const sharedProps = {
    employee,
    company,
    theme,
    qrDataUrl,
    isPreview,
  };

  const offlineNotice = servingCached ? <p role="status" className="fixed inset-x-3 top-3 z-[200] mx-auto max-w-md rounded-xl bg-ink px-4 py-2 text-center text-xs text-white shadow-lg">Offline copy · reconnect to check for updates</p> : null;

  if (cardType === 'event_pass' || template === 'event_pass') {
    return <>{offlineNotice}<EventPassCard {...sharedProps} /></>;
  }

  if (cardType === 'product_showcase' || template === 'showcase') {
    return <>{offlineNotice}<ShowcaseCard {...sharedProps} /></>;
  }

  if (cardType === 'creator' || template === 'creator') {
    return <>{offlineNotice}<CreatorCard {...sharedProps} /></>;
  }

  switch (template) {
    case 'banner':
      return <>{offlineNotice}<BannerCard {...sharedProps} /></>;
    case 'executive':
      return <>{offlineNotice}<ExecutiveCard {...sharedProps} /></>;
    case 'consultant':
      return <>{offlineNotice}<ConsultantCard {...sharedProps} /></>;
    case 'local_business':
      return <>{offlineNotice}<LocalBusinessCard {...sharedProps} /></>;
    case 'agency':
      return <>{offlineNotice}<AgencyCard {...sharedProps} /></>;
    case 'connect':
    case 'scan_share':
    case 'photo':
    case 'company_card':
      return <>{offlineNotice}<ConnectionCard {...sharedProps} /></>;
    case 'portrait':
    case 'linen':
    case 'folio':
    case 'signal':
    case 'botanical':
    case 'compact':
    case 'monochrome':
    case 'atelier':
    case 'ledger':
    case 'blueprint':
    case 'terracotta':
    case 'coastal':
    case 'noir':
    case 'glass':
      return <>{offlineNotice}<IdentityCard {...sharedProps} /></>;
    case 'minimal':
    default:
      return <>{offlineNotice}<MinimalCard {...sharedProps} /></>;
  }
};
