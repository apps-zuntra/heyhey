import React, { useState } from 'react';
import {
  X,
  Mail,
  Copy,
  Check
} from 'lucide-react';
import { Employee, CompanySettings } from '../../../types';
import Button from '../../common/Button';
import Input from '../../common/Input';

interface SignatureBannerEditorModalProps {
  isOpen: boolean;
  onClose: () => void;
  employees: Employee[];
  company: CompanySettings;
}

type SignatureStyle = 'executive_banner' | 'modern_compact' | 'promo_strip';

export const SignatureBannerEditorModal: React.FC<SignatureBannerEditorModalProps> = ({
  isOpen,
  onClose,
  employees,
  company,
}) => {
  const [selectedEmpId, setSelectedEmpId] = useState<string>(employees[0]?.id || '');
  const [sigStyle, setSigStyle] = useState<SignatureStyle>('executive_banner');

  // Custom Promotional Banner Strip
  const [includePromoBanner, setIncludePromoBanner] = useState(true);
  const [promoText, setPromoText] = useState('✨ Meet us at the Global Summit 2026 • Book a 15-min meeting');
  const [promoUrl, setPromoUrl] = useState('');
  const [promoBgColor, setPromoBgColor] = useState('#1C1C1E');

  const [activeGuideTab, setActiveGuideTab] = useState<'gmail' | 'outlook' | 'apple'>('gmail');
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const selectedEmp = employees.find((e) => e.id === selectedEmpId) || employees[0];
  const cardUrl = selectedEmp ? `${window.location.origin}/card/${selectedEmp.slug}` : window.location.origin;
  const effectivePromoUrl = promoUrl || cardUrl;

  const generateSignatureHtml = () => {
    if (!selectedEmp) return '';

    const avatarHtml = selectedEmp.profile_photo_url
      ? `<img src="${selectedEmp.profile_photo_url}" alt="${selectedEmp.full_name}" width="64" height="64" style="border-radius: 50%; object-fit: cover; display: block; border: 1px solid #E5E7EB;" />`
      : `<div style="width: 64px; height: 64px; background: #1C1C1E; color: #FFFFFF; border-radius: 50%; text-align: center; line-height: 64px; font-size: 22px; font-weight: bold;">${selectedEmp.full_name.charAt(0)}</div>`;

    const promoBannerHtml = includePromoBanner
      ? `<tr>
  <td colspan="2" style="padding-top: 14px;">
    <a href="${effectivePromoUrl}" target="_blank" rel="noopener noreferrer" style="display: block; padding: 10px 14px; background-color: ${promoBgColor}; color: #FFFFFF; text-decoration: none; border-radius: 8px; font-size: 11px; font-weight: 500; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
      ${promoText} &rarr;
    </a>
  </td>
</tr>`
      : '';

    return `
<table cellpadding="0" cellspacing="0" border="0" style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; font-size: 13px; line-height: 1.4; color: #1C1C1E; max-width: 480px;">
  <tr>
    <td style="padding-right: 16px; vertical-align: top;">
      ${avatarHtml}
    </td>
    <td style="border-left: 2px solid #2563EB; padding-left: 16px; vertical-align: top;">
      <div style="font-weight: 700; font-size: 16px; color: #1C1C1E; letter-spacing: -0.2px;">${selectedEmp.full_name}</div>
      <div style="color: #4B5563; font-size: 12px; margin-top: 2px;">${selectedEmp.job_title}</div>
      <div style="color: #6B7280; font-size: 11px; text-transform: uppercase; letter-spacing: 0.5px; margin-top: 2px; font-weight: 600;">${company?.company_name || ''}</div>
      
      <div style="margin-top: 6px; font-size: 11px; color: #6B7280;">
        ${selectedEmp.phone ? `<span>T: <a href="tel:${selectedEmp.phone}" style="color: #4B5563; text-decoration: none;">${selectedEmp.phone}</a></span> &nbsp;|&nbsp; ` : ''}
        <span>E: <a href="mailto:${selectedEmp.email}" style="color: #4B5563; text-decoration: none;">${selectedEmp.email}</a></span>
      </div>

      <div style="margin-top: 10px;">
        <a href="${cardUrl}" target="_blank" rel="noopener noreferrer" style="display: inline-block; padding: 5px 12px; background-color: #1C1C1E; color: #FFFFFF; text-decoration: none; border-radius: 999px; font-size: 11px; font-weight: 500;">
          View Verified Digital Card &rarr;
        </a>
      </div>
    </td>
  </tr>
  ${promoBannerHtml}
</table>`;
  };

  const handleCopySignature = async () => {
    if (!selectedEmp) return;
    const html = generateSignatureHtml();
    const plainText = `${selectedEmp.full_name}\n${selectedEmp.job_title} | ${company.company_name}\nDigital Card: ${cardUrl}\n${includePromoBanner ? promoText : ''}`;

    try {
      const blob = new Blob([html], { type: 'text/html' });
      const textBlob = new Blob([plainText], { type: 'text/plain' });
      await navigator.clipboard.write([
        new ClipboardItem({
          'text/html': blob,
          'text/plain': textBlob,
        }),
      ]);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      navigator.clipboard.writeText(plainText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-ink/40 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
      <div className="bg-white border border-hairline rounded-2xl w-full max-w-6xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden animate-scale-up">
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-hairline bg-surface">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-rose-600 text-white flex items-center justify-center">
              <Mail size={18} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-sans text-xl text-ink font-normal">
                  Email Signature & Signature Banner Studio
                </h2>
                <span className="text-[10px] font-mono uppercase bg-rose-50 text-rose-700 border border-rose-200 px-2 py-0.5 rounded font-semibold">
                  SIGNATURE BANNER
                </span>
              </div>
              <p className="text-xs text-slate mt-0.5">
                Generate verified HTML email signatures and promotional banner strips formatted for Gmail, Outlook, and Apple Mail.
              </p>
            </div>
          </div>
          <Button
            variant="ghost"
            onClick={onClose}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-slate hover:text-ink hover:bg-black/5 transition-colors cursor-pointer"
          >
            <X size={18} />
          </Button>
        </div>

        {/* Modal Body: Split Form + Live Signature Preview */}
        <div className="flex-1 overflow-y-auto grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-hairline">
          {/* Left Column: Customization Controls (6 cols) */}
          <div className="lg:col-span-6 p-6 sm:p-8 space-y-6">
            {/* Step 1: Select Cardholder */}
            <div>
              <label className="form-label mb-1.5">1. Target Cardholder</label>
              {employees.length > 0 ? (
                <Input
                  as="select"
                  value={selectedEmpId}
                  onChange={(e) => setSelectedEmpId(e.target.value)}
                  className="font-medium text-xs sm:text-sm"
                >
                  {employees.map((emp) => (
                    <option key={emp.id} value={emp.id}>
                      {emp.full_name} ({emp.job_title})
                    </option>
                  ))}
                </Input>
              ) : (
                <div className="text-xs text-slate">No cardholders found.</div>
              )}
            </div>

            {/* Step 2: Signature Style */}
            <div className="space-y-2">
              <label className="form-label">2. Signature Layout Style</label>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { id: 'executive_banner', name: 'Executive Banner', desc: 'Full branded card with blue accent border' },
                  { id: 'promo_strip', name: 'Campaign Strip Banner', desc: 'Prominent marketing banner callout strip' },
                ].map((s) => (
                  <Button
                    variant="ghost"
                    key={s.id}
                    type="button"
                    onClick={() => setSigStyle(s.id as SignatureStyle)}
                    className={`p-3 rounded-xl border text-left transition-all ${
                      sigStyle === s.id
                        ? 'bg-ink text-white border-ink shadow-sm'
                        : 'bg-surface text-ink border-hairline hover:border-slate'
                    }`}
                  >
                    <div className="font-sans text-xs font-semibold">{s.name}</div>
                    <div className={`text-[10px] mt-0.5 ${sigStyle === s.id ? 'text-white/70' : 'text-slate'}`}>
                      {s.desc}
                    </div>
                  </Button>
                ))}
              </div>
            </div>

            {/* Step 3: Promotional Banner Strip Options */}
            <div className="space-y-3 pt-2 border-t border-hairline">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono uppercase tracking-wider text-slate font-medium">
                  3. Promotional Footer Banner Strip
                </span>
                <label className="flex items-center gap-2 text-xs cursor-pointer">
                  <input
                    type="checkbox"
                    checked={includePromoBanner}
                    onChange={(e) => setIncludePromoBanner(e.target.checked)}
                    className="rounded text-brand-blue"
                  />
                  <span className="font-medium">Enable Banner Strip</span>
                </label>
              </div>

              {includePromoBanner && (
                <div className="space-y-3 p-4 rounded-xl bg-surface border border-hairline animate-fade-in">
                  <Input
                    label="Banner Strip Callout Text"
                    type="text"
                    value={promoText}
                    onChange={(e) => setPromoText(e.target.value)}
                    placeholder="e.g. Join our live product demo • Book 15 mins"
                  />

                  <Input
                    label="Destination Link (Leave empty to point to Digital Card)"
                    type="url"
                    value={promoUrl}
                    onChange={(e) => setPromoUrl(e.target.value)}
                    placeholder={cardUrl}
                  />

                  <div>
                    <label className="form-label mb-1.5">Banner Strip Background Tone</label>
                    <div className="flex gap-2">
                      {[
                        { label: 'Obsidian Black', color: '#1C1C1E' },
                        { label: 'Royal Blue', color: '#2563EB' },
                        { label: 'Emerald Pine', color: '#059669' },
                        { label: 'Warm Bronze', color: '#B45309' },
                      ].map((c) => (
                        <Button
                          variant="ghost"
                          key={c.color}
                          type="button"
                          onClick={() => setPromoBgColor(c.color)}
                          className={`flex-1 py-1.5 rounded-lg text-[10px] font-mono border transition-all text-white ${
                            promoBgColor === c.color ? 'ring-2 ring-black/40 shadow-xs' : 'opacity-85 hover:opacity-100'
                          }`}
                          style={{ background: c.color }}
                        >
                          {c.label}
                        </Button>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Step 4: One-Click Copy */}
            <div className="pt-2">
              <Button
                variant="primary"
                type="button"
                onClick={handleCopySignature}
                className="w-full flex items-center justify-center gap-2 py-3 shadow-md"
              >
                {copied ? <Check size={16} className="text-emerald-400" /> : <Copy size={16} />}
                <span>{copied ? 'HTML Signature Copied to Clipboard!' : 'Copy Formatted HTML Signature'}</span>
              </Button>
            </div>
          </div>

          {/* Right Column: Live Email Client Compose Simulation (6 cols) */}
          <div className="lg:col-span-6 bg-surface p-6 sm:p-8 flex flex-col justify-between overflow-y-auto">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-mono uppercase tracking-widest text-slate">
                  Email Compose Window Simulation
                </span>
                <span className="text-[10px] font-mono text-slate bg-white px-2 py-0.5 rounded border border-hairline">
                  Gmail & Outlook Ready
                </span>
              </div>

              {/* Simulated Mail Client Window */}
              <div className="w-full rounded-2xl border border-hairline bg-white shadow-lg overflow-hidden flex flex-col min-h-[380px]">
                {/* Mail header bar */}
                <div className="bg-surface border-b border-hairline px-4 py-2.5 space-y-1.5">
                  <div className="flex items-center gap-2 text-xs text-slate">
                    <span className="w-12 font-mono text-[10px] uppercase">To:</span>
                    <span className="text-ink">partner@enterprise.com</span>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-slate border-t border-hairline/60 pt-1.5">
                    <span className="w-12 font-mono text-[10px] uppercase">Subject:</span>
                    <span className="text-ink font-medium">Partnership Follow-up & Verified Credentials</span>
                  </div>
                </div>

                {/* Email Body & Signature */}
                <div className="p-6 flex-1 space-y-4">
                  <p className="text-xs text-slate leading-relaxed">
                    Hi Michael,<br /><br />
                    Great connecting earlier today. As promised, I&apos;ve attached our credentials and product deck below. Feel free to connect directly via my verified digital card.
                  </p>

                  <div className="pt-4 border-t border-dashed border-hairline">
                    {/* Rendered HTML signature container */}
                    <div
                      className="p-3 rounded-xl bg-surface/50 border border-hairline/60 select-all"
                      dangerouslySetInnerHTML={{ __html: generateSignatureHtml() }}
                    />
                  </div>
                </div>
              </div>

              {/* Setup Instruction Tabs */}
              <div className="p-4 rounded-xl bg-white border border-hairline space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-ink">Setup Instructions</span>
                  <div className="flex gap-1">
                    {(['gmail', 'outlook', 'apple'] as const).map((tab) => (
                      <Button
                        variant="ghost"
                        key={tab}
                        type="button"
                        onClick={() => setActiveGuideTab(tab)}
                        className={`px-2 py-0.5 rounded text-[10px] font-mono uppercase ${
                          activeGuideTab === tab ? 'bg-ink text-white' : 'text-slate hover:bg-surface'
                        }`}
                      >
                        {tab}
                      </Button>
                    ))}
                  </div>
                </div>

                <div className="text-xs text-slate leading-relaxed">
                  {activeGuideTab === 'gmail' && (
                    <p>Click &ldquo;Copy Formatted HTML Signature&rdquo; above. In Gmail, click ⚙️ Settings → See all settings → General → Signature → create new, paste into the box, and save.</p>
                  )}
                  {activeGuideTab === 'outlook' && (
                    <p>In Outlook Web, click ⚙️ Settings → Mail → Compose and reply → Email signature → paste into the editor and check &ldquo;Automatically include my signature&rdquo;.</p>
                  )}
                  {activeGuideTab === 'apple' && (
                    <p>In Apple Mail, open Settings/Preferences → Signatures → click (+), uncheck &ldquo;Always match my default message font&rdquo;, and paste.</p>
                  )}
                </div>
              </div>
            </div>

            <div className="pt-4 flex items-center justify-end">
              <Button variant="primary" type="button" onClick={onClose}>
                Done
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SignatureBannerEditorModal;
