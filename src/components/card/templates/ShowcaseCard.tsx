import React, { useState } from 'react';
import { Share2, ArrowRight, FileText, Check, ChevronRight } from 'lucide-react';
import { Employee, CompanySettings } from '../../../types';
import { CardShell } from '../CardShell';
import { dataStore } from '../../../lib/store';
import { resolveCardCompanyName, safeWebUrl } from '../../../utils/presentation';
import Button from '../../common/Button';
import { CardBrandLogo } from './CardBrandLogo';
import { accentInk, accentOnSurface } from '../../../utils/accent';

interface ShowcaseCardProps {
  employee: Employee;
  company: CompanySettings | null;
  theme: string;
  qrDataUrl: string;
  isPreview?: boolean;
}

export const ShowcaseCard: React.FC<ShowcaseCardProps> = ({
  employee,
  company,
  theme,
  qrDataUrl,
  isPreview = false,
}) => {
  const [selectedOffering, setSelectedOffering] = useState<number | null>(null);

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

  const offerings = employee.product_details?.item_name ? [{
    id: 1,
    title: employee.product_details.item_name,
    category: employee.location || '',
    price: employee.product_details.price_label || '',
    image: employee.cover_photo_url,
    description: employee.product_details.tagline || '',
    highlights: employee.product_details.highlights || [],
  }] : [];

  return (
    <CardShell
      employee={employee}
      company={company}
      themeName={theme || 'emerald'}
      qrDataUrl={qrDataUrl}
      isPreview={isPreview}
      hasAuroraBackground={false}
      primaryActionLabel="Enquire Now"
      secondaryActionLabel="WhatsApp"
    >
      {({ theme: t, openExchangeModal, showToast }) => (
        <div className="product-card card-base">
          <div className="p-5 space-y-5">
          {/* Header Row: Compact identity + Share action */}
          <div className="flex items-center justify-between pb-3 border-b border-black/5 dark:border-white/5">
            <div className="flex items-center gap-3">
              <div
                className="w-12 h-12 rounded-full p-0.5 border shadow-xs flex-shrink-0"
                style={{ borderColor: accentOnSurface(t.accent, t.isDark ? '#181715' : '#ffffff', 3) }}
              >
                {employee.profile_photo_url ? (
                  <img
                    src={employee.profile_photo_url}
                    alt={employee.full_name}
                    className="w-full h-full rounded-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full rounded-full bg-[#EFECE6] dark:bg-charcoal flex items-center justify-center font-sans text-sm text-steel">
                    {initials}
                  </div>
                )}
              </div>
              <div className="min-w-0">
                <h3 className="font-sans text-base font-normal text-ink dark:text-surface leading-tight truncate">
                  {employee.full_name}
                </h3>
                <p className="text-[11px] font-mono text-steel truncate">{employee.job_title}</p>
                {(resolveCardCompanyName(employee, company) || company?.logo_url) && (
                  <CardBrandLogo company={company} label={resolveCardCompanyName(employee, company)} compact />
                )}
              </div>
            </div>

            <Button variant="ghost"
              type="button"
              onClick={() => handleShare(showToast)}
              className="w-8 h-8 rounded-full border border-black/10 dark:border-white/10 flex items-center justify-center text-steel hover:text-black dark:hover:text-white transition-colors"
            >
              <Share2 size={13} />
            </Button>
          </div>

          {/* Headline hook */}
          <div className="space-y-1">
            <span className="text-[10px] font-mono uppercase tracking-widest text-steel">
              Exclusive Portfolio
            </span>
            <h2 className="font-sans text-2xl font-normal text-ink dark:text-surface leading-tight">
              Curated residences and prime investment spaces.
            </h2>
          </div>

          {/* Featured Offerings List */}
          <div className="space-y-4">
            <span className="text-[10px] font-mono uppercase tracking-wider text-steel block">
              Featured Listings
            </span>

            {offerings.map((item) => (
              <div
                key={item.id}
                onClick={() => setSelectedOffering(item.id)}
                className={`rounded-2xl border overflow-hidden transition-all cursor-pointer hover:shadow-md ${
                  t.isDark ? 'bg-[#1D1B18] border-[#33302A]' : 'bg-white border-hairline'
                }`}
              >
                {/* 4:3 Image container */}
                <div className="w-full aspect-[4/3] relative overflow-hidden bg-black/5">
                  <img
                    src={item.image}
                    alt={item.title}
                    className="w-full h-full object-cover hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute top-3 right-3 px-2.5 py-1 rounded-full text-xs font-mono font-semibold bg-black/75 text-white backdrop-blur-md">
                    {item.price}
                  </div>
                </div>

                <div className="p-4 space-y-2">
                  <span className="text-[10px] font-mono text-steel uppercase tracking-wider block">
                    {item.category}
                  </span>
                  <h4 className="font-sans text-lg font-normal text-ink dark:text-surface leading-tight">
                    {item.title}
                  </h4>
                  <p className="text-xs text-steel line-clamp-2 leading-relaxed">
                    {item.description}
                  </p>

                  <div className="pt-2 flex items-center justify-between text-xs font-mono font-medium" style={{ color: accentOnSurface(t.accent, t.isDark ? '#1d1b18' : '#ffffff', 4.8) }}>
                    <span>View Specifications</span>
                    <ArrowRight size={13} />
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Detail Modal / Sheet for Selected Offering */}
          {selectedOffering && (
            <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
              <div className={`w-full max-w-md rounded-t-3xl sm:rounded-2xl p-6 shadow-2xl relative border max-h-[90vh] overflow-y-auto ${
                t.isDark ? 'bg-[#181715] text-white border-[#2E2B26]' : 'bg-white text-black border-hairline'
              }`}>
                {(() => {
                  const offering = offerings.find(o => o.id === selectedOffering);
                  if (!offering) return null;
                  return (
                    <div className="space-y-4">
                      <div className="w-full aspect-[16/10] rounded-xl overflow-hidden">
                        <img src={offering.image} alt={offering.title} className="w-full h-full object-cover" />
                      </div>
                      <div className="flex items-start justify-between">
                        <div>
                          <span className="text-[10px] font-mono text-steel uppercase">{offering.category}</span>
                          <h3 className="font-sans text-xl font-normal mt-0.5">{offering.title}</h3>
                        </div>
                        <span className="text-base font-mono font-bold" style={{ color: accentOnSurface(t.accent, t.isDark ? '#181715' : '#ffffff', 4.8) }}>{offering.price}</span>
                      </div>
                      <p className="text-xs text-steel leading-relaxed">{offering.description}</p>

                      {/* Highlights */}
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {offering.highlights.map((h, i) => (
                          <span key={i} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[10px] font-mono border border-black/10 dark:border-white/10 bg-black/5 dark:bg-white/5">
                            <Check size={11} className="text-emerald-500" />
                            {h}
                          </span>
                        ))}
                      </div>

                      <div className="pt-4 border-t border-black/5 dark:border-white/10 grid grid-cols-2 gap-2">
                        <Button variant="ghost"
                          type="button"
                          onClick={() => {
                            setSelectedOffering(null);
                            openExchangeModal();
                          }}
                          className="py-2.5 px-3 rounded-xl text-xs font-semibold uppercase tracking-wider text-white shadow-md text-center"
                          style={{ backgroundColor: t.accent, color: accentInk(t.accent) }}
                        >
                          Enquire About This
                        </Button>
                        <Button variant="ghost"
                          type="button"
                          onClick={() => setSelectedOffering(null)}
                          className="py-2.5 px-3 rounded-xl text-xs font-mono uppercase tracking-wider border border-black/10 dark:border-white/10 text-center hover:bg-black/5"
                        >
                          Close
                        </Button>
                      </div>
                    </div>
                  );
                })()}
              </div>
            </div>
          )}

          {/* About Advisor */}
          {employee.bio && (
            <div className="rounded-2xl p-4 border border-black/5 dark:border-white/5 bg-black/[0.02] dark:bg-white/[0.02] space-y-1">
              <span className="text-[10px] font-mono uppercase tracking-wider text-steel block">
                About Your Advisor
              </span>
              <p className="text-xs text-slate dark:text-[#A8A49C] leading-relaxed">
                {employee.bio}
              </p>
            </div>
          )}

          {/* Brochure link */}
          {safeWebUrl(employee.product_details?.brochure_url) && (
            <a
              href={safeWebUrl(employee.product_details!.brochure_url)}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between p-3.5 rounded-xl border border-black/10 dark:border-white/10 hover:border-black/30 transition-all text-xs"
            >
              <div className="flex items-center gap-2.5">
                <FileText size={15} className="text-steel" />
                <span className="font-medium">Download Comprehensive Property Brochure (PDF)</span>
              </div>
              <ChevronRight size={14} className="text-steel" />
            </a>
          )}
          </div>
        </div>
      )}
    </CardShell>
  );
};
