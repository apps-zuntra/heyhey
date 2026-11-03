import React, { useEffect, useMemo, useState } from 'react';
import { CalendarDays, Check, Copy, Download, Globe2, Image as ImageIcon, LayoutTemplate, Link2, Mail, MapPin, MessageCircle, Palette, PanelTop, Phone, Settings2, UserRound, X } from 'lucide-react';
import { useDialogFocus } from '../../../hooks/useDialogFocus';
import { SignatureField, SignatureFont, SignatureSize, SignatureStyle, signatureHtml } from '../../../utils/signature';
import { downloadText, publicCardUrl, resolveCardCompanyName, safeWebUrl } from '../../../utils/presentation';
import { ACCENT_SWATCHES, normalizeAccent } from '../../../utils/accent';
import { CompanySettings, Employee } from '../../../types';
import Button from '../../common/Button';
import Input from '../../common/Input';
import './signature-studio.css';

interface SignatureBannerEditorModalProps {
  isOpen: boolean;
  onClose: () => void;
  employees: Employee[];
  company: CompanySettings;
}

type StudioSection = 'details' | 'email' | 'links' | 'design' | 'banner' | 'settings';
const NAV_ITEMS = [
  { id: 'details', label: 'Details', icon: UserRound },
  { id: 'email', label: 'Email', icon: Mail },
  { id: 'links', label: 'Links', icon: Link2 },
  { id: 'design', label: 'Design', icon: Palette },
  { id: 'banner', label: 'Banners', icon: PanelTop },
  { id: 'settings', label: 'Settings', icon: Settings2 },
] as const;
const THEMES: string[] = ACCENT_SWATCHES.filter(swatch => swatch.name !== 'Lime').map(swatch => swatch.value);
/** Email clients fetch the icons from this address, so copied signatures always point at the live site. */
const SITE_ORIGIN = safeWebUrl(import.meta.env?.VITE_PUBLIC_SITE_URL || '') || 'https://heyheyy.com';
const FIELD_OPTIONS: { id: SignatureField; label: string; icon: React.ComponentType<{ size?: number }> }[] = [
  { id: 'phone', label: 'Phone', icon: Phone },
  { id: 'email', label: 'Email', icon: Mail },
  { id: 'website', label: 'Website', icon: Globe2 },
  { id: 'location', label: 'Location', icon: MapPin },
  { id: 'linkedin', label: 'LinkedIn', icon: Link2 },
  { id: 'instagram', label: 'Instagram', icon: Link2 },
  { id: 'whatsapp', label: 'WhatsApp', icon: MessageCircle },
  { id: 'calendar', label: 'Booking', icon: CalendarDays },
];
const LAYOUTS: { id: SignatureStyle; label: string; hint: string }[] = [
  { id: 'executive_banner', label: 'Portrait', hint: 'Photo and details' },
  { id: 'modern_compact', label: 'Minimal', hint: 'One contact line' },
  { id: 'promo_strip', label: 'Campaign', hint: 'With a banner' },
];
const INSTALL_STEPS: Record<'gmail' | 'outlook' | 'apple', string[]> = {
  gmail: [
    'Click “Copy formatted signature” below.',
    'In Gmail on a computer, click the gear icon, then “See all settings”.',
    'Scroll to “Signature”, click “Create new” and give it a name.',
    'Paste into the signature box.',
    'Under “Signature defaults”, choose it for new emails and replies.',
    'Click “Save Changes” at the bottom. Nothing applies until you do.',
  ],
  outlook: [
    'Click “Copy formatted signature” below.',
    'Outlook on the web: click the gear icon and search for “Signature”. Classic Outlook: File → Options → Mail → Signatures.',
    'Create a new signature and paste into the editor.',
    'Choose it as the default for new messages and replies.',
    'Save.',
  ],
  apple: [
    'Click “Copy formatted signature” below.',
    'In Mail on a Mac, open Mail → Settings → Signatures.',
    'Pick your account, click + and name the signature.',
    'Untick “Always match my default message font”, or the formatting is lost.',
    'Paste into the preview box, then close the window to save.',
  ],
};
const SAVED_KEY = 'heyheyy.signature.';
const initialFields: Record<SignatureField, boolean> = {
  phone: true, email: true, website: true, location: true, linkedin: true, instagram: true, whatsapp: true, calendar: true,
};

