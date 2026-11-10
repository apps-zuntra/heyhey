import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle, CalendarDays, Check, Copy, Download, Globe2, Image as ImageIcon, LayoutTemplate, Link2, Mail, MapPin, MessageCircle, Palette, PanelTop, Phone, Settings2, UserRound, UsersRound, X } from 'lucide-react';
import { useDialogFocus } from '../../../hooks/useDialogFocus';
import { SignatureField, SignatureFont, SignatureSize, SignatureStyle, signatureHtml } from '../../../utils/signature';
import { downloadText, publicCardUrl, resolveCardCompanyName, safeWebUrl } from '../../../utils/presentation';
import { ACCENT_SWATCHES, normalizeAccent } from '../../../utils/accent';
import { DEFAULT_SIGNATURE_FIELDS, DEFAULT_SIGNATURE_SETTINGS, DEFAULT_TEAM_SIGNATURE_TEMPLATE, SIGNATURE_OVERRIDE_GROUPS, SIGNATURE_STORAGE_PREFIX, mergeSignatureSettings, sanitizeSignatureSettings, sanitizeTeamSignatureTemplate, type SignatureOverrideGroup, type SignatureSettings, type TeamSignatureTemplate } from '../../../utils/signature-settings';
import { dataStore } from '../../../lib/store';
import { signatureQualityChecks } from '../../../utils/signature-quality';
import { CompanySettings, Employee } from '../../../types';
import Button from '../../common/Button';
import Input from '../../common/Input';
import { SignatureInstallGuides, type SignatureGuideId } from '../../signature/SignatureInstallGuides';
import { ClientTestRenderPanel } from '../../signature/ClientTestRenderPanel';
import './signature-studio.css';

interface SignatureBannerEditorModalProps {
  isOpen: boolean;
  onClose: () => void;
  employees: Employee[];
  company: CompanySettings;
}

