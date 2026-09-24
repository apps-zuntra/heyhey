import React from 'react';
import { Download, UserPlus, QrCode } from 'lucide-react';
import { ThemeConfig } from '../../utils/themes';
import Button from '../common/Button';

interface CardActionDockProps {
  theme: ThemeConfig;
  onSaveContact: () => void;
  onExchangeDetails: () => void;
  onOpenQrModal: () => void;
  primaryLabel?: string;
  secondaryLabel?: string;
}

export const CardActionDock: React.FC<CardActionDockProps> = ({
  theme,
  onSaveContact,
  onExchangeDetails,
  onOpenQrModal,
  primaryLabel = 'Save Contact',
  secondaryLabel = 'Exchange Info',
}) => {
  return (
    <div 
      className="sticky bottom-0 left-0 right-0 z-40 px-4 py-3 pb-[calc(12px+env(safe-area-inset-bottom))] backdrop-blur-md border-t transition-all"
      style={{
        backgroundColor: theme.isDark ? 'rgba(24, 23, 21, 0.88)' : 'rgba(255, 255, 255, 0.90)',
        borderColor: theme.isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.06)',
      }}
    >
      <div className="flex items-center gap-2 max-w-[420px] mx-auto">
        {/* Primary Action: Save Contact */}
        <Button
          type="button"
          onClick={onSaveContact}
          className="flex-1 flex items-center justify-center gap-2 py-3 px-3 rounded-2xl text-xs font-medium uppercase tracking-wider transition-all shadow-sm hover:opacity-95 active:scale-[0.98] min-h-[44px]"
          style={{
            backgroundColor: theme.accent,
            color: '#FFFFFF',
          }}
        >
          <Download size={14} className="stroke-[2.5]" />
          <span>{primaryLabel}</span>
        </Button>

        {/* Secondary Action: Exchange Info / Connect */}
        <Button
          type="button"
          onClick={onExchangeDetails}
          className={`flex-1 flex items-center justify-center gap-1.5 py-3 px-3 rounded-2xl text-xs font-mono uppercase tracking-wider border transition-all active:scale-[0.98] min-h-[44px] ${
            theme.isDark
              ? 'bg-[#22201D] border-[#33302A] text-white hover:border-[#8E8B82]'
              : 'bg-[#FAF9F5] border-[#E6DFD8] text-[#141413] hover:border-[#141413]'
          }`}
        >
          <UserPlus size={14} />
          <span>{secondaryLabel}</span>
        </Button>

        {/* Quick Action: Share / QR */}
        <Button
          type="button"
          onClick={onOpenQrModal}
          className={`w-11 h-11 flex-shrink-0 flex items-center justify-center rounded-2xl border transition-all active:scale-[0.98] ${
            theme.isDark
              ? 'bg-[#22201D] border-[#33302A] text-white hover:border-[#8E8B82]'
              : 'bg-[#FAF9F5] border-[#E6DFD8] text-[#141413] hover:border-[#141413]'
          }`}
          aria-label="View QR code and share options"
        >
          <QrCode size={17} />
        </Button>
      </div>
    </div>
  );
};