export const SignatureBannerEditorModal: React.FC<SignatureBannerEditorModalProps> = ({ isOpen, onClose, employees, company }) => {
  const dialogRef = useDialogFocus(isOpen, onClose);
  const [editorView, setEditorView] = useState<'edit' | 'preview'>('edit');
  const [activeSection, setActiveSection] = useState<StudioSection>('design');
  const [selectedEmpId, setSelectedEmpId] = useState(employees[0]?.id || '');
  const [sigStyle, setSigStyle] = useState<SignatureStyle>('executive_banner');
  const [signatureSize, setSignatureSize] = useState<SignatureSize>('medium');
  const [font, setFont] = useState<SignatureFont>('Arial');
  const [pickedAccent, setPickedAccent] = useState('');
  const [visibleFields, setVisibleFields] = useState(initialFields);
  const [saveLabel, setSaveLabel] = useState('Save contact');
  const [includePromoBanner, setIncludePromoBanner] = useState(false);
  const [promoText, setPromoText] = useState('See what we are building');
  const [promoUrl, setPromoUrl] = useState('');
  const [promoBgColor, setPromoBgColor] = useState('#211915');
  const [activeGuideTab, setActiveGuideTab] = useState<'gmail' | 'outlook' | 'apple'>('gmail');
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState('');

  useEffect(() => {
    if (!employees.some((employee) => employee.id === selectedEmpId)) setSelectedEmpId(employees[0]?.id || '');
  }, [employees, selectedEmpId]);
  // Each card remembers its own signature design in this browser.
  const [restoredFor, setRestoredFor] = useState('');
  useEffect(() => {
    if (!selectedEmpId || restoredFor === selectedEmpId) return;
    try {
      const saved = JSON.parse(localStorage.getItem(SAVED_KEY + selectedEmpId) || 'null');
      if (saved && typeof saved === 'object') {
        if (['executive_banner', 'modern_compact', 'promo_strip'].includes(saved.sigStyle)) setSigStyle(saved.sigStyle);
        if (['small', 'medium', 'large'].includes(saved.signatureSize)) setSignatureSize(saved.signatureSize);
        if (['Arial', 'Georgia', 'Trebuchet MS'].includes(saved.font)) setFont(saved.font);
        setPickedAccent(normalizeAccent(saved.pickedAccent) || '');
        if (saved.visibleFields && typeof saved.visibleFields === 'object') setVisibleFields({ ...initialFields, ...saved.visibleFields });
        if (typeof saved.saveLabel === 'string') setSaveLabel(saved.saveLabel.slice(0, 40));
        setIncludePromoBanner(saved.includePromoBanner === true);
        if (typeof saved.promoText === 'string') setPromoText(saved.promoText.slice(0, 120));
        if (typeof saved.promoUrl === 'string') setPromoUrl(saved.promoUrl.slice(0, 500));
        if (/^#[0-9a-f]{6}$/i.test(saved.promoBgColor || '')) setPromoBgColor(saved.promoBgColor);
      }
    } catch { /* storage unavailable or corrupt: keep defaults */ }
    setRestoredFor(selectedEmpId);
  }, [selectedEmpId, restoredFor]);
  useEffect(() => {
    if (!selectedEmpId || restoredFor !== selectedEmpId) return;
    try {
      localStorage.setItem(SAVED_KEY + selectedEmpId, JSON.stringify({ sigStyle, signatureSize, font, pickedAccent, visibleFields, saveLabel, includePromoBanner, promoText, promoUrl, promoBgColor }));
    } catch { /* ignore */ }
  }, [restoredFor, selectedEmpId, sigStyle, signatureSize, font, pickedAccent, visibleFields, saveLabel, includePromoBanner, promoText, promoUrl, promoBgColor]);
  useEffect(() => {
    dialogRef.current?.querySelector('.signature-studio__body')?.scrollTo({ top: 0 });
  }, [editorView, activeSection, dialogRef]);

  const selectedEmp = employees.find((employee) => employee.id === selectedEmpId) || employees[0];
  // Follows the card's own accent (then the brand colour) until a colour is picked here.
  const accent = normalizeAccent(pickedAccent) || normalizeAccent(selectedEmp?.accent_color) || (/^#[0-9a-f]{6}$/i.test(company.primary_color || '') ? company.primary_color : THEMES[0]);
  const cardUrl = selectedEmp ? publicCardUrl(selectedEmp.slug) : window.location.origin;
  const effectivePromo = includePromoBanner || sigStyle === 'promo_strip'
    ? { text: promoText, url: promoUrl || cardUrl, color: promoBgColor }
    : undefined;
  const buildHtml = (assetBase: string) => selectedEmp ? signatureHtml(selectedEmp, company, {
    style: sigStyle, cardUrl, promo: effectivePromo, accent, font, size: signatureSize, visibleFields, saveLabel, assetBase,
  }) : '';
  // The preview loads icons from this app so it works locally; the copied signature always uses the live site.
  const previewHtml = useMemo(() => buildHtml(window.location.origin), [selectedEmp, company, sigStyle, cardUrl, effectivePromo, accent, font, signatureSize, visibleFields, saveLabel]); // eslint-disable-line react-hooks/exhaustive-deps
  const generatedHtml = useMemo(() => buildHtml(SITE_ORIGIN), [selectedEmp, company, sigStyle, cardUrl, effectivePromo, accent, font, signatureSize, visibleFields, saveLabel]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!isOpen) return null;

  const fieldAvailable = (field: SignatureField) => {
    if (!selectedEmp) return false;
    const privacy = selectedEmp.channel_visibility || {};
    if (privacy[field as keyof typeof privacy] === false) return false;
    if (field === 'phone') return Boolean(selectedEmp.phone) && company.card_settings?.showDirectCall !== false;
    if (field === 'email') return Boolean(selectedEmp.email);
    if (field === 'website') return Boolean(selectedEmp.website_url);
    if (field === 'location') return Boolean(selectedEmp.location);
    if (field === 'linkedin') return Boolean(selectedEmp.linkedin_url);
    if (field === 'instagram') return Boolean(selectedEmp.instagram_url);
    if (field === 'calendar') return Boolean(selectedEmp.calendar_url);
    return Boolean(selectedEmp.whatsapp_number) && company.card_settings?.showWhatsApp !== false;
  };

  const handleCopySignature = async () => {
    if (!selectedEmp) return;
    setCopyError('');
    const companyName = resolveCardCompanyName(selectedEmp, company);
    const plainText = [
      selectedEmp.full_name,
      [selectedEmp.job_title, companyName].filter(Boolean).join(' · '),
      selectedEmp.email,
      selectedEmp.phone,
      'Digital card: ' + cardUrl,
    ].filter(Boolean).join('\n');
    try {
      await navigator.clipboard.write([new ClipboardItem({
        'text/html': new Blob([generatedHtml], { type: 'text/html' }),
        'text/plain': new Blob([plainText], { type: 'text/plain' }),
      })]);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      // Older browsers lack rich clipboard writes: select the rendered preview and copy it instead.
      try {
        const node = dialogRef.current?.querySelector('.signature-preview__paper > div');
        const selection = window.getSelection();
        if (!node || !selection) throw new Error('no selection');
        const range = document.createRange();
        range.selectNodeContents(node);
        selection.removeAllRanges();
        selection.addRange(range);
        if (!document.execCommand('copy')) throw new Error('copy refused');
        selection.removeAllRanges();
        setCopied(true);
        window.setTimeout(() => setCopied(false), 2200);
      } catch {
        setCopyError('Copy is blocked in this browser. Download the HTML instead, or select the preview and copy it.');
      }
    }
  };

  const toggleField = (field: SignatureField) => {
    if (fieldAvailable(field)) setVisibleFields((current) => ({ ...current, [field]: !current[field] }));
  };

  const fieldButtons = (options = FIELD_OPTIONS) => (
    <div className="signature-field-grid">
      {options.map(({ id, label, icon: Icon }) => {
        const available = fieldAvailable(id);
        return (
          <button key={id} type="button" disabled={!available} aria-pressed={available && visibleFields[id]} onClick={() => toggleField(id)} title={available ? 'Toggle ' + label : label + ' is unavailable on this card'}>
            <Icon size={21} /><span>{label}</span>
          </button>
        );
      })}
    </div>
  );

  const renderSection = () => {
    if (activeSection === 'details') return (
      <>
        <div className="signature-control-card">
          <label className="signature-control-label" htmlFor="signature-cardholder">Cardholder</label>
          {employees.length ? (
            <Input id="signature-cardholder" as="select" value={selectedEmpId} onChange={(event) => setSelectedEmpId(event.target.value)}>
              {employees.map((employee) => <option key={employee.id} value={employee.id}>{employee.full_name}</option>)}
            </Input>
          ) : <p className="signature-helper">No cardholders found.</p>}
        </div>
        <div className="signature-control-card">
          <div className="signature-panel-heading">
            <div><span className="signature-control-label">Profile image</span><p className="signature-helper">Uses the portrait from the digital card.</p></div>
            <div className="signature-photo-chip">{selectedEmp?.profile_photo_url ? <img src={selectedEmp.profile_photo_url} alt="" /> : <ImageIcon size={20} />}</div>
          </div>
        </div>
        <div className="signature-control-card"><span className="signature-control-label">Details shown</span>{fieldButtons(FIELD_OPTIONS.slice(0, 4))}</div>
      </>
    );

    if (activeSection === 'email') return (
      <>
        <div className="signature-control-card">
          <label className="signature-control-label" htmlFor="signature-save-label">Card button label</label>
          <Input id="signature-save-label" value={saveLabel} maxLength={28} onChange={(event) => setSaveLabel(event.target.value)} placeholder="Save contact" />
          <p className="signature-helper">This button opens the cardholder’s live digital card.</p>
        </div>
        <div className="signature-control-card signature-info-card"><Mail size={20} /><div><strong>Ready for inboxes</strong><p>Contact links use email-safe HTML that works in Gmail, Outlook, and Apple Mail.</p></div></div>
      </>
    );

    if (activeSection === 'links') return (
      <div className="signature-control-card">
        <span className="signature-control-label">Contact and social links</span>
        <p className="signature-helper">Choose which available links appear in the signature.</p>
        {fieldButtons()}
      </div>
    );

    if (activeSection === 'banner') return (
      <>
        <div className="signature-control-card">
          <div className="signature-panel-heading">
            <div><span className="signature-control-label">Promotional banner</span><p className="signature-helper">Add one focused call to action.</p></div>
            <button type="button" className="signature-switch" aria-pressed={includePromoBanner} onClick={() => setIncludePromoBanner((value) => !value)}><span /></button>
          </div>
        </div>
        {(includePromoBanner || sigStyle === 'promo_strip') && (
          <div className="signature-control-card signature-control-stack">
            <Input label="Banner text" value={promoText} onChange={(event) => setPromoText(event.target.value)} />
            <Input label="Destination" value={promoUrl} onChange={(event) => setPromoUrl(event.target.value)} placeholder={cardUrl} />
            <div><span className="signature-control-label">Banner color</span><div className="signature-color-row">
              {['#211915', '#2563eb', '#06705c', '#a84b24'].map((color) => <button key={color} type="button" aria-label={'Use ' + color + ' for banner'} aria-pressed={promoBgColor === color} onClick={() => setPromoBgColor(color)} style={{ backgroundColor: color }} />)}
            </div></div>
          </div>
        )}
      </>
    );

    if (activeSection === 'settings') return (
      <>
        <div className="signature-control-card">
          <span className="signature-control-label">Install your signature</span>
          <div className="signature-guide-tabs">
            {(['gmail', 'outlook', 'apple'] as const).map((tab) => <button key={tab} type="button" aria-pressed={activeGuideTab === tab} onClick={() => setActiveGuideTab(tab)}>{tab === 'apple' ? 'Apple Mail' : tab}</button>)}
          </div>
          <ol className="signature-guide-steps">
            {INSTALL_STEPS[activeGuideTab].map((step) => <li key={step}>{step}</li>)}
          </ol>
          <p className="signature-guide-copy">Send yourself a test email to check it. On phones, the Gmail and Outlook apps only support plain-text signatures; Apple Mail on iPhone supports ones with images.</p>
        </div>
        <button type="button" className="signature-download-button" disabled={!selectedEmp} onClick={() => downloadText(generatedHtml, (selectedEmp?.slug || 'card') + '-signature.html', 'text/html')}><Download size={18} /> Download HTML</button>
      </>
    );

    return (
      <>
        <div className="signature-control-card">
          <span className="signature-control-label">Pick a layout</span>
          <div className="signature-layout-grid">
            {LAYOUTS.map((layout) => <button key={layout.id} type="button" aria-pressed={sigStyle === layout.id} onClick={() => setSigStyle(layout.id)}><LayoutTemplate size={20} /><strong>{layout.label}</strong><small>{layout.hint}</small></button>)}
          </div>
        </div>
        <div className="signature-control-card">
          <label className="signature-control-label" htmlFor="signature-font">Font</label>
          <select id="signature-font" value={font} onChange={(event) => setFont(event.target.value as SignatureFont)}><option value="Arial">Arial</option><option value="Georgia">Georgia</option><option value="Trebuchet MS">Trebuchet</option></select>
        </div>
        <div className="signature-control-card">
          <span className="signature-control-label">Choose theme</span>
          <div className="signature-color-row">{THEMES.map((color) => <button key={color} type="button" aria-label={'Use theme ' + color} aria-pressed={accent.toLowerCase() === color.toLowerCase()} onClick={() => setPickedAccent(color)} style={{ backgroundColor: color }} />)}</div>
        </div>
        <div className="signature-control-card">
          <span className="signature-control-label">Size</span>
          <div className="signature-size-picker">{(['small', 'medium', 'large'] as const).map((value) => <button key={value} type="button" aria-pressed={signatureSize === value} onClick={() => setSignatureSize(value)}>{value}</button>)}</div>
        </div>
      </>
    );
  };

  return (
    <div ref={dialogRef} role="dialog" aria-modal="true" aria-label="Email signature studio" tabIndex={-1} className="signature-studio" data-view={editorView}>
      <div className="signature-studio__window">
        <header className="signature-studio__header">
          <div><span className="signature-studio__eyebrow">Digital card tools</span><h2>Email signature studio</h2></div>
          <button type="button" onClick={onClose} aria-label="Close signature studio"><X size={20} /></button>
        </header>
        <div className="signature-studio__mobile-tabs" aria-label="Editor view">
          <button type="button" aria-pressed={editorView === 'edit'} onClick={() => setEditorView('edit')}>Customize</button>
          <button type="button" aria-pressed={editorView === 'preview'} onClick={() => setEditorView('preview')}>Preview</button>
        </div>
        <div className="signature-studio__body">
          <nav className="signature-studio__nav" aria-label="Signature sections">
            {NAV_ITEMS.map(({ id, label, icon: Icon }) => <button key={id} type="button" aria-current={activeSection === id ? 'page' : undefined} onClick={() => { setActiveSection(id); setEditorView('edit'); }}><Icon size={22} /><span>{label}</span></button>)}
          </nav>
          <section className="signature-studio__controls" aria-label={activeSection + ' settings'}>
            <div className="signature-studio__section-title"><span>{NAV_ITEMS.find((item) => item.id === activeSection)?.label}</span><p>Make it yours, then copy it straight into your email.</p></div>
            {renderSection()}
          </section>
          <section className="signature-studio__preview" aria-label="Live signature preview">
            <div className="signature-preview__topline"><div><span>Live preview</span><small>{selectedEmp?.full_name || 'Select a cardholder'}</small></div><span className="signature-preview__badge">Email safe</span></div>
            <div className="signature-preview__canvas"><div className="signature-preview__paper">{selectedEmp ? <div dangerouslySetInnerHTML={{ __html: previewHtml }} /> : <p>Add a cardholder to preview a signature.</p>}</div></div>
            <div className="signature-preview__caption"><Check size={16} /><span>Links open the cardholder’s current contact details.</span></div>
          </section>
        </div>
        <footer className="signature-studio__footer">
          <div><strong>Ready to use</strong><span>Copy once, then paste into your email settings.</span></div>
          {copyError && <p role="alert">{copyError}</p>}
          <Button variant="primary" type="button" disabled={!selectedEmp} onClick={handleCopySignature}>{copied ? <Check size={17} /> : <Copy size={17} />}{copied ? 'Signature copied' : 'Copy formatted signature'}</Button>
        </footer>
      </div>
    </div>
  );
};

export default SignatureBannerEditorModal;
