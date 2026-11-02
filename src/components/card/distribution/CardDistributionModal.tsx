import React, { useState } from 'react';
import {
  X,
  QrCode,
  Wallet,
  Radio,
  Code2,
  Download,
  Copy,
  Check,
  ExternalLink,
  Sparkles,
  Smartphone
} from 'lucide-react';
import { Employee, CompanySettings } from '../../../types';
import { downloadQrCode } from '../../../utils/qr';
import { resolveCardCompanyName, publicCardUrl, escapeHtml } from '../../../utils/presentation';
import Button from '../../common/Button';
import { googleWalletSaveUrl } from '../../../lib/wallet';

interface CardDistributionModalProps {
  isOpen: boolean;
  onClose: () => void;
  employee: Employee | null;
  company: CompanySettings | null;
  qrDataUrl: string;
}

export const CardDistributionModal: React.FC<CardDistributionModalProps> = ({
  isOpen,
  onClose,
  employee,
  company,
  qrDataUrl,
}) => {
  const [activeTab, setActiveTab] = useState<'qr' | 'wallet' | 'nfc' | 'widget'>('qr');
  const [shareError, setShareError] = useState('');
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedSnippet, setCopiedSnippet] = useState(false);
  const [nfcWriting, setNfcWriting] = useState(false);
  const [nfcSuccess, setNfcSuccess] = useState(false);
  const [nfcError, setNfcError] = useState<string | null>(null);
  const [walletBusy, setWalletBusy] = useState(false);
  const [walletError, setWalletError] = useState('');

  if (!isOpen || !employee) return null;

  const cardUrl = publicCardUrl(employee.slug);

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(cardUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      setShareError('Could not copy. Select and copy the link or code manually.');
    }
  };

  const handleDownloadQrPng = async () => {
    try { await downloadQrCode(cardUrl, `${employee.slug}-qr.png`); }
    catch { setShareError('Could not generate the QR image. Please try again.'); }
  };

  const handleGoogleWallet = async () => {
    if (!employee) return;
    setWalletBusy(true);
    setWalletError('');
    try {
      const url = await googleWalletSaveUrl(employee.slug);
      window.open(url, '_blank', 'noopener,noreferrer');
    } catch (err) {
      setWalletError(err instanceof Error ? err.message : 'Google Wallet is unavailable right now.');
    } finally {
      setWalletBusy(false);
    }
  };

  const handleWriteNfc = async () => {
    setNfcWriting(true);
    setNfcError(null);
    setNfcSuccess(false);

    try {
      // Check if Web NFC is supported
      if ('NDEFReader' in window) {
        // @ts-expect-error Web NFC API
        const ndef = new window.NDEFReader();
        await ndef.write({
          records: [{ recordType: 'url', data: cardUrl }]
        });
        setNfcSuccess(true);
      } else {
        setNfcError('This browser cannot write NFC tags. Use an NFC-capable Android browser or copy the card link into your NFC tag-writing app.');
      }
    } catch (err: unknown) {
      console.error('NFC write error:', err);
      setNfcError('Hold card firmly against phone NFC antenna and try again.');
    } finally {
      setNfcWriting(false);
    }
  };

  const escapedTitle = escapeHtml(employee.full_name || 'Contact');
  const embedSnippet = `<iframe src="${escapeHtml(cardUrl)}" width="100%" height="700" frameborder="0" style="border-radius:24px;box-shadow:0 10px 30px rgba(0,0,0,0.1);" title="${escapedTitle}'s Digital Card"></iframe>`;

  const handleCopySnippet = async () => {
    try {
      await navigator.clipboard.writeText(embedSnippet);
      setCopiedSnippet(true);
      setTimeout(() => setCopiedSnippet(false), 2000);
    } catch {
      setShareError('Could not copy. Select and copy the link or code manually.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-sm animate-fade-in font-sans">
      <div className="w-full max-w-2xl bg-white dark:bg-[#181715] border border-hairline dark:border-[#2E2B26] rounded-3xl shadow-2xl flex flex-col overflow-hidden max-h-[92vh]">
        {shareError && <p role="alert" className="p-4 text-sm text-red-700">{shareError}</p>}
        {/* Header */}
        <div className="p-6 border-b border-hairline dark:border-[#2E2B26] flex items-center justify-between bg-surface dark:bg-ink">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-mono tracking-widest uppercase text-brand-blue">
                Card Distribution Hub
              </span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                Multi-Channel Sharing
              </span>
            </div>
            <h2 className="font-sans text-xl sm:text-2xl font-normal text-ink dark:text-surface mt-0.5">
              Share & Distribute {(employee.full_name ?? '').split(' ')[0]}&apos;s Card
            </h2>
          </div>

          <Button variant="ghost"
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-black/5 dark:bg-white/5 flex items-center justify-center text-steel hover:text-black dark:hover:text-white transition-colors"
          >
            <X size={17} />
          </Button>
        </div>

        {/* Channel Navigation Tabs (UX Flow Section 4) */}
        <div className="flex items-center gap-2 p-3 px-6 border-b border-hairline dark:border-[#2E2B26] overflow-x-auto bg-surface/50 dark:bg-ink/50">
          {[
            { id: 'qr', label: 'QR Code & Link', icon: QrCode },
            { id: 'wallet', label: 'Wallet', icon: Wallet },
            { id: 'nfc', label: 'NFC Card Pairing', icon: Radio },
            { id: 'widget', label: 'Website Widget Embed', icon: Code2 },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <Button variant="ghost"
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id as typeof activeTab)}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-mono transition-all whitespace-nowrap cursor-pointer ${
                  isActive
                    ? 'bg-ink text-white dark:bg-white dark:text-ink shadow-xs'
                    : 'bg-white dark:bg-[#22201D] text-steel hover:text-black dark:hover:text-white border border-hairline dark:border-[#33302A]'
                }`}
              >
                <Icon size={14} />
                <span>{tab.label}</span>
              </Button>
            );
          })}
        </div>

        {/* Tab Content Panes */}
        <div className="flex-1 overflow-y-auto p-6 sm:p-7">
          {/* TAB 1: QR & Link */}
          {activeTab === 'qr' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 items-center">
              <div className="flex flex-col items-center text-center p-6 rounded-2xl border border-hairline dark:border-[#2E2B26] bg-surface dark:bg-[#1C1A17]">
                <div className="p-4 bg-white rounded-2xl border border-black/10 shadow-inner mb-3">
                  <img src={qrDataUrl} alt="QR Code" className="w-44 h-44 object-contain" />
                </div>
                <span className="text-[11px] font-mono tracking-widest uppercase text-steel">
                  High-Resolution Pass QR
                </span>
              </div>

              <div className="space-y-4">
                <div>
                  <h3 className="font-sans text-lg font-normal text-ink dark:text-surface">
                    Shareable Direct Link
                  </h3>
                  <p className="text-xs text-steel mt-1 leading-relaxed">
                    Recipients scan this code or click the URL. Works on any smartphone camera with zero app install required.
                  </p>
                </div>

                <div className="flex items-center gap-2 p-2.5 rounded-xl border border-hairline dark:border-[#33302A] bg-white dark:bg-[#22201D]">
                  <span className="text-xs font-mono text-steel truncate flex-1 pl-1">
                    {cardUrl}
                  </span>
                  <Button variant="ghost"
                    type="button"
                    onClick={handleCopyLink}
                    className="px-3 py-1.5 rounded-lg text-xs font-mono bg-surface dark:bg-[#2E2B26] text-ink dark:text-white border border-hairline dark:border-[#3E3A34] hover:bg-black/5 flex items-center gap-1.5"
                  >
                    {copiedLink ? <Check size={13} className="text-emerald-500" /> : <Copy size={13} />}
                    <span>{copiedLink ? 'Copied' : 'Copy'}</span>
                  </Button>
                </div>

                <div className="pt-2 space-y-2">
                  <Button
                    type="button"
                    onClick={handleDownloadQrPng}
                    className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-xs font-medium uppercase tracking-wider text-white bg-ink hover:bg-charcoal shadow-sm transition-all"
                  >
                    <Download size={14} />
                    <span>Download QR Code (PNG)</span>
                  </Button>

                  <a
                    href={cardUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-xs font-mono border border-hairline dark:border-[#33302A] text-ink dark:text-white hover:bg-black/5 dark:hover:bg-white/5 transition-all text-center"
                  >
                    <ExternalLink size={13} />
                    <span>Open Live Card Page</span>
                  </a>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: Apple & Google Wallet */}
          {activeTab === 'wallet' && (
            <div className="space-y-6">
              <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-800 dark:text-amber-300 text-xs flex items-center gap-3">
                <Sparkles size={18} className="text-amber-600 dark:text-amber-400 flex-shrink-0" />
                <p>
                  Wallet passes live on attendee and customer lock screens, accessible via double-click of phone power buttons even completely offline without cellular reception!
                </p>
              </div>

              {/* Pass Card Preview (Apple Wallet style) */}
              <div className="max-w-md mx-auto rounded-3xl p-6 shadow-xl text-white relative overflow-hidden"
                style={{
                  background: 'linear-gradient(135deg, #181715 0%, #292622 100%)',
                  border: '1px solid rgba(255, 255, 255, 0.15)'
                }}
              >
                <div className="flex items-center justify-between pb-4 border-b border-white/10">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs tracking-widest uppercase text-brand-blue font-semibold">
                      HEYHEYY DIGITAL PASS
                    </span>
                  </div>
                  <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded-full bg-white/10 text-white/80">
                    {employee.card_type === 'event_pass' ? 'Event Pass' : 'Business Card'}
                  </span>
                </div>

                <div className="py-5 flex items-center justify-between">
                  <div>
                    <span className="text-[10px] font-mono text-white/50 uppercase tracking-wider block">
                      Card Holder
                    </span>
                    <h3 className="font-sans text-2xl font-normal mt-0.5">
                      {employee.full_name}
                    </h3>
                    <p className="text-xs text-white/70 mt-0.5">
                      {employee.job_title}
                    </p>
                    <p className="text-[11px] text-white/50 font-mono mt-1">
                      {resolveCardCompanyName(employee, company)}
                    </p>
                  </div>

                  <div className="w-20 h-20 bg-white p-1.5 rounded-xl shadow-inner flex items-center justify-center">
                    <img src={qrDataUrl} alt="Pass QR" className="w-full h-full object-contain" />
                  </div>
                </div>

                <div className="pt-3 border-t border-white/10 flex items-center justify-between text-[11px] font-mono text-white/60">
                  <span>GOOGLE WALLET PASS</span>
                  <span className="text-brand-blue">PREVIEW</span>
                </div>
              </div>

              {/* Wallet Buttons */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-md mx-auto pt-2">
                <Button variant="ghost"
                  type="button"
                  disabled title="Apple Wallet is coming soon"
                  className="flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-xs font-semibold bg-black text-white opacity-50 cursor-not-allowed"
                >
                  <Wallet size={15} />
                  <span>Apple Wallet · soon</span>
                </Button>

                <Button variant="ghost"
                  type="button"
                  onClick={handleGoogleWallet}
                  disabled={walletBusy}
                  className="flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-xs font-semibold bg-white text-black border border-neutral-300 hover:bg-neutral-50 shadow-md transition-all cursor-pointer disabled:opacity-60"
                >
                  <Smartphone size={15} />
                  <span>{walletBusy ? 'Preparing pass…' : 'Add to Google Wallet'}</span>
                </Button>
              </div>
              {walletError && <p role="alert" className="max-w-md mx-auto text-xs text-red-600 text-center">{walletError}</p>}
              <p className="max-w-md mx-auto text-[11px] text-steel text-center">
                The pass is a snapshot of this card. If you edit your details later, add the pass again to refresh it.
              </p>
            </div>
          )}

          {/* TAB 3: NFC Card Pairing */}
          {activeTab === 'nfc' && (
            <div className="space-y-6 max-w-lg mx-auto text-center">
              <div className="w-16 h-16 rounded-3xl bg-surface dark:bg-[#22201D] border border-hairline dark:border-[#33302A] flex items-center justify-center text-brand-blue mx-auto shadow-sm">
                <Radio size={28} className={nfcWriting ? 'animate-pulse' : ''} />
              </div>

              <div className="space-y-1.5">
                <h3 className="font-sans text-xl font-normal text-ink dark:text-surface">
                  Pair Physical NFC Card or Tag
                </h3>
                <p className="text-xs text-steel leading-relaxed max-w-sm mx-auto">
                  Write {employee.full_name}&apos;s verified card URL into any standard NTAG213 / NTAG215 / NTAG216 physical card or smart wristband.
                </p>
              </div>

              {nfcSuccess && (
                <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 text-xs font-mono flex items-center justify-center gap-2">
                  <Check size={16} />
                  <span>NFC Card successfully paired with {employee.slug}!</span>
                </div>
              )}

              {nfcError && (
                <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-500 text-xs font-mono">
                  {nfcError}
                </div>
              )}

              <div className="space-y-2">
                <Button variant="ghost"
                  type="button"
                  onClick={handleWriteNfc}
                  disabled={nfcWriting}
                  className="w-full flex items-center justify-center gap-2 py-3.5 px-4 rounded-xl text-xs font-medium uppercase tracking-wider text-white bg-brand-blue hover:opacity-95 shadow-md transition-all cursor-pointer disabled:opacity-50"
                >
                  <Radio size={14} />
                  <span>{nfcWriting ? 'Hold Card Near Device...' : 'Tap to Write to Physical Card'}</span>
                </Button>
                <p className="text-[11px] font-mono text-steel">
                  Direct browser write powered by Web NFC standard (Android Chrome) or NXP TagWriter.
                </p>
              </div>

              <div className="p-4 rounded-2xl border border-black/5 dark:border-white/5 bg-black/[0.02] dark:bg-white/[0.02] text-left text-xs space-y-1 text-steel">
                <span className="font-mono text-[10px] uppercase font-semibold text-ink dark:text-white block">
                  Quick Pairing Instructions:
                </span>
                <p>1. Tap the button above to initiate NFC write mode.</p>
                <p>2. Hold the physical NFC card against the back of your phone.</p>
                <p>3. Done! The card will now open {employee.full_name}&apos;s public page on any phone that taps it.</p>
              </div>
            </div>
          )}

          {/* TAB 4: Website Widget Embed */}
          {activeTab === 'widget' && (
            <div className="space-y-5">
              <div>
                <h3 className="font-sans text-lg font-normal text-ink dark:text-surface">
                  Embed Card on Personal or Corporate Websites
                </h3>
                <p className="text-xs text-steel mt-1 leading-relaxed">
                  Embed an interactive live preview of {employee.full_name}&apos;s digital card directly into your portfolio, WordPress, Webflow, or Notion site.
                </p>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-mono tracking-wider uppercase text-steel">
                    HTML iFrame Snippet
                  </span>
                  <Button variant="ghost"
                    type="button"
                    onClick={handleCopySnippet}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-mono bg-surface dark:bg-[#2E2B26] text-ink dark:text-white border border-hairline dark:border-[#3E3A34] hover:bg-black/5"
                  >
                    {copiedSnippet ? <Check size={12} className="text-emerald-500" /> : <Copy size={12} />}
                    <span>{copiedSnippet ? 'Copied' : 'Copy Code'}</span>
                  </Button>
                </div>
                <pre className="p-3.5 rounded-xl bg-ink text-surface font-mono text-xs overflow-x-auto border border-black/10">
                  <code>{embedSnippet}</code>
                </pre>
              </div>

              <div className="p-4 rounded-2xl border border-hairline dark:border-[#2E2B26] bg-surface dark:bg-[#1A1916] space-y-2">
                <span className="text-[10px] font-mono uppercase tracking-wider text-steel block">
                  Embed Highlights:
                </span>
                <ul className="text-xs text-slate dark:text-[#A8A49C] space-y-1 list-disc pl-4">
                  <li>Responsive layout automatically scales on mobile and desktop viewports.</li>
                  <li>Live contact exchange and vCard download work right inside the frame.</li>
                  <li>Updates to {employee.full_name}&apos;s card in admin reflect on embedded sites instantly.</li>
                </ul>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
