import React, { useState } from 'react';
import {
  X,
  Code2,
  Copy,
  Check,
  Layout,
  Smartphone,
  QrCode,
  Layers
} from 'lucide-react';
import { Employee, CompanySettings } from '../../../types';
import Button from '../../common/Button';
import Input from '../../common/Input';

interface WidgetEditorModalProps {
  isOpen: boolean;
  onClose: () => void;
  employees: Employee[];
  company: CompanySettings;
}

type WidgetStyle = 'floating_badge' | 'inline_card' | 'qr_chip' | 'full_frame';

export const WidgetEditorModal: React.FC<WidgetEditorModalProps> = ({
  isOpen,
  onClose,
  employees,
  company,
}) => {
  const [selectedEmpId, setSelectedEmpId] = useState<string>(employees[0]?.id || '');
  const [widgetStyle, setWidgetStyle] = useState<WidgetStyle>('floating_badge');
  const [widgetTheme, setWidgetTheme] = useState<'light' | 'dark' | 'brand'>('light');
  const [position, setPosition] = useState<'bottom-right' | 'bottom-left'>('bottom-right');
  const [codeFormat, setCodeFormat] = useState<'html' | 'react' | 'iframe'>('html');
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const selectedEmp = employees.find((e) => e.id === selectedEmpId) || employees[0];
  const cardUrl = selectedEmp ? `${window.location.origin}/card/${selectedEmp.slug}` : window.location.origin;

  // Code snippets
  const getHtmlSnippet = () => {
    if (!selectedEmp) return '<!-- Please select an active card first -->';
    if (widgetStyle === 'floating_badge') {
      return `<!-- Zuntra Floating Contact Badge -->
<div id="zuntra-widget"
  data-card="${selectedEmp.slug}"
  data-theme="${widgetTheme}"
  data-position="${position}"></div>
<script src="${window.location.origin}/widget.js" async></script>`;
    } else if (widgetStyle === 'inline_card') {
      return `<!-- Zuntra Inline Digital Card Widget -->
<div class="zuntra-card-inline"
  data-card="${selectedEmp.slug}"
  data-theme="${widgetTheme}"
  style="max-width: 380px; width: 100%; border-radius: 16px; overflow: hidden;"></div>
<script src="${window.location.origin}/widget.js" async></script>`;
    } else if (widgetStyle === 'qr_chip') {
      return `<!-- Zuntra QR Chip -->
<a href="${cardUrl}" target="_blank" rel="noopener noreferrer"
  style="display: inline-flex; align-items: center; gap: 8px; padding: 8px 16px; border-radius: 999px; background: #1C1C1E; color: #FFFFFF; text-decoration: none; font-family: -apple-system, BlinkMacSystemFont, sans-serif; font-size: 13px; font-weight: 500;">
  <span>Connect with ${selectedEmp.full_name}</span>
  <span style="font-size: 10px; opacity: 0.7;">[SCAN QR] &rarr;</span>
</a>`;
    } else {
      return `<!-- Zuntra Card Iframe Embed -->
<iframe
  src="${cardUrl}?embed=true"
  title="${selectedEmp.full_name} - Digital Business Card"
  width="100%"
  height="620"
  style="border: 0; border-radius: 16px; box-shadow: 0 4px 20px rgba(0,0,0,0.08);"
  loading="lazy">
</iframe>`;
    }
  };

  const getReactSnippet = () => {
    if (!selectedEmp) return '// Please select an active card first';
    if (widgetStyle === 'full_frame') {
      return `import React from 'react';

export const ZuntraCardEmbed = () => (
  <iframe
    src="${cardUrl}?embed=true"
    title="${selectedEmp.full_name} Digital Card"
    className="w-full max-w-sm h-[620px] rounded-2xl border-0 shadow-lg"
    loading="lazy"
  />
);`;
    }
    return `import { useEffect } from 'react';

export const ZuntraWidget = () => {
  useEffect(() => {
    const s = document.createElement('script');
    s.src = '${window.location.origin}/widget.js';
    s.async = true;
    document.body.appendChild(s);
    return () => { document.body.removeChild(s); };
  }, []);

  return (
    <div
      id="zuntra-widget"
      data-card="${selectedEmp.slug}"
      data-style="${widgetStyle}"
      data-theme="${widgetTheme}"
      data-position="${position}"
    />
  );
};`;
  };

  const activeSnippet = codeFormat === 'react' ? getReactSnippet() : getHtmlSnippet();

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(activeSnippet);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      console.error('Failed to copy widget code');
    }
  };

  const stylesList: { id: WidgetStyle; name: string; desc: string; icon: React.ComponentType<{ size?: number; className?: string }> }[] = [
    {
      id: 'floating_badge',
      name: 'Floating Corner Pill',
      desc: 'Discreet interactive badge in screen corner that pops up the card',
      icon: Layout,
    },
    {
      id: 'inline_card',
      name: 'Inline Mini-Card',
      desc: 'Compact card embed for blog sidebars, author bios & footers',
      icon: Layers,
    },
    {
      id: 'qr_chip',
      name: 'Connect & QR Chip',
      desc: 'Ultra-lightweight pill link with instant QR scanner trigger',
      icon: QrCode,
    },
    {
      id: 'full_frame',
      name: 'Full Card Embed',
      desc: 'Responsive container showing full digital card with micro-interactions',
      icon: Smartphone,
    },
  ];

  return (
    <div className="fixed inset-0 z-50 bg-ink/40 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
      <div className="bg-white border border-hairline rounded-2xl w-full max-w-6xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden animate-scale-up">
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-hairline bg-surface">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-indigo-600 text-white flex items-center justify-center">
              <Code2 size={18} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-sans text-xl text-ink font-normal">
                  Embeddable Web Widget Studio
                </h2>
                <span className="text-[10px] font-mono uppercase bg-indigo-50 text-indigo-700 border border-indigo-200 px-2 py-0.5 rounded font-semibold">
                  WEB WIDGET
                </span>
              </div>
              <p className="text-xs text-slate mt-0.5">
                Generate and customize embeddable widgets for your company website, documentation, blog, or personal portfolio.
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

        {/* Modal Body: Split Controls + Interactive Simulation */}
        <div className="flex-1 overflow-y-auto grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-hairline">
          {/* Left Column: Widget Customizer (6 cols) */}
          <div className="lg:col-span-6 p-6 sm:p-8 space-y-6">
            {/* Step 1: Select Card */}
            <div>
              <label className="form-label mb-1.5">1. Target Card to Embed</label>
              {employees.length > 0 ? (
                <Input
                  as="select"
                  value={selectedEmpId}
                  onChange={(e) => setSelectedEmpId(e.target.value)}
                  className="font-medium text-xs sm:text-sm"
                >
                  {employees.map((emp) => (
                    <option key={emp.id} value={emp.id}>
                      {emp.full_name} — {emp.job_title} ({emp.card_type || 'business'})
                    </option>
                  ))}
                </Input>
              ) : (
                <div className="text-xs text-rose-600">No cards found. Please create a card first.</div>
              )}
            </div>

            {/* Step 2: Widget Format */}
            <div className="space-y-2">
              <label className="form-label">2. Widget Layout & Format</label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {stylesList.map((st) => {
                  const Icon = st.icon;
                  const isSelected = widgetStyle === st.id;
                  return (
                    <Button
                      variant="ghost"
                      key={st.id}
                      type="button"
                      onClick={() => setWidgetStyle(st.id)}
                      className={`p-3 rounded-xl border text-left transition-all ${
                        isSelected
                          ? 'bg-ink text-white border-ink shadow-sm'
                          : 'bg-surface text-ink border-hairline hover:border-slate'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <Icon size={16} className={isSelected ? 'text-brand-blue' : 'text-slate'} />
                        <span className="font-sans text-xs font-semibold">{st.name}</span>
                      </div>
                      <p className={`text-[10px] mt-1 line-clamp-2 ${isSelected ? 'text-white/70' : 'text-slate'}`}>
                        {st.desc}
                      </p>
                    </Button>
                  );
                })}
              </div>
            </div>

            {/* Step 3: Appearance & Position */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-hairline">
              <div>
                <label className="form-label mb-1.5">Color Palette</label>
                <div className="flex gap-2">
                  {(['light', 'dark', 'brand'] as const).map((t) => (
                    <Button
                      variant="ghost"
                      key={t}
                      type="button"
                      onClick={() => setWidgetTheme(t)}
                      className={`flex-1 py-1.5 rounded-lg text-xs font-mono capitalize border transition-all ${
                        widgetTheme === t ? 'bg-ink text-white border-ink' : 'bg-surface text-slate border-hairline'
                      }`}
                    >
                      {t}
                    </Button>
                  ))}
                </div>
              </div>

              {widgetStyle === 'floating_badge' && (
                <div>
                  <label className="form-label mb-1.5">Screen Position</label>
                  <div className="flex gap-2">
                    {(['bottom-right', 'bottom-left'] as const).map((pos) => (
                      <Button
                        variant="ghost"
                        key={pos}
                        type="button"
                        onClick={() => setPosition(pos)}
                        className={`flex-1 py-1.5 rounded-lg text-xs font-mono border transition-all ${
                          position === pos ? 'bg-ink text-white border-ink' : 'bg-surface text-slate border-hairline'
                        }`}
                      >
                        {pos === 'bottom-right' ? 'Bottom Right' : 'Bottom Left'}
                      </Button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Step 4: Generated Embed Code */}
            <div className="space-y-2 pt-2 border-t border-hairline">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono uppercase tracking-wider text-slate font-medium">
                  3. Generated Embed Code
                </span>
                <div className="flex items-center gap-1 bg-surface p-1 rounded-lg border border-hairline">
                  {(['html', 'react', 'iframe'] as const).map((fmt) => (
                    <Button
                      variant="ghost"
                      key={fmt}
                      type="button"
                      onClick={() => setCodeFormat(fmt)}
                      className={`px-2 py-0.5 rounded text-[10px] font-mono uppercase transition-all ${
                        codeFormat === fmt ? 'bg-white text-ink shadow-2xs font-semibold' : 'text-slate'
                      }`}
                    >
                      {fmt}
                    </Button>
                  ))}
                </div>
              </div>

              <div className="relative">
                <pre className="p-3.5 rounded-xl bg-ink text-surface font-mono text-xs overflow-x-auto border border-black/10 leading-relaxed">
                  <code>{activeSnippet}</code>
                </pre>
                <Button
                  variant="ghost"
                  type="button"
                  onClick={handleCopy}
                  className="absolute top-2.5 right-2.5 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-mono bg-white text-ink shadow-sm hover:bg-surface border border-hairline transition-all"
                >
                  {copied ? <Check size={12} className="text-emerald-600" /> : <Copy size={12} />}
                  <span>{copied ? 'Copied!' : 'Copy Code'}</span>
                </Button>
              </div>
            </div>
          </div>

          {/* Right Column: Live Simulated Website Preview (6 cols) */}
          <div className="lg:col-span-6 bg-surface p-6 sm:p-8 flex flex-col justify-between overflow-y-auto">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-mono uppercase tracking-widest text-slate">
                  Simulated Webpage Preview
                </span>
                <span className="text-[10px] font-mono text-slate bg-white px-2 py-0.5 rounded border border-hairline">
                  Desktop & Mobile Responsive
                </span>
              </div>

              {/* Simulated Browser Frame */}
              <div className="w-full rounded-2xl border border-hairline bg-white shadow-lg overflow-hidden flex flex-col min-h-[460px] relative">
                {/* Browser address bar */}
                <div className="bg-surface border-b border-hairline px-4 py-2.5 flex items-center gap-2">
                  <div className="flex items-center gap-1.5">
                    <div className="w-2.5 h-2.5 rounded-full bg-rose-400" />
                    <div className="w-2.5 h-2.5 rounded-full bg-amber-400" />
                    <div className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
                  </div>
                  <div className="flex-1 max-w-xs mx-auto bg-white border border-hairline rounded-md px-3 py-0.5 text-[11px] font-mono text-slate text-center truncate">
                    your-website.com/about-us
                  </div>
                </div>

                {/* Simulated Webpage Content */}
                <div className="p-6 flex-1 space-y-4 relative">
                  <div className="h-6 bg-surface rounded-md w-1/3" />
                  <div className="space-y-2">
                    <div className="h-3 bg-surface rounded-md w-full" />
                    <div className="h-3 bg-surface rounded-md w-5/6" />
                    <div className="h-3 bg-surface rounded-md w-4/6" />
                  </div>

                  {/* Inline Mini-Card Render if selected */}
                  {widgetStyle === 'inline_card' && selectedEmp && (
                    <div className="my-6 max-w-sm mx-auto p-4 rounded-2xl border border-hairline shadow-md bg-white space-y-3 animate-fade-in">
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 rounded-full overflow-hidden border border-hairline bg-surface shrink-0">
                          {selectedEmp.profile_photo_url ? (
                            <img
                              src={selectedEmp.profile_photo_url}
                              alt={selectedEmp.full_name}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center font-sans font-semibold text-ink">
                              {selectedEmp.full_name.charAt(0)}
                            </div>
                          )}
                        </div>
                        <div>
                          <h4 className="font-sans text-sm font-semibold text-ink leading-tight">
                            {selectedEmp.full_name}
                          </h4>
                          <p className="text-xs text-slate">{selectedEmp.job_title}</p>
                          <span className="text-[10px] font-mono text-brand-blue uppercase">
                            {company?.company_name}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 pt-2 border-t border-hairline">
                        <a
                          href={cardUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="flex-1 py-1.5 text-center text-xs font-medium rounded-lg bg-ink text-white hover:bg-charcoal transition-colors"
                        >
                          View Card
                        </a>
                        <Button
                          variant="ghost"
                          type="button"
                          onClick={() => alert(`Saving contact for ${selectedEmp.full_name}`)}
                          className="flex-1 py-1.5 text-center text-xs font-medium rounded-lg border border-hairline text-ink hover:bg-surface"
                        >
                          Save Contact
                        </Button>
                      </div>
                    </div>
                  )}

                  {/* QR Chip Render if selected */}
                  {widgetStyle === 'qr_chip' && selectedEmp && (
                    <div className="my-6 text-center animate-fade-in">
                      <a
                        href={cardUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-ink text-white text-xs font-mono shadow-md hover:bg-charcoal transition-colors"
                      >
                        <QrCode size={14} className="text-brand-blue" />
                        <span>Connect with {selectedEmp.full_name}</span>
                        <span className="text-[10px] opacity-70">&rarr;</span>
                      </a>
                    </div>
                  )}

                  {/* Full Frame Render if selected */}
                  {widgetStyle === 'full_frame' && selectedEmp && (
                    <div className="my-4 max-w-xs mx-auto rounded-2xl border border-hairline shadow-md p-4 bg-white text-center space-y-2 animate-fade-in">
                      <div className="w-16 h-16 rounded-full mx-auto overflow-hidden border border-hairline">
                        {selectedEmp.profile_photo_url ? (
                          <img
                            src={selectedEmp.profile_photo_url}
                            alt={selectedEmp.full_name}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center font-bold text-xl">
                            {selectedEmp.full_name.charAt(0)}
                          </div>
                        )}
                      </div>
                      <h4 className="font-sans text-base font-normal">{selectedEmp.full_name}</h4>
                      <p className="text-xs text-slate">{selectedEmp.job_title}</p>
                      <a
                        href={cardUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-block px-4 py-1.5 rounded-lg bg-ink text-white text-xs font-mono uppercase"
                      >
                        Launch Interactive Card
                      </a>
                    </div>
                  )}

                  {/* Floating Corner Badge Render */}
                  {widgetStyle === 'floating_badge' && selectedEmp && (
                    <div
                      className={`absolute bottom-4 ${
                        position === 'bottom-right' ? 'right-4' : 'left-4'
                      } animate-fade-in z-20`}
                    >
                      <div className="flex items-center gap-2.5 p-2 rounded-full bg-ink text-white shadow-xl border border-white/20 hover:scale-105 transition-all cursor-pointer">
                        <div className="w-8 h-8 rounded-full overflow-hidden bg-white/20 relative">
                          {selectedEmp.profile_photo_url ? (
                            <img
                              src={selectedEmp.profile_photo_url}
                              alt={selectedEmp.full_name}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center font-bold text-xs">
                              {selectedEmp.full_name.charAt(0)}
                            </div>
                          )}
                          <div className="w-2 h-2 rounded-full bg-emerald-400 absolute bottom-0 right-0 ring-1 ring-black" />
                        </div>
                        <div className="pr-3 text-left">
                          <div className="text-xs font-semibold leading-tight line-clamp-1">
                            {selectedEmp.full_name}
                          </div>
                          <div className="text-[10px] text-white/70 font-mono">Digital Card</div>
                        </div>
                      </div>
                    </div>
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

export default WidgetEditorModal;
