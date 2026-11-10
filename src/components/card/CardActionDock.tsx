import React from 'react';
import { Download, UserPlus, QrCode } from 'lucide-react';
import { ThemeConfig } from '../../utils/themes';
import Button from '../common/Button';
import { accentInk, accentOnSurface } from '../../utils/accent';

interface CardActionDockProps {
  theme: ThemeConfig;
  /** Optional per-card accent colour (#rrggbb). */
  accent?: string;
  onSaveContact: () => void;
  onExchangeDetails: () => void;
  onOpenQrModal: () => void;
  primaryLabel?: string;
  secondaryLabel?: string;
}

export const CardActionDock: React.FC<CardActionDockProps> = ({
  theme,
  accent,
  onSaveContact,
  onExchangeDetails,
  onOpenQrModal,
  primaryLabel = 'Save Contact',
  secondaryLabel = 'Exchange Info',
}) => {
  const accentForeground = accent
    ? accentOnSurface(accent, theme.isDark ? '#181715' : '#ffffff', 3)
    : undefined;
  return (
    <div
      className="card-action-dock shrink-0 sticky bottom-0 left-0 right-0 z-40 px-4 py-3 pb-[calc(12px+env(safe-area-inset-bottom))] backdrop-blur-md border-t transition-all"
      style={{
        backgroundColor: theme.isDark ? 'rgba(24, 23, 21, 0.88)' : 'rgba(255, 255, 255, 0.90)',
        borderColor: theme.isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.06)',
      }}
    >
      <div className="flex items-center gap-2 max-w-[420px] mx-auto">
        {/* Primary Action: Save Contact */}
        <Button variant="ghost"
          type="button"
          onClick={onSaveContact}
          className="min-w-0 flex-1 flex items-center justify-center gap-2 py-3 px-3 rounded-full text-xs font-medium  transition-all shadow-sm hover:opacity-95 active:scale-[0.98] min-h-[44px]"
          style={{
            backgroundColor: accent || (theme.isDark ? '#ffffff' : '#1c1c1e'),
            color: accent ? accentInk(accent) : theme.isDark ? '#1c1c1e' : '#ffffff',
          }}
        >
          <Download size={14} className="stroke-[2.5]" />
          <span>{primaryLabel}</span>
        </Button>

        {/* Secondary Action: Exchange Info / Connect */}
        <Button variant="ghost"
          type="button"
          onClick={onExchangeDetails}
          className={`min-w-0 flex-1 flex items-center justify-center gap-1.5 py-3 px-3 rounded-full text-xs font-mono  border transition-all active:scale-[0.98] min-h-[44px] ${
            theme.isDark
              ? 'bg-[#22201D] border-[#33302A] text-white hover:border-steel'
              : 'bg-surface border-hairline text-ink hover:border-ink'
          }`}
        >
          <UserPlus size={14} style={accentForeground ? { color: accentForeground } : undefined} />
          <span>{secondaryLabel}</span>
        </Button>

        {/* Quick Action: Share / QR */}
        <Button variant="ghost"
          type="button"
          onClick={onOpenQrModal}
          className={`p-0 w-11 h-11 flex-shrink-0 flex items-center justify-center rounded-full border transition-all active:scale-[0.98] ${
            theme.isDark
              ? 'bg-[#22201D] border-[#33302A] text-white hover:border-steel'
              : 'bg-surface border-hairline text-ink hover:border-ink'
          }`}
          aria-label="View QR code and share options"
          style={accentForeground ? { borderColor: accentForeground, color: accentForeground } : undefined}
        >
          <QrCode size={17} />
        </Button>
      </div>
    </div>
  );
};