type StudioSection = 'details' | 'email' | 'links' | 'design' | 'banner' | 'team' | 'settings';
const NAV_ITEMS = [
  { id: 'details', label: 'Details', icon: UserRound },
  { id: 'email', label: 'Email', icon: Mail },
  { id: 'links', label: 'Links', icon: Link2 },
  { id: 'design', label: 'Design', icon: Palette },
  { id: 'banner', label: 'Banners', icon: PanelTop },
  { id: 'team', label: 'Team', icon: UsersRound },
  { id: 'settings', label: 'Settings', icon: Settings2 },
] as const;
const THEMES: string[] = ACCENT_SWATCHES.filter(swatch => swatch.name !== 'Lime').map(swatch => swatch.value);
/** Email clients fetch the icons from this address, so copied signatures always point at the live site. */
const SITE_ORIGIN = safeWebUrl(import.meta.env?.VITE_PUBLIC_SITE_URL || '') || 'https://www.heyheyy.me';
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
export const SignatureBannerEditorModal: React.FC<SignatureBannerEditorModalProps> = ({ isOpen, onClose, employees, company }) => {
  const dialogRef = useDialogFocus(isOpen, onClose);
  const [editorView, setEditorView] = useState<'edit' | 'preview'>('edit');
  const [activeSection, setActiveSection] = useState<StudioSection>('design');
  const [selectedEmpId, setSelectedEmpId] = useState(employees[0]?.id || '');
  const [sigStyle, setSigStyle] = useState<SignatureStyle>('executive_banner');
  const [signatureSize, setSignatureSize] = useState<SignatureSize>('medium');
  const [font, setFont] = useState<SignatureFont>('Arial');
  const [pickedAccent, setPickedAccent] = useState('');
  const [visibleFields, setVisibleFields] = useState(DEFAULT_SIGNATURE_FIELDS);
  const [saveLabel, setSaveLabel] = useState('Save contact');
  const [includePromoBanner, setIncludePromoBanner] = useState(false);
  const [promoText, setPromoText] = useState('See what we are building');
  const [promoUrl, setPromoUrl] = useState('');
  const [promoBgColor, setPromoBgColor] = useState('#211915');
  const [campaignImageUrl, setCampaignImageUrl] = useState('');
  const [campaignLinkUrl, setCampaignLinkUrl] = useState('');
  const [campaignAltText, setCampaignAltText] = useState('');
  const [campaignStartDate, setCampaignStartDate] = useState('');
  const [campaignEndDate, setCampaignEndDate] = useState('');
  const [activeGuideTab, setActiveGuideTab] = useState<SignatureGuideId>('gmail');
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState('');
  const [logoWidth, setLogoWidth] = useState<number | null>(null);
  const [persistenceState, setPersistenceState] = useState<'loading' | 'saved' | 'saving' | 'offline' | 'migrated'>('loading');
  const [workspaceId, setWorkspaceId] = useState('');
  const [canManageTeam, setCanManageTeam] = useState(false);
  const [teamTemplate, setTeamTemplate] = useState<TeamSignatureTemplate | null>(null);
  const [teamDraft, setTeamDraft] = useState<TeamSignatureTemplate>(DEFAULT_TEAM_SIGNATURE_TEMPLATE);
  const [teamSaveState, setTeamSaveState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const lastPersisted = useRef('');

  useEffect(() => {
    if (!employees.some((employee) => employee.id === selectedEmpId)) setSelectedEmpId(employees[0]?.id || '');
  }, [employees, selectedEmpId]);
  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;
    void (async () => {
      try {
        const org = await dataStore.getActiveOrganization();
        if (!org || cancelled) return;
        setWorkspaceId(org.id);
        const canManage = org.member_role === 'owner' || org.member_role === 'admin';
        setCanManageTeam(canManage);
        const stored = await dataStore.getTeamSignature(org.id);
        if (cancelled) return;
        const clean = stored ? sanitizeTeamSignatureTemplate(stored) : null;
        setTeamTemplate(clean);
        setTeamDraft(clean || sanitizeTeamSignatureTemplate(DEFAULT_TEAM_SIGNATURE_TEMPLATE));
      } catch {
        if (!cancelled) {
          setCanManageTeam(false);
          setTeamTemplate(null);
          setTeamDraft(sanitizeTeamSignatureTemplate(DEFAULT_TEAM_SIGNATURE_TEMPLATE));
        }
      }
    })();
    return () => { cancelled = true; };
  }, [isOpen]);
  // Server settings win. Browser settings are retained as an offline fallback and
  // are moved to the workspace automatically when no server copy exists yet.
  const [restoredFor, setRestoredFor] = useState('');
  useEffect(() => {
    if (!selectedEmpId) return;
    let cancelled = false;
    setRestoredFor('');
    setPersistenceState('loading');
    let localSettings: SignatureSettings | null = null;
    try {
      const raw = JSON.parse(localStorage.getItem(SIGNATURE_STORAGE_PREFIX + selectedEmpId) || 'null');
      if (raw && typeof raw === 'object') localSettings = sanitizeSignatureSettings(raw);
    } catch { /* storage unavailable or corrupt */ }

    const apply = (saved: SignatureSettings) => {
      setSigStyle(saved.sigStyle);
      setSignatureSize(saved.signatureSize);
      setFont(saved.font);
      setPickedAccent(saved.pickedAccent);
      setVisibleFields(saved.visibleFields);
      setSaveLabel(saved.saveLabel);
      setIncludePromoBanner(saved.includePromoBanner);
      setPromoText(saved.promoText);
      setPromoUrl(saved.promoUrl);
      setPromoBgColor(saved.promoBgColor);
      setCampaignImageUrl(saved.campaignImageUrl);
      setCampaignLinkUrl(saved.campaignLinkUrl);
      setCampaignAltText(saved.campaignAltText);
      setCampaignStartDate(saved.campaignStartDate);
      setCampaignEndDate(saved.campaignEndDate);
    };

    void (async () => {
      let resolved = localSettings || sanitizeSignatureSettings(DEFAULT_SIGNATURE_SETTINGS);
      let state: typeof persistenceState = 'offline';
      try {
        const serverSettings = await dataStore.getSignature(selectedEmpId);
        if (serverSettings) {
          resolved = sanitizeSignatureSettings(serverSettings);
          state = 'saved';
        } else if (localSettings) {
          resolved = sanitizeSignatureSettings(await dataStore.saveSignature(selectedEmpId, localSettings));
          state = 'migrated';
        } else {
          state = 'saved';
        }
      } catch {
        // Missing connection or a not-yet-applied migration must never destroy the local design.
        state = 'offline';
      }
      if (cancelled) return;
      apply(resolved);
      const serialized = JSON.stringify(resolved);
      lastPersisted.current = serialized;
      try { localStorage.setItem(SIGNATURE_STORAGE_PREFIX + selectedEmpId, serialized); } catch { /* storage unavailable */ }
      setRestoredFor(selectedEmpId);
      setPersistenceState(state);
    })();
    return () => { cancelled = true; };
  }, [selectedEmpId]);

  const settingsForSave = useMemo<SignatureSettings>(() => sanitizeSignatureSettings({
    sigStyle,
    signatureSize,
    font,
    pickedAccent,
    visibleFields,
    saveLabel,
    includePromoBanner,
    promoText,
    promoUrl,
    promoBgColor,
    campaignImageUrl,
    campaignLinkUrl,
    campaignAltText,
    campaignStartDate,
    campaignEndDate,
  }), [sigStyle, signatureSize, font, pickedAccent, visibleFields, saveLabel, includePromoBanner, promoText, promoUrl, promoBgColor, campaignImageUrl, campaignLinkUrl, campaignAltText, campaignStartDate, campaignEndDate]);
  const activeTeamTemplate = canManageTeam ? teamDraft : teamTemplate;
  const effectiveSettings = useMemo(() => mergeSignatureSettings(settingsForSave, activeTeamTemplate), [settingsForSave, activeTeamTemplate]);
  const canOverride = (group: SignatureOverrideGroup) => !activeTeamTemplate?.enabled || activeTeamTemplate.allowedOverrides.includes(group);

  useEffect(() => {
    if (!selectedEmpId || restoredFor !== selectedEmpId) return;
    const serialized = JSON.stringify(settingsForSave);
    try { localStorage.setItem(SIGNATURE_STORAGE_PREFIX + selectedEmpId, serialized); } catch { /* storage unavailable */ }
    if (serialized === lastPersisted.current) return;
    setPersistenceState('saving');
    const timer = window.setTimeout(() => {
      void dataStore.saveSignature(selectedEmpId, settingsForSave).then((saved) => {
        const clean = sanitizeSignatureSettings(saved);
        const cleanSerialized = JSON.stringify(clean);
        lastPersisted.current = cleanSerialized;
        try { localStorage.setItem(SIGNATURE_STORAGE_PREFIX + selectedEmpId, cleanSerialized); } catch { /* storage unavailable */ }
        setPersistenceState('saved');
      }).catch(() => setPersistenceState('offline'));
    }, 650);
    return () => window.clearTimeout(timer);
  }, [restoredFor, selectedEmpId, settingsForSave]);
  useEffect(() => {
    dialogRef.current?.querySelector('.signature-studio__body')?.scrollTo({ top: 0 });
  }, [editorView, activeSection, dialogRef]);

  const selectedEmp = employees.find((employee) => employee.id === selectedEmpId) || employees[0];
  // Follows the card's own accent (then the brand colour) until a colour is picked here.
  const accent = normalizeAccent(effectiveSettings.pickedAccent) || normalizeAccent(selectedEmp?.accent_color) || (/^#[0-9a-f]{6}$/i.test(company.primary_color || '') ? company.primary_color : THEMES[0]);
  const cardUrl = selectedEmp ? publicCardUrl(selectedEmp.slug) : window.location.origin;
  const effectivePromo = effectiveSettings.includePromoBanner || effectiveSettings.sigStyle === 'promo_strip'
    ? { text: effectiveSettings.promoText, url: effectiveSettings.promoUrl || cardUrl, color: effectiveSettings.promoBgColor }
    : undefined;
  const effectiveCampaign = effectiveSettings.campaignImageUrl ? {
    imageUrl: effectiveSettings.campaignImageUrl,
    linkUrl: effectiveSettings.campaignLinkUrl,
    altText: effectiveSettings.campaignAltText,
    startDate: effectiveSettings.campaignStartDate,
    endDate: effectiveSettings.campaignEndDate,
  } : undefined;
  const buildHtml = (assetBase: string, allowInsecurePreview = false) => selectedEmp ? signatureHtml(selectedEmp, company, {
    style: effectiveSettings.sigStyle, cardUrl, promo: effectivePromo, campaign: effectiveCampaign, accent, font: effectiveSettings.font, size: effectiveSettings.signatureSize, visibleFields: effectiveSettings.visibleFields, saveLabel: effectiveSettings.saveLabel, assetBase,
    allowInsecurePreview,
  }) : '';
  // The preview loads icons from this app so it works locally; the copied signature always uses the live site.
  const previewHtml = useMemo(() => buildHtml(window.location.origin, true), [selectedEmp, company, cardUrl, effectivePromo, effectiveCampaign, accent, effectiveSettings]); // eslint-disable-line react-hooks/exhaustive-deps
  const generatedHtml = useMemo(() => buildHtml(SITE_ORIGIN, false), [selectedEmp, company, cardUrl, effectivePromo, effectiveCampaign, accent, effectiveSettings]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    setLogoWidth(null);
    if (!company.logo_url) return;
    const image = new Image();
    image.onload = () => setLogoWidth(image.naturalWidth || null);
    image.onerror = () => setLogoWidth(null);
    image.src = company.logo_url;
    return () => { image.onload = null; image.onerror = null; };
  }, [company.logo_url]);

  const hasContactMethod = Boolean(selectedEmp && (
    (effectiveSettings.visibleFields.email && selectedEmp.email && selectedEmp.channel_visibility?.email !== false)
    || (effectiveSettings.visibleFields.phone && selectedEmp.phone && selectedEmp.channel_visibility?.phone !== false && company.card_settings?.showDirectCall !== false)
    || (effectiveSettings.visibleFields.website && selectedEmp.website_url && selectedEmp.channel_visibility?.website !== false)
    || (effectiveSettings.visibleFields.whatsapp && selectedEmp.whatsapp_number && selectedEmp.channel_visibility?.whatsapp !== false && company.card_settings?.showWhatsApp !== false)
    || (effectiveSettings.visibleFields.calendar && selectedEmp.calendar_url && selectedEmp.channel_visibility?.calendar !== false)
  ));
  const qualityChecks = useMemo(() => signatureQualityChecks({
    html: generatedHtml,
    logoWidth,
    imageSources: [company.logo_url, selectedEmp?.profile_photo_url || '', effectiveSettings.campaignImageUrl],
    hasContactMethod,
    missingMeaningfulAlt: Boolean(effectiveSettings.campaignImageUrl && !effectiveSettings.campaignAltText.trim()),
  }), [generatedHtml, logoWidth, company.logo_url, selectedEmp?.profile_photo_url, effectiveSettings.campaignImageUrl, effectiveSettings.campaignAltText, hasContactMethod]);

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
    if (fieldAvailable(field) && canOverride('fields')) setVisibleFields((current) => ({ ...current, [field]: !current[field] }));
  };

  const fieldButtons = (options = FIELD_OPTIONS) => (
    <div className="signature-field-grid">
      {options.map(({ id, label, icon: Icon }) => {
        const available = fieldAvailable(id);
        return (
          <button key={id} type="button" disabled={!available || !canOverride('fields')} aria-pressed={available && effectiveSettings.visibleFields[id]} onClick={() => toggleField(id)} title={!canOverride('fields') ? 'Locked by the team signature template' : available ? 'Toggle ' + label : label + ' is unavailable on this card'}>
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
          <Input id="signature-save-label" value={effectiveSettings.saveLabel} disabled={!canOverride('button')} maxLength={28} onChange={(event) => setSaveLabel(event.target.value)} placeholder="Save contact" />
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
            <button type="button" className="signature-switch" disabled={!canOverride('campaign')} aria-pressed={effectiveSettings.includePromoBanner} onClick={() => setIncludePromoBanner((value) => !value)}><span /></button>
          </div>
        </div>
        {(effectiveSettings.includePromoBanner || effectiveSettings.sigStyle === 'promo_strip') && (
          <div className="signature-control-card signature-control-stack">
            <Input label="Banner text" value={effectiveSettings.promoText} disabled={!canOverride('campaign')} onChange={(event) => setPromoText(event.target.value)} />
            <Input label="Destination" value={canOverride('campaign') ? promoUrl : effectiveSettings.promoUrl} disabled={!canOverride('campaign')} onChange={(event) => setPromoUrl(event.target.value)} placeholder={cardUrl} />
            <div><span className="signature-control-label">Banner color</span><div className="signature-color-row">
              {['#211915', '#2563eb', '#06705c', '#a84b24'].map((color) => <button key={color} type="button" disabled={!canOverride('campaign')} aria-label={'Use ' + color + ' for banner'} aria-pressed={effectiveSettings.promoBgColor === color} onClick={() => setPromoBgColor(color)} style={{ backgroundColor: color }} />)}
            </div></div>
          </div>
        )}
        <div className="signature-control-card signature-control-stack">
          <div><span className="signature-control-label">Campaign image</span><p className="signature-helper">Shown below the signature only while its date window is active.</p></div>
          <Input label="Image URL" value={canOverride('campaign') ? campaignImageUrl : effectiveSettings.campaignImageUrl} disabled={!canOverride('campaign')} onChange={(event) => setCampaignImageUrl(event.target.value)} placeholder="https://cdn.example.com/campaign.png" />
          {effectiveSettings.campaignImageUrl && <>
            <Input label="Image description" value={canOverride('campaign') ? campaignAltText : effectiveSettings.campaignAltText} disabled={!canOverride('campaign')} maxLength={160} onChange={(event) => setCampaignAltText(event.target.value)} placeholder="Visit us at the annual conference" />
            <Input label="Link URL (optional)" value={canOverride('campaign') ? campaignLinkUrl : effectiveSettings.campaignLinkUrl} disabled={!canOverride('campaign')} onChange={(event) => setCampaignLinkUrl(event.target.value)} placeholder="https://example.com/event" />
            <div className="signature-campaign-dates"><Input label="Starts (optional)" type="date" value={canOverride('campaign') ? campaignStartDate : effectiveSettings.campaignStartDate} disabled={!canOverride('campaign')} onChange={(event) => setCampaignStartDate(event.target.value)} /><Input label="Ends (optional)" type="date" min={(canOverride('campaign') ? campaignStartDate : effectiveSettings.campaignStartDate) || undefined} value={canOverride('campaign') ? campaignEndDate : effectiveSettings.campaignEndDate} disabled={!canOverride('campaign')} onChange={(event) => setCampaignEndDate(event.target.value)} /></div>
            <p className="signature-helper">Start and end dates are inclusive. Leave either one blank for an open-ended campaign.</p>
          </>}
        </div>
      </>
    );

    if (activeSection === 'team') {
      if (!canManageTeam) return <div className="signature-control-card signature-info-card"><UsersRound size={20} /><div><strong>Admin access required</strong><p>Workspace owners and admins manage the team signature template.</p></div></div>;
      const updateTeamSettings = (changes: Partial<SignatureSettings>) => setTeamDraft((current) => ({ ...current, settings: sanitizeSignatureSettings({ ...current.settings, ...changes }) }));
      const toggleTeamField = (field: SignatureField) => updateTeamSettings({ visibleFields: { ...teamDraft.settings.visibleFields, [field]: !teamDraft.settings.visibleFields[field] } });
      const toggleOverride = (group: SignatureOverrideGroup) => setTeamDraft((current) => ({ ...current, allowedOverrides: current.allowedOverrides.includes(group) ? current.allowedOverrides.filter((item) => item !== group) : [...current.allowedOverrides, group] }));
      return (
        <>
          <div className="signature-control-card">
            <div className="signature-panel-heading"><div><span className="signature-control-label">Use one team template</span><p className="signature-helper">Names, titles, and contact details still come from each person’s card.</p></div><button type="button" className="signature-switch" aria-pressed={teamDraft.enabled} onClick={() => setTeamDraft((current) => ({ ...current, enabled: !current.enabled }))}><span /></button></div>
          </div>
          <div className="signature-control-card">
            <div className="signature-panel-heading"><div><span className="signature-control-label">Template design</span><p className="signature-helper">Start from this card, then adjust the shared layout and brand.</p></div><button type="button" className="signature-inline-action" onClick={() => updateTeamSettings(settingsForSave)}>Use card design</button></div>
            <div className="signature-layout-grid signature-team-layouts">{LAYOUTS.map((layout) => <button key={layout.id} type="button" aria-pressed={teamDraft.settings.sigStyle === layout.id} onClick={() => updateTeamSettings({ sigStyle: layout.id })}><LayoutTemplate size={18} /><strong>{layout.label}</strong></button>)}</div>
            <div className="signature-team-selects"><select aria-label="Team font" value={teamDraft.settings.font} onChange={(event) => updateTeamSettings({ font: event.target.value as SignatureFont })}><option value="Arial">Arial</option><option value="Georgia">Georgia</option><option value="Trebuchet MS">Trebuchet</option></select><select aria-label="Team signature size" value={teamDraft.settings.signatureSize} onChange={(event) => updateTeamSettings({ signatureSize: event.target.value as SignatureSize })}><option value="small">Small</option><option value="medium">Medium</option><option value="large">Large</option></select></div>
            <div className="signature-color-row signature-team-colors">{THEMES.map((color) => <button key={color} type="button" aria-label={'Use team theme ' + color} aria-pressed={(normalizeAccent(teamDraft.settings.pickedAccent) || THEMES[0]).toLowerCase() === color.toLowerCase()} onClick={() => updateTeamSettings({ pickedAccent: color })} style={{ backgroundColor: color }} />)}</div>
            <Input label="Card button label" value={teamDraft.settings.saveLabel} maxLength={28} onChange={(event) => updateTeamSettings({ saveLabel: event.target.value })} />
            <span className="signature-control-label signature-team-fields-label">Default contact fields</span>
            <div className="signature-field-grid">{FIELD_OPTIONS.map(({ id, label, icon: Icon }) => <button key={id} type="button" aria-pressed={teamDraft.settings.visibleFields[id]} onClick={() => toggleTeamField(id)}><Icon size={19} /><span>{label}</span></button>)}</div>
          </div>
          <div className="signature-control-card"><span className="signature-control-label">Cardholder overrides</span><p className="signature-helper">Only checked groups can replace the team template with a card’s own saved choices.</p><div className="signature-override-list">{SIGNATURE_OVERRIDE_GROUPS.map((group) => <label key={group.id}><input type="checkbox" checked={teamDraft.allowedOverrides.includes(group.id)} onChange={() => toggleOverride(group.id)} /><span><strong>{group.label}</strong><small>{group.hint}</small></span></label>)}</div></div>
          <button type="button" className="signature-download-button signature-team-save" disabled={!workspaceId || teamSaveState === 'saving'} onClick={() => {
            setTeamSaveState('saving');
            void dataStore.saveTeamSignature(workspaceId, teamDraft).then((saved) => { const clean = sanitizeTeamSignatureTemplate(saved); setTeamTemplate(clean); setTeamDraft(clean); setTeamSaveState('saved'); }).catch(() => setTeamSaveState('error'));
          }}>{teamSaveState === 'saving' ? 'Saving team template…' : teamSaveState === 'saved' ? 'Team template saved' : teamSaveState === 'error' ? 'Try saving again' : 'Save team template'}</button>
        </>
      );
    }

    if (activeSection === 'settings') return (
      <>
        <div className="signature-control-card signature-quality-card">
          <div className="signature-quality-card__heading"><span className="signature-control-label">Preflight checklist</span><strong>{qualityChecks.filter((check) => check.passed).length}/{qualityChecks.length} ready</strong></div>
          <ul className="signature-quality-list">
            {qualityChecks.map((check) => <li key={check.key} data-passed={check.passed}><span>{check.passed ? <Check size={15} /> : <AlertTriangle size={15} />}</span><div><strong>{check.label}</strong><small>{check.passed ? 'Ready' : check.hint}</small></div></li>)}
          </ul>
        </div>
        <div className="signature-control-card">
          <span className="signature-control-label">Install your signature</span>
          <SignatureInstallGuides active={activeGuideTab} onActiveChange={setActiveGuideTab} onCopy={handleCopySignature} copied={copied} copyDisabled={!selectedEmp} />
        </div>
        <button type="button" className="signature-download-button" disabled={!selectedEmp} onClick={() => downloadText(generatedHtml, (selectedEmp?.slug || 'card') + '-signature.html', 'text/html')}><Download size={18} /> Download HTML</button>
      </>
    );

    return (
      <>
        <div className="signature-control-card">
          <span className="signature-control-label">Pick a layout</span>
          <div className="signature-layout-grid">
            {LAYOUTS.map((layout) => <button key={layout.id} type="button" disabled={!canOverride('layout')} aria-pressed={effectiveSettings.sigStyle === layout.id} onClick={() => setSigStyle(layout.id)}><LayoutTemplate size={20} /><strong>{layout.label}</strong><small>{layout.hint}</small></button>)}
          </div>
        </div>
        <div className="signature-control-card">
          <label className="signature-control-label" htmlFor="signature-font">Font</label>
          <select id="signature-font" disabled={!canOverride('layout')} value={effectiveSettings.font} onChange={(event) => setFont(event.target.value as SignatureFont)}><option value="Arial">Arial</option><option value="Georgia">Georgia</option><option value="Trebuchet MS">Trebuchet</option></select>
        </div>
        <div className="signature-control-card">
          <span className="signature-control-label">Choose theme</span>
          <div className="signature-color-row">{THEMES.map((color) => <button key={color} type="button" disabled={!canOverride('brand')} aria-label={'Use theme ' + color} aria-pressed={accent.toLowerCase() === color.toLowerCase()} onClick={() => setPickedAccent(color)} style={{ backgroundColor: color }} />)}</div>
        </div>
        <div className="signature-control-card">
          <span className="signature-control-label">Size</span>
          <div className="signature-size-picker">{(['small', 'medium', 'large'] as const).map((value) => <button key={value} type="button" disabled={!canOverride('layout')} aria-pressed={effectiveSettings.signatureSize === value} onClick={() => setSignatureSize(value)}>{value}</button>)}</div>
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
            {NAV_ITEMS.filter((item) => item.id !== 'team' || canManageTeam).map(({ id, label, icon: Icon }) => <button key={id} type="button" aria-current={activeSection === id ? 'page' : undefined} onClick={() => { setActiveSection(id); setEditorView('edit'); }}><Icon size={22} /><span>{label}</span></button>)}
          </nav>
          <section className="signature-studio__controls" aria-label={activeSection + ' settings'}>
            <div className="signature-studio__section-title"><span>{NAV_ITEMS.find((item) => item.id === activeSection)?.label}</span><p>Make it yours, then copy it straight into your email.</p></div>
            {activeTeamTemplate?.enabled && activeSection !== 'team' && <div className="signature-team-lock-note"><UsersRound size={15} /><span>Team template active. Locked choices are managed by a workspace admin.</span></div>}
            {renderSection()}
          </section>
          <section className="signature-studio__preview" aria-label="Live signature preview">
            <div className="signature-preview__topline"><div><span>Live preview</span><small>{selectedEmp?.full_name || 'Select a cardholder'}</small></div><span className="signature-preview__badge">Email safe</span></div>
            <ClientTestRenderPanel html={selectedEmp ? previewHtml : ''} />
          </section>
        </div>
        <footer className="signature-studio__footer">
          <div><strong>{persistenceState === 'loading' ? 'Loading design' : persistenceState === 'saving' ? 'Saving design' : persistenceState === 'offline' ? 'Saved on this device' : 'Saved to workspace'}</strong><span>{persistenceState === 'offline' ? 'We’ll sync it when the workspace is available.' : persistenceState === 'migrated' ? 'Your browser design is now available to the team.' : 'Copy once, then paste into your email settings.'}</span></div>
          {copyError && <p role="alert">{copyError}</p>}
          <Button variant="primary" type="button" disabled={!selectedEmp} onClick={handleCopySignature}>{copied ? <Check size={17} /> : <Copy size={17} />}{copied ? 'Signature copied' : 'Copy formatted signature'}</Button>
        </footer>
      </div>
    </div>
  );
};

export default SignatureBannerEditorModal;
