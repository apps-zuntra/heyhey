import React from 'react';
import { FileText, ArrowRight, Check } from 'lucide-react';
import { ProductShowcaseDetails } from '../../../types';
import { ThemeConfig } from '../../../utils/themes';
import { safeWebUrl } from '../../../utils/presentation';
import Button from '../../common/Button';
import { accentOnSurface } from '../../../utils/accent';

interface ProductShowcaseWidgetProps {
  details?: ProductShowcaseDetails;
  theme: ThemeConfig;
  onEnquire?: () => void;
}

export const ProductShowcaseWidget: React.FC<ProductShowcaseWidgetProps> = ({
  details,
  theme,
  onEnquire,
}) => {
  if (!details || (!details.item_name && !details.tagline)) {
    return null;
  }

  const isDark = theme.isDark;
  const accentForeground = accentOnSurface(theme.accent, isDark ? '#1d1b18' : '#ffffff', 4.8);

  return (
    <div
      className={`rounded-2xl p-4 border relative overflow-hidden transition-all ${
        isDark
          ? 'bg-[#1D1B18] border-[#33302A]'
          : 'bg-surface border-hairline'
      }`}
    >
      <div className="flex items-start justify-between gap-3 mb-2">
        <div>
          <span className="text-[10px] font-mono tracking-widest uppercase text-steel block">
            Featured Offering
          </span>
          <h4 className="font-sans text-base font-normal mt-0.5">
            {details.item_name}
          </h4>
        </div>
        {details.price_label && (
          <span
            className="px-2.5 py-1 rounded-full text-xs font-mono font-semibold border shadow-xs flex-shrink-0"
            style={{
              backgroundColor: `${theme.accent}15`,
              borderColor: `${theme.accent}30`,
              color: accentForeground,
            }}
          >
            {details.price_label}
          </span>
        )}
      </div>

      {details.tagline && (
        <p className="text-xs text-steel leading-relaxed mb-3">
          {details.tagline}
        </p>
      )}

      {/* Highlights */}
      {details.highlights && details.highlights.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mb-3.5">
          {details.highlights.map((h, i) => (
            <span
              key={i}
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-mono border ${
                isDark
                  ? 'bg-[#22201D] border-[#33302A] text-[#CCC8C0]'
                  : 'bg-white border-hairline text-[#55534E]'
              }`}
            >
              <Check size={10} className="text-emerald-500" />
              {h}
            </span>
          ))}
        </div>
      )}

      {/* Actions */}
      <div className="pt-2 border-t border-black/5 dark:border-white/5 flex items-center justify-between gap-2">
        {safeWebUrl(details.brochure_url) ? (
          <a
            href={safeWebUrl(details.brochure_url)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-xs text-steel hover:text-black dark:hover:text-white font-mono"
          >
            <FileText size={13} />
            <span>Brochure</span>
          </a>
        ) : <div />}

        {onEnquire && (
          <Button variant="ghost"
            type="button"
            onClick={onEnquire}
            className="inline-flex items-center gap-1 text-xs font-mono font-medium hover:underline"
            style={{ color: accentForeground }}
          >
            <span>{details.cta_label || 'Inquire Now'}</span>
            <ArrowRight size={12} />
          </Button>
        )}
      </div>
    </div>
  );
};
