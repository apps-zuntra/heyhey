import { publicCardUrl } from '../../../utils/presentation';
import React, { useState } from 'react';
import { X, Copy, Check, Share2, Download, Radio } from 'lucide-react';
import { Employee } from '../../../types';
import { ThemeConfig } from '../../../utils/themes';
import { downloadQrCode } from '../../../utils/qr';
import Button from '../../common/Button';

interface ShareQrModalProps {
  allowDownload?: boolean;
  employee: Employee;
  isOpen: boolean;
  onClose: () => void;
  theme: ThemeConfig;
  qrDataUrl: string;
  onSuccess: (message: string) => void;
}

export const ShareQrModal: React.FC<ShareQrModalProps> = ({
  allowDownload = true,
  employee,
  isOpen,
  onClose,
  theme,
  qrDataUrl,
  onSuccess,
}) => {
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const cardUrl = publicCardUrl(employee.slug);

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
    if (!allowDownload) return;
    downloadQrCode(cardUrl || qrDataUrl, `${employee.slug || 'business-card'}-qr.png`);
    onSuccess('QR code downloaded');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
      <div
        className={`w-full max-w-sm rounded-3xl p-6 shadow-2xl relative border text-center ${
          theme.isDark
            ? 'bg-[#181715] text-surface border-[#2E2B26]'
            : 'bg-white text-ink border-hairline'
        }`}
      >
        <Button variant="ghost"
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 w-8 h-8 rounded-full flex items-center justify-center text-steel hover:text-black dark:hover:text-white transition-colors bg-black/5 dark:bg-white/5"
          aria-label="Close modal"
        >
          <X size={16} />
        </Button>

        <span className="text-[10px] font-mono tracking-widest uppercase text-steel block mb-1">
          Share & Scan
        </span>
        <h3 className="font-sans text-lg font-normal mb-4">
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

        <p className="text-xs text-steel mb-5 max-w-xs mx-auto">
          Point phone camera at this code to open instant digital card. Works without an app.
        </p>

        {/* Action Buttons */}
        <div className="space-y-2">
          <Button variant="ghost"
            type="button"
            onClick={handleCopyLink}
            className={`w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-xs font-mono tracking-wider uppercase border transition-all ${
              copied
                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-600 dark:text-emerald-400'
                : theme.isDark
                ? 'bg-[#22201D] border-[#33302A] text-white hover:border-steel'
                : 'bg-surface border-hairline text-ink hover:border-ink'
            }`}
          >
            {copied ? <Check size={14} /> : <Copy size={14} />}
            {copied ? 'Link Copied!' : 'Copy Card Link'}
          </Button>

          <div className="grid grid-cols-2 gap-2">
            <Button variant="ghost"
              type="button"
              onClick={handleNativeShare}
              className={`flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl text-xs font-mono uppercase tracking-wider border transition-all ${
                theme.isDark
                  ? 'bg-[#22201D] border-[#33302A] text-white hover:border-steel'
                  : 'bg-surface border-hairline text-ink hover:border-ink'
              }`}
            >
              <Share2 size={13} />
              Share
            </Button>

            <Button variant="ghost"
              type="button"
              disabled={!allowDownload}
              title={allowDownload ? 'Download QR' : 'QR downloads are disabled by this workspace'}
              onClick={handleDownloadQr}
              className={`flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl text-xs font-mono uppercase tracking-wider border transition-all ${
                theme.isDark
                  ? 'bg-[#22201D] border-[#33302A] text-white hover:border-steel'
                  : 'bg-surface border-hairline text-ink hover:border-ink'
              }`}
            >
              <Download size={13} />
              Save QR
            </Button>
          </div>
        </div>

        {/* NFC Hint */}
        <div className="mt-4 pt-3 border-t border-black/5 dark:border-white/5 flex items-center justify-center gap-1.5 text-[10px] text-steel font-mono">
          <Radio size={12} className="text-brand-blue" />
          <span>Write this link to an NFC tag to share by tap</span>
        </div>
      </div>
    </div>
  );
};
