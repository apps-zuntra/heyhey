import React, { useEffect, useState } from 'react';
import type { CompanySettings } from '../../../types';

interface CardBrandLogoProps {
  company: CompanySettings | null;
  label?: string;
  className?: string;
  compact?: boolean;
}

export const CardBrandLogo: React.FC<CardBrandLogoProps> = ({ company, label, className = '', compact = false }) => {
  const [imageFailed, setImageFailed] = useState(false);
  const logoUrl = company?.logo_url?.trim() || '';
  const brandName = label?.trim() || company?.company_name?.trim() || 'Organization';

  useEffect(() => setImageFailed(false), [logoUrl]);

  if (!logoUrl && !label?.trim() && !company?.company_name?.trim()) return null;

  return (
    <span className={`card-brand-logo ${compact ? 'card-brand-logo--compact' : ''} ${className}`} role="img" aria-label={brandName}>
      {logoUrl && !imageFailed ? (
        <img src={logoUrl} alt={brandName} onError={() => setImageFailed(true)} />
      ) : (
        <span className="card-brand-logo-name">{brandName}</span>
      )}
    </span>
  );
};