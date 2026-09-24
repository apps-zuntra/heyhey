import React, { useState } from 'react';
import { X, Copy, Check, Share2, Download, Radio } from 'lucide-react';
import { Employee } from '../../../types';
import { ThemeConfig } from '../../../utils/themes';
import { downloadQrCode } from '../../../utils/qr';
import Button from '../../common/Button';

interface ShareQrModalProps {
  employee: Employee;
  isOpen: boolean;
  onClose: () => void;
  theme: ThemeConfig;
  qrDataUrl: string;
  onSuccess: (message: string) => void;
}

export const ShareQrModal: React.FC<ShareQrModalProps> = ({
  employee,
  isOpen,
  onClose,
  theme,
  qrDataUrl,
  onSuccess,
}) => {
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const cardUrl = `${window.location.origin}/card/${employee.slug}`;

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(cardUrl);
      setCopied(true);
      onSuccess('Link copied to clipboard');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      onSuccess('Failed to copy link');
    }
  };

  const handleNativeShare = async () => {
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: `${employee.full_name}'s Digital Card`,
          text: `Connect with ${employee.full_name} (${employee.job_title})`,
          url: cardUrl,
        });
        onSuccess('Shared successfully');
      } catch (err: unknown) {
        if ((err as Error)?.name === 'AbortError') return;
      }
    } else {
      handleCopyLink();
    }
  };

  const handleDownloadQr = () => {
    if (!qrDataUrl) return;
    downloadQrCode(qrDataUrl, employee.slug);
    onSuccess('QR code downloaded');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
      <div 
        className={`w-full max-w-sm rounded-3xl p-6 shadow-2xl relative border text-center ${
          theme.isDark 
            ? 'bg-[#181715] text-[#FAF9F5] border-[#2E2B26]' 
            : 'bg-white text-[#141413] border-[#E6DFD8]'
        }`}
      >
        <Button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 w-8 h-8 rounded-full flex items-center justify-center text-[#8E8B82] hover:text-black dark:hover:text-white transition-colors bg-black/5 dark:bg-white/5"
          aria-label="Close modal"
        >
          <X size={16} />
        </Button>

        <span className="text-[10px] font-mono tracking-widest uppercase text-[#8E8B82] block mb-1">
          Share & Scan
        </span>
        <h3 className="font-serif text-lg font-normal mb-4">
          Scan or Share Pass
        </h3>

        {/* QR Code Container */}
        <div className="p-4 bg-white rounded-2xl border border-black/10 inline-block shadow-inner mx-auto mb-4">
          {qrDataUrl ? (
            <img 
              src={qrDataUrl} 
              alt={`QR code for ${employee.full_name}`} 
              className="w-48 h-48 block mx-auto object-contain"
            />
          ) : (
            <div className="w-48 h-48 flex items-center justify-center text-xs text-gray-400 font-mono">
              Generating QR...
            </div>
          )}
        </div>

        <p className="text-xs text-[#8E8B82] mb-5 max-w-xs mx-auto">
          Point phone camera at this code to open instant digital card. Works without an app.
        </p>

        {/* Action Buttons */}
        <div className="space-y-2">
          <Button
            type="button"
            onClick={handleCopyLink}
            className={`w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-xs font-mono tracking-wider uppercase border transition-all ${
              copied
                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-600 dark:text-emerald-400'
                : theme.isDark
                ? 'bg-[#22201D] border-[#33302A] text-white hover:border-[#8E8B82]'
                : 'bg-[#FAF9F5] border-[#E6DFD8] text-[#141413] hover:border-[#141413]'
            }`}
          >
            {copied ? <Check size={14} /> : <Copy size={14} />}
            {copied ? 'Link Copied!' : 'Copy Card Link'}
          </Button>

          <div className="grid grid-cols-2 gap-2">
            <Button
              type="button"
              onClick={handleNativeShare}
              className={`flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl text-xs font-mono uppercase tracking-wider border transition-all ${
                theme.isDark
                  ? 'bg-[#22201D] border-[#33302A] text-white hover:border-[#8E8B82]'
                  : 'bg-[#FAF9F5] border-[#E6DFD8] text-[#141413] hover:border-[#141413]'
              }`}
            >
              <Share2 size={13} />
              Share
            </Button>

            <Button
              type="button"
              onClick={handleDownloadQr}
              className={`flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl text-xs font-mono uppercase tracking-wider border transition-all ${
                theme.isDark
                  ? 'bg-[#22201D] border-[#33302A] text-white hover:border-[#8E8B82]'
                  : 'bg-[#FAF9F5] border-[#E6DFD8] text-[#141413] hover:border-[#141413]'
              }`}
            >
              <Download size={13} />
              Save QR
            </Button>
          </div>
        </div>

        {/* NFC Hint */}
        <div className="mt-4 pt-3 border-t border-black/5 dark:border-white/5 flex items-center justify-center gap-1.5 text-[10px] text-[#8E8B82] font-mono">
          <Radio size={12} className="text-[#CC785C]" />
          <span>NFC Tap-Compatible with Any Smartphone</span>
        </div>
      </div>
    </div>
  );
};
