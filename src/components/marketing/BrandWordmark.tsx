import React from 'react';

export const BrandWordmark: React.FC<{ className?: string }> = ({ className = '' }) => (
  <img src="/assets/0ae4f.svg" alt="HeyHeyy" className={`h-8 w-auto ${className}`.trim()} />
);
