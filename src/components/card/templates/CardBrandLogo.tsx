import React, { useEffect, useState } from 'react';
import type { CompanySettings } from '../../../types';
import { isWorkspaceContainerName } from '../../../utils/presentation';

interface CardBrandLogoProps {
  company: CompanySettings | null;
  label?: string;
  className?: string;
  compact?: boolean;
}

/**
 * Geometric "Z" monogram intersecting dynamic card planes for Zuntra.
 * Conforms to brand specification in replica/brand.md:
 * "A geometric 'Z' monogram intersecting two dynamic card planes, symbolizing an instantaneous, reciprocal connection."
 */
export const ZuntraBrandMark: React.FC<{ size?: number; className?: string }> = ({ size = 24, className = '' }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 32 32"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`shrink-0 ${className}`}
    aria-hidden="true"
  >
    <rect x="2" y="4" width="18" height="24" rx="4" fill="#B45309" fillOpacity="0.32" />
    <rect x="8" y="2" width="20" height="26" rx="4" fill="#111827" />
    <path
      d="M13 8.5H23L15.5 18.5H23V21H12.5L20 11H13V8.5Z"
      fill="#F8FAFC"
    />
  </svg>
);

/** Generic geometric monogram badge for custom brands that have no uploaded logo image */
export const GenericBrandMark: React.FC<{ letter: string; size?: number; className?: string }> = ({ letter, size = 24, className = '' }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 32 32"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`shrink-0 ${className}`}
    aria-hidden="true"
  >
    <rect x="2" y="2" width="28" height="28" rx="6" fill="#111827" />
    <text
      x="16"
      y="21"
      textAnchor="middle"
      fontSize="15"
      fontWeight="700"
      fontFamily="system-ui, -apple-system, sans-serif"
      fill="#F8FAFC"
    >
      {letter}
    </text>
  </svg>
);

export const CardBrandLogo: React.FC<CardBrandLogoProps> = ({ company, label, className = '', compact = false }) => {
  const [imageFailed, setImageFailed] = useState(false);
  const logoUrl = company?.logo_url?.trim() || '';
  const rawBrand = label?.trim() || company?.company_name?.trim() || '';
  const brandName = isWorkspaceContainerName(rawBrand) ? '' : rawBrand;

  useEffect(() => setImageFailed(false), [logoUrl]);

  if (!logoUrl && !brandName) return null;

  if (logoUrl && !imageFailed) {
    return (
      <span className={`card-brand-logo ${compact ? 'card-brand-logo--compact' : ''} ${className}`} role="img" aria-label={brandName || 'Company logo'}>
        <img src={logoUrl} alt={brandName || 'Company logo'} onError={() => setImageFailed(true)} />
      </span>
    );
  }

  const isZuntra = !brandName || /zuntra/i.test(brandName);
  const parts = (brandName || 'ZUNTRA DIGITAL').split(/\s+/);
  const title = parts[0] || 'ZUNTRA';
  const subtitle = parts.slice(1).join(' ') || (isZuntra ? 'DIGITAL' : '');

  return (
    <span
      className={`card-brand-logo card-brand-logo--badge ${compact ? 'card-brand-logo--compact' : ''} ${className}`}
      role="img"
      aria-label={brandName || 'Company logo'}
    >
      <span className="card-brand-badge-body">
        {isZuntra ? (
          <ZuntraBrandMark size={compact ? 20 : 25} />
        ) : (
          <GenericBrandMark letter={title[0]?.toUpperCase() || 'C'} size={compact ? 20 : 25} />
        )}
        <span className="card-brand-badge-text">
          <span className="card-brand-badge-title">{title}</span>
          {subtitle && <span className="card-brand-badge-sub">{subtitle}</span>}
        </span>
      </span>
    </span>
  );
};
