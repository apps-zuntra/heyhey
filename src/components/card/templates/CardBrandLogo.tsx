import React, { useEffect, useState } from 'react';
import type { CompanySettings } from '../../../types';
import { isWorkspaceContainerName } from '../../../utils/presentation';

interface CardBrandLogoProps {
  company: CompanySettings | null;
  label?: string;
  className?: string;
  compact?: boolean;
}

export const CardBrandLogo: React.FC<CardBrandLogoProps> = ({ company, label, className = '', compact = false }) => {
  const [imageFailed, setImageFailed] = useState(false);
  const logoUrl = company?.logo_url?.trim() || '';
  const rawBrand = label?.trim() || company?.company_name?.trim() || '';
  const brandName = isWorkspaceContainerName(rawBrand) ? '' : rawBrand;

  useEffect(() => setImageFailed(false), [logoUrl]);

  if (!logoUrl && !brandName) return null;

  return (
    <span className={`card-brand-logo ${compact ? 'card-brand-logo--compact' : ''} ${className}`} role="img" aria-label={brandName || 'Company logo'}>
      {logoUrl && !imageFailed ? (
        <img src={logoUrl} alt={brandName || 'Company logo'} onError={() => setImageFailed(true)} />
      ) : brandName ? (
        <span className="card-brand-logo-name">{brandName}</span>
      ) : null}
    </span>
  );
};