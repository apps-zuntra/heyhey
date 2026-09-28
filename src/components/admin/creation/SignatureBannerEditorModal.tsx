import { useDialogFocus } from '../../../hooks/useDialogFocus';
import React, { useState, useEffect } from 'react';
import { signatureHtml, SignatureStyle } from '../../../utils/signature';
import { publicCardUrl, downloadText, resolveCardCompanyName } from '../../../utils/presentation';
import {
  X,
  Mail,
  Copy,
  Check,
  Settings,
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



export const SignatureBannerEditorModal: React.FC<SignatureBannerEditorModalProps> = ({
  isOpen,
  onClose,
  employees,
  company,
}) => {
  const [editorView, setEditorView] = useState<'edit' | 'preview'>('edit');
  const dialogRef = useDialogFocus(isOpen, onClose);
  useEffect(() => { dialogRef.current?.querySelector('.studio-body')?.scrollTo({top:0}); }, [editorView]);
  const [selectedEmpId, setSelectedEmpId] = useState<string>(employees[0]?.id || '');
  const [sigStyle, setSigStyle] = useState<SignatureStyle>('executive_banner');

  // Custom Promotional Banner Strip
  const [includePromoBanner, setIncludePromoBanner] = useState(false);
  const [promoText, setPromoText] = useState('Let’s make something great together');
  const [promoUrl, setPromoUrl] = useState('');
  const [promoBgColor, setPromoBgColor] = useState('#1C1C1E');

  const [activeGuideTab, setActiveGuideTab] = useState<'gmail' | 'outlook' | 'apple'>('gmail');
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState('');

  if (!isOpen) return null;

  const selectedEmp = employees.find((e) => e.id === selectedEmpId) || employees[0];
  const cardUrl = selectedEmp ? publicCardUrl(selectedEmp.slug) : window.location.origin;
  const effectivePromoUrl = promoUrl || cardUrl;

  const generateSignatureHtml = () => selectedEmp ? signatureHtml(selectedEmp, company, {
    style: sigStyle, cardUrl, promo: includePromoBanner ? {text: promoText, url: effectivePromoUrl, color: promoBgColor} : undefined,
  }) : '';

  const handleCopySignature = async () => {
    if (!selectedEmp) return;
    setCopyError('');
    const html = generateSignatureHtml();
    const compBrand = resolveCardCompanyName(selectedEmp, company);
    const plainText = `${selectedEmp.full_name}\n${selectedEmp.job_title}${compBrand ? ` | ${compBrand}` : ''}\nDigital Card: ${cardUrl}\n${includePromoBanner ? promoText : ''}`;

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
      setCopyError('Formatted copy is unavailable in this browser. Download the HTML, open it, then copy the rendered signature.');
    }
  };

  return (
    <div ref={dialogRef} role="dialog" aria-modal="true" aria-label="Email signature studio" tabIndex={-1} data-view={editorView} className="creation-studio fixed inset-0 z-50 bg-ink/40 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
      <div className="studio-panel bg-white border border-hairline rounded-2xl w-full max-w-6xl max-h-[92dvh] flex flex-col shadow-2xl overflow-hidden animate-scale-up">
        {/* Modal Header */}
        <div className="studio-header flex items-center justify-between gap-4 px-6 py-4 border-b border-hairline bg-white">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-rose-600 text-white flex items-center justify-center">
              <Mail size={18} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-sans text-xl text-ink font-normal">
                  Email signature studio
                </h2>
                <span className="text-[10px] font-mono uppercase bg-rose-50 text-rose-700 border border-rose-200 px-2 py-0.5 rounded font-semibold">
                  SIGNATURE BANNER
                </span>
              </div>
              <p className="text-xs text-slate mt-0.5">
                A considered sign-off. Your identity, your brand, and a clear next step.
              </p>
            </div>
          </div>
          <Button
            variant="ghost"
            onClick={onClose}
            aria-label="Close editor"
            className="w-8 h-8 rounded-lg flex items-center justify-center text-slate hover:text-ink hover:bg-black/5 transition-colors cursor-pointer"
          >
            <X size={18} />
          </Button>
        </div>

        {/* Modal Body: Split Form + Live Signature Preview */}
        <div className="studio-mobile-tabs" aria-label="Editor view"><button type="button" aria-pressed={editorView==='edit'} onClick={()=>setEditorView('edit')}>Edit</button><button type="button" aria-pressed={editorView==='preview'} onClick={()=>setEditorView('preview')}>Preview</button></div>
        <div className="studio-body flex-1 min-h-0 overflow-y-auto grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-hairline">
          {/* Left Column: Customization Controls (6 cols) */}
          <div className="studio-controls lg:col-span-6 p-6 sm:p-8 space-y-6">
            {/* Step 1: Select Cardholder */}
            <div>
              <label className="form-label mb-1.5">1. Target Cardholder</label>
              {employees.length > 0 ? (
                <Input
                  as="select"
                  value={selectedEmpId}
                  onChange={(e) => setSelectedEmpId(e.target.value)}
                  aria-label="Select card" className="font-medium text-xs sm:text-sm"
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
                  { id: 'executive_banner', name: 'Editorial', desc: 'Portrait, brand color and clear contact details' },
                  { id: 'modern_compact', name: 'Essential', desc: 'A compact, text-first signature' },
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
                disabled={!selectedEmp}
                className="w-full flex items-center justify-center gap-2 py-3 shadow-md"
              >
                {copied ? <Check size={16} className="text-emerald-400" /> : <Copy size={16} />}
                <span>{copied ? 'Formatted signature copied' : 'Copy Formatted HTML Signature'}</span>
              </Button>
              <Button variant="ghost" disabled={!selectedEmp} onClick={() => downloadText(generateSignatureHtml(), `${selectedEmp?.slug || 'signature'}-signature.html`, 'text/html')} className="w-full mt-2">Download HTML</Button>
              {copyError && <p role="alert" className="text-sm mt-3 text-amber-800">{copyError}</p>}
            </div>
          </div>

          {/* Right Column: Live Email Client Compose Simulation (6 cols) */}
          <div className="studio-preview lg:col-span-6 bg-surface p-6 sm:p-8 flex flex-col justify-between overflow-y-auto">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-mono uppercase tracking-widest text-slate">
                  Your signature, in context
                </span>
                <span className="text-[10px] font-mono text-slate bg-white px-2 py-0.5 rounded border border-hairline">
                  Email preview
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
                    <span className="text-ink font-medium">Lovely to connect</span>
                  </div>
                </div>

                {/* Email Body & Signature */}
                <div className="p-6 flex-1 space-y-4">
                  <p className="text-xs text-slate leading-relaxed">
                    Hi Michael,<br /><br />
                    Great connecting earlier today. I&apos;d love to continue our conversation. You can find my contact details below.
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
                    <p className="flex items-center gap-1.5 flex-wrap">
                      <span>Click &ldquo;Copy Formatted HTML Signature&rdquo; above. In Gmail, navigate to</span>
                      <span className="inline-flex items-center gap-1 font-medium text-ink bg-surface-soft px-1.5 py-0.5 rounded border border-hairline text-[11px]">
                        <Settings size={12} className="text-slate" /> Settings
                      </span>
                      <span>→ See all settings → General → Signature → create new, paste into the box, and save.</span>
                    </p>
                  )}
                  {activeGuideTab === 'outlook' && (
                    <p className="flex items-center gap-1.5 flex-wrap">
                      <span>In Outlook Web, click</span>
                      <span className="inline-flex items-center gap-1 font-medium text-ink bg-surface-soft px-1.5 py-0.5 rounded border border-hairline text-[11px]">
                        <Settings size={12} className="text-slate" /> Settings
                      </span>
                      <span>→ Mail → Compose and reply → Email signature → paste into the editor and check &ldquo;Automatically include my signature&rdquo;.</span>
                    </p>
                  )}
                  {activeGuideTab === 'apple' && (
                    <p>In Apple Mail, open Settings/Preferences → Signatures → click (+), uncheck &ldquo;Always match my default message font&rdquo;, and paste.</p>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Fixed Modal Footer */}
        <footer className="shrink-0 px-6 py-3.5 border-t border-hairline bg-surface flex items-center justify-between gap-3">
          <p className="text-xs text-slate hidden sm:block">
            Signatures include clean inline styles verified across Gmail, Outlook, and Apple Mail.
          </p>
          <div className="flex items-center gap-3 ml-auto">
            <Button variant="ghost" type="button" onClick={onClose}>
              Close
            </Button>
            <Button variant="primary" disabled={!selectedEmp} onClick={handleCopySignature}>
              {copied ? <Check size={16} /> : <Copy size={16} />}
              {copied ? 'Signature Copied' : 'Copy Formatted Signature'}
            </Button>
          </div>
        </footer>
      </div>
    </div>
  );
};

export default SignatureBannerEditorModal;
