import { BUSINESS_CARD_TEMPLATE_IDS, OFFERED_CARD_TEMPLATE_IDS, NEW_CARD_TEMPLATES, SHOWPIECE_CARD_TEMPLATES, CONNECTION_CARD_TEMPLATES, RETIRED_CARD_TEMPLATE_IDS } from '../../../utils/card-templates';
import { useDialogFocus } from '../../../hooks/useDialogFocus';
import React, { useState, useEffect } from 'react';
import {
  X,
  AlertCircle,
  CreditCard,
  Mail,
  Phone,
  Share2,
  Globe,
  Calendar,
  MessageSquare,
  Eye,
  EyeOff,
  Plus
} from 'lucide-react';
import {
  Employee,
  Department,
  CompanySettings,
  CardTemplateId,
  CardArtworkSettings,
} from '../../../types';
import { PublicCard } from '../../card/PublicCard';
import { ImageUpload } from '../../common/ImageUpload';
import { AccentPicker } from '../../common/AccentPicker';
import { cleanCustomLinks, MAX_CUSTOM_LINKS, type CustomLink } from '../../../utils/custom-links';
import { normalizeAccent } from '../../../utils/accent';
import { THEMES, CardThemeId, resolveTheme } from '../../../utils/themes';
import { dataStore } from '../../../lib/store';
import Button from '../../common/Button';
import Input from '../../common/Input';
import { ConfirmDialog } from '../../common/ConfirmDialog';
import { TemplateGalleryModal } from '../../card/gallery/TemplateGalleryModal';

interface BusinessCardEditorModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (employeeData: Partial<Employee>) => Promise<void>;
  employee: Employee | null;
  departments: Department[];
  company: CompanySettings;
}

export const BusinessCardEditorModal: React.FC<BusinessCardEditorModalProps> = ({
  isOpen,
  onClose,
  onSave,
  employee,
  departments,
  company,
}) => {
  const [editorView, setEditorView] = useState<'edit' | 'preview'>('edit');
  const [showDiscardConfirm, setShowDiscardConfirm] = useState(false);
  const initialSnapshotRef = React.useRef<string>('');
  const isEditing = Boolean(employee);

  // Form states
  const [fullName, setFullName] = useState('');
  const [companyName, setCompanyName] = useState(employee?.company_name || (company.company_name && !/['’]s\s+workspace$/i.test(company.company_name) ? company.company_name : ''));
  const [companyLogoUrl, setCompanyLogoUrl] = useState(company.logo_url || '');
  const [employeeId, setEmployeeId] = useState('');
  const [slug, setSlug] = useState('');
  const [profilePhotoUrl, setProfilePhotoUrl] = useState('');
  const [coverPhotoUrl, setCoverPhotoUrl] = useState('');
  const [artworkSettings, setArtworkSettings] = useState<CardArtworkSettings>({ focal_x: 50, overlay_strength: 18 });
  const [jobTitle, setJobTitle] = useState('');
  const [departmentId, setDepartmentId] = useState('');
  const [bio, setBio] = useState('');
  const [location, setLocation] = useState('');
  const [isActive, setIsActive] = useState(true);

  // Contact Channels
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [linkedinUrl, setLinkedinUrl] = useState('');
  const [instagramUrl, setInstagramUrl] = useState('');
  const [websiteUrl, setWebsiteUrl] = useState('');
  const [whatsappNumber, setWhatsappNumber] = useState('');
  const [calendarUrl, setCalendarUrl] = useState('');

  // Privacy / Visibility Toggles
  const [shareEmail, setShareEmail] = useState(true);
  const [sharePhone, setSharePhone] = useState(true);
  const [shareLinkedin, setShareLinkedin] = useState(true);
  const [shareWhatsapp, setShareWhatsapp] = useState(true);
  const [shareCalendar, setShareCalendar] = useState(true);
  const [shareWebsite, setShareWebsite] = useState(true);

  // Styling & Themes
  const [themePreference, setThemePreference] = useState<CardThemeId>('ivory');
  const [accentColor, setAccentColor] = useState('');
  const [customLinks, setCustomLinks] = useState<CustomLink[]>([]);
  const [cardTemplate, setCardTemplate] = useState<CardTemplateId>('connect');

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [slugManuallyEdited, setSlugManuallyEdited] = useState(false);
  const [showTemplateGallery, setShowTemplateGallery] = useState(false);

  const buildSnapshot = (data: {
    fullName?: string;
    companyName?: string;
    companyLogoUrl?: string;
    jobTitle?: string;
    departmentId?: string;
    bio?: string;
    location?: string;
    isActive: boolean;
    email?: string;
    phone?: string;
    linkedinUrl?: string;
    instagramUrl?: string;
    websiteUrl?: string;
    whatsappNumber?: string;
    calendarUrl?: string;
    themePreference?: string;
    cardTemplate?: string;
    accentColor?: string;
    customLinks?: CustomLink[];
  }) => JSON.stringify({
    fullName: (data.fullName ?? '').trim(),
    companyName: (data.companyName ?? '').trim(),
    companyLogoUrl: (data.companyLogoUrl ?? '').trim(),
    jobTitle: (data.jobTitle ?? '').trim(),
    departmentId: (data.departmentId ?? '').trim(),
    bio: (data.bio ?? '').trim(),
    location: (data.location ?? '').trim(),
    isActive: Boolean(data.isActive),
    email: (data.email ?? '').trim(),
    phone: (data.phone ?? '').trim(),
    linkedinUrl: (data.linkedinUrl ?? '').trim(),
    instagramUrl: (data.instagramUrl ?? '').trim(),
    websiteUrl: (data.websiteUrl ?? '').trim(),
    whatsappNumber: (data.whatsappNumber ?? '').trim(),
    calendarUrl: (data.calendarUrl ?? '').trim(),
    themePreference: data.themePreference || 'ivory',
    cardTemplate: data.cardTemplate || 'minimal',
    accentColor: normalizeAccent(data.accentColor),
    customLinks: cleanCustomLinks(data.customLinks),
  });

  const isDirty = () => {
    if (!initialSnapshotRef.current) return false;
    const current = buildSnapshot({
      fullName,
      companyName,
      companyLogoUrl,
      jobTitle,
      departmentId,
      bio,
      location,
      isActive,
      email,
      phone,
      linkedinUrl,
      instagramUrl,
      websiteUrl,
      whatsappNumber,
      calendarUrl,
      themePreference,
      cardTemplate,
      accentColor,
      customLinks,
    });
    return current !== initialSnapshotRef.current;
  };

  const handleRequestClose = () => {
    if (isDirty() && !saving) {
      setShowDiscardConfirm(true);
    } else {
      onClose();
    }
  };

  const dialogRef = useDialogFocus(isOpen, handleRequestClose);
  useEffect(() => {
    dialogRef.current?.querySelector('.studio-body')?.scrollTo({ top: 0 });
  }, [editorView]);

  useEffect(() => {
    setShowDiscardConfirm(false);
    if (employee) {
      setFullName(employee.full_name || '');
      setCompanyName(employee.company_name || (company.company_name && !/['’]s\s+workspace$/i.test(company.company_name) ? company.company_name : ''));
      setCompanyLogoUrl(company.logo_url || '');
      setEmployeeId(employee.employee_id || '');
      setSlug(employee.slug || '');
      setProfilePhotoUrl(employee.profile_photo_url || '');
      setCoverPhotoUrl(employee.cover_photo_url || '');
      setCustomLinks(employee.custom_links || []);
      setArtworkSettings(employee.artwork_settings || { focal_x: 50, overlay_strength: 18 });
      setAccentColor(normalizeAccent(employee.accent_color));
      setJobTitle(employee.job_title || '');
      setDepartmentId(employee.department_id || '');
      setBio(employee.bio || '');
      setLocation(employee.location || '');
      setIsActive(employee.is_active ?? true);

      setEmail(employee.email || '');
      setPhone(employee.phone || '');
      setLinkedinUrl(employee.linkedin_url || '');
      setInstagramUrl(employee.instagram_url || '');
      setWebsiteUrl(employee.website_url || '');
      setWhatsappNumber(employee.whatsapp_number || '');
      setCalendarUrl(employee.calendar_url || '');

      setThemePreference((employee.theme_preference as CardThemeId) || 'ivory');
      setCardTemplate((employee.card_template as CardTemplateId) || 'minimal');

      const vis = employee.channel_visibility || {};
      setShareEmail(vis.email !== false);
      setSharePhone(vis.phone !== false);
      setShareLinkedin(vis.linkedin !== false);
      setShareWhatsapp(vis.whatsapp !== false);
      setShareCalendar(vis.calendar !== false);
      setShareWebsite(vis.website !== false);

      setSlugManuallyEdited(true);

      initialSnapshotRef.current = buildSnapshot({
        fullName: employee.full_name || '',
        companyName: employee.company_name || (company.company_name && !/['’]s\s+workspace$/i.test(company.company_name) ? company.company_name : ''),
        companyLogoUrl: company.logo_url || '',
        jobTitle: employee.job_title || '',
        departmentId: employee.department_id || '',
        bio: employee.bio || '',
        location: employee.location || '',
        isActive: employee.is_active ?? true,
        email: employee.email || '',
        phone: employee.phone || '',
        linkedinUrl: employee.linkedin_url || '',
        instagramUrl: employee.instagram_url || '',
        websiteUrl: employee.website_url || '',
        whatsappNumber: employee.whatsapp_number || '',
        calendarUrl: employee.calendar_url || '',
        themePreference: (employee.theme_preference as CardThemeId) || 'ivory',
        accentColor: employee.accent_color,
        customLinks: employee.custom_links,
        cardTemplate: (employee.card_template as CardTemplateId) || 'minimal',
      });
    } else {
      setFullName('');
      setCompanyName(company.company_name && !/['’]s\s+workspace$/i.test(company.company_name) ? company.company_name : '');
      setCompanyLogoUrl(company.logo_url || '');
      setEmployeeId(`BC-${crypto.randomUUID().slice(0, 8).toUpperCase()}`);
      setSlug('');
      setProfilePhotoUrl('');
      setCoverPhotoUrl('');
      setCustomLinks([]);
      setArtworkSettings({ focal_x: 50, overlay_strength: 18 });
      setAccentColor('');
      setJobTitle('');
      setDepartmentId('');
      setBio(company.default_bio || '');
      setLocation('');
      setIsActive(false);

      setEmail('');
      setPhone('');
      setLinkedinUrl('');
      setInstagramUrl('');
      setWebsiteUrl(company.website || '');
      setWhatsappNumber('');
      setCalendarUrl('');

      setThemePreference((company.default_theme as CardThemeId) || 'ivory');
      setCardTemplate('connect');

      setShareEmail(true);
      setSharePhone(true);
      setShareLinkedin(true);
      setShareWhatsapp(true);
      setShareCalendar(true);
      setShareWebsite(true);

      setSlugManuallyEdited(false);

      initialSnapshotRef.current = buildSnapshot({
        fullName: '',
        companyName: company.company_name && !/['’]s\s+workspace$/i.test(company.company_name) ? company.company_name : '',
        companyLogoUrl: company.logo_url || '',
        jobTitle: '',
        departmentId: '',
        bio: company.default_bio || '',
        location: '',
        isActive: false,
        email: '',
        phone: '',
        linkedinUrl: '',
        instagramUrl: '',
        websiteUrl: company.website || '',
        whatsappNumber: '',
        calendarUrl: '',
        themePreference: (company.default_theme as CardThemeId) || 'ivory',
        cardTemplate: 'minimal',
      });
    }
    setError(null);
  }, [employee, isOpen, departments, company]);

  const handleNameChange = (val: string) => {
    setFullName(val);
    if (!slugManuallyEdited && !isEditing) {
      const generated = val
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9\s-]/g, '')
        .replace(/\s+/g, '-');
      setSlug(generated);
    }
  };

  const handleSlugChange = (val: string) => {
    setSlugManuallyEdited(true);
    setSlug(
      val
        .toLowerCase()
        .replace(/[^a-z0-9-]/g, '')
        .replace(/\s+/g, '-')
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!fullName.trim()) {
      setError('Please provide full name for the card');
      return;
    }
    if (!jobTitle.trim()) {
      setError('Please provide a job title or role');
      return;
    }
    if (!email.trim()) {
      setError('Please provide a contact email');
      return;
    }
    const cleanSlug = (slug.trim().toLowerCase() || fullName.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-'))
      .replace(/[^a-z0-9-]+/g, '')
      .replace(/^-+|-+$/g, '')
      .replace(/--+/g, '-');
    if (!cleanSlug) {
      setError('Please provide a unique card URL slug (letters and numbers)');
      return;
    }

    setSaving(true);
    try {
      const payload: Partial<Employee> = {
        card_type: 'business',
        full_name: fullName.trim(),
        company_name: companyName.trim() || undefined,
        employee_id: employeeId.trim() || `BC-${crypto.randomUUID().slice(0, 8).toUpperCase()}`,
        slug: cleanSlug,
        profile_photo_url: profilePhotoUrl.trim(),
        cover_photo_url: coverPhotoUrl.trim(),
        artwork_settings: artworkSettings,
        accent_color: normalizeAccent(accentColor),
        custom_links: cleanCustomLinks(customLinks),
        job_title: jobTitle.trim(),
        department_id: departmentId,
        bio: bio.trim(),
        location: location.trim(),
        email: email.trim(),
        phone: phone.trim(),
        linkedin_url: linkedinUrl.trim(),
        instagram_url: instagramUrl.trim() || undefined,
        website_url: websiteUrl.trim(),
        whatsapp_number: whatsappNumber.trim(),
        calendar_url: calendarUrl.trim(),
        theme_preference: themePreference,
        card_template: cardTemplate,
        channel_visibility: {
          email: shareEmail,
          phone: sharePhone,
          linkedin: shareLinkedin,
          whatsapp: shareWhatsapp,
          calendar: shareCalendar,
          website: shareWebsite,
        },
        is_active: isActive,
      };

      const logoChanged = companyLogoUrl.trim() !== (company.logo_url || '').trim();
      const shouldUpdateCompanyName = companyName.trim() && (!company.company_name || /['’]s\s+workspace$/i.test(company.company_name));
      if (logoChanged || shouldUpdateCompanyName) {
        try {
          await dataStore.updateCompanySettings({
            ...(logoChanged ? { logo_url: companyLogoUrl.trim() } : {}),
            ...(shouldUpdateCompanyName ? { company_name: companyName.trim() } : {}),
          });
        } catch { /* ignore */ }
      }

      await onSave(payload);
      initialSnapshotRef.current = '';
      onClose();
    } catch (err: unknown) {
      setError((err as Error)?.message || 'Failed to save business card');
    } finally {
      setSaving(false);
    }
  };

  // Hooks must run on every render, so this sits above the early return below (the modal is mounted while closed).
  const previewCompany = React.useMemo<CompanySettings>(() => ({
    ...company,
    company_name: companyName.trim() || company.company_name,
    logo_url: companyLogoUrl.trim(),
  }), [company, companyName, companyLogoUrl]);

  if (!isOpen) return null;

  // Real-time preview data
  const previewData: Employee = {
    id: employee?.id || 'preview-id',
    employee_id: employeeId || 'BC-0001',
    card_type: 'business',
    full_name: fullName || 'Jane Doe',
    company_name: companyName.trim() || undefined,
    slug: slug || 'jane-doe',
    profile_photo_url: profilePhotoUrl || '',
    cover_photo_url: coverPhotoUrl || '',
    artwork_settings: artworkSettings,
    accent_color: normalizeAccent(accentColor) || undefined,
    custom_links: cleanCustomLinks(customLinks),
    job_title: jobTitle || 'Head of Product',
    department_id: departmentId,
    department_name: departments.find((d) => d.id === departmentId)?.name || 'General',
    bio: bio || company.default_bio || '',
    email,
    phone,
    linkedin_url: linkedinUrl,
    instagram_url: instagramUrl || undefined,
    website_url: websiteUrl,
    whatsapp_number: whatsappNumber,
    calendar_url: calendarUrl,
    theme_preference: themePreference,
    card_template: cardTemplate,
    channel_visibility: {
      email: shareEmail,
      phone: sharePhone,
      linkedin: shareLinkedin,
      whatsapp: shareWhatsapp,
      calendar: shareCalendar,
      website: shareWebsite,
    },
    location,
    is_active: isActive,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  const everyTemplate = [
    ...SHOWPIECE_CARD_TEMPLATES, ...CONNECTION_CARD_TEMPLATES, ...NEW_CARD_TEMPLATES,
    { id: 'minimal' as CardTemplateId, name: 'Essential', tagline: 'Clean identity, clear actions and thoughtful spacing' },
    { id: 'banner' as CardTemplateId, name: 'Cover Story', tagline: 'A wide brand image with an overlapping portrait' },
    { id: 'executive' as CardTemplateId, name: 'Editorial', tagline: '' },
    { id: 'consultant' as CardTemplateId, name: 'Consultant', tagline: '' },
    { id: 'agency' as CardTemplateId, name: 'Agency Bold', tagline: '' },
    { id: 'local_business' as CardTemplateId, name: 'Local Business', tagline: '' },
  ];
  // Only the offered layouts are listed; an older layout appears (marked retired) only while a card is still using it.
  const businessTemplates: { id: CardTemplateId; name: string; desc: string }[] = OFFERED_CARD_TEMPLATE_IDS
    .concat(RETIRED_CARD_TEMPLATE_IDS.includes(cardTemplate) ? [cardTemplate] : [])
    .map(id => everyTemplate.find(t => t.id === id))
    .filter((t): t is NonNullable<typeof t> => Boolean(t))
    .map(t => RETIRED_CARD_TEMPLATE_IDS.includes(t.id)
      ? { id: t.id, name: `${t.name} (retired)`, desc: 'No longer offered. Choose a current layout to change it.' }
      : { id: t.id, name: t.name, desc: t.tagline });

  return (
    <div ref={dialogRef} role="dialog" aria-modal="true" aria-label="Card editor" tabIndex={-1} data-view={editorView} className="creation-studio fixed inset-0 z-50 bg-ink/40 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 overflow-hidden">
      <div className="studio-panel bg-white border border-hairline rounded-2xl w-full max-w-6xl max-h-[92dvh] flex flex-col shadow-2xl overflow-hidden animate-scale-up">
        {/* Modal Header */}
        <div className="studio-header flex items-center justify-between gap-4 px-6 py-4 border-b border-hairline bg-white">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-ink text-white flex items-center justify-center">
              <CreditCard size={18} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-sans text-xl text-ink font-normal">
                  {isEditing ? `Edit Business Card: ${employee?.full_name}` : 'Create Digital Business Card'}
                </h2>
                <span className="text-[10px] font-mono uppercase bg-brand-blue/10 text-brand-blue border border-brand-blue/20 px-2 py-0.5 rounded font-semibold">
                  BUSINESS CARD
                </span>
              </div>
              <p className="text-xs text-slate mt-0.5">
                Create a distinctive card with a live preview of every change.
              </p>
            </div>
          </div>
          <Button
            variant="ghost"
            onClick={handleRequestClose}
            aria-label="Close editor"
            className="w-8 h-8 rounded-lg flex items-center justify-center text-slate hover:text-ink hover:bg-black/5 transition-colors cursor-pointer"
          >
            <X size={18} />
          </Button>
        </div>

        {/* Modal Body: Split Form + Live Card Preview */}
        <div className="studio-mobile-tabs" aria-label="Editor view"><button type="button" aria-pressed={editorView==='edit'} onClick={()=>setEditorView('edit')}>Edit</button><button type="button" aria-pressed={editorView==='preview'} onClick={()=>setEditorView('preview')}>Preview</button></div>
        <div className="studio-body flex-1 min-h-0 overflow-y-auto grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-hairline">
          {/* Left Column: Form Fields (7 cols) */}
          <form id="business-card-form" onSubmit={handleSubmit} className="studio-controls lg:col-span-7 p-6 sm:p-8 space-y-6">
            {error && (
              <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 flex items-center gap-2">
                <AlertCircle size={16} />
                <span>{error}</span>
              </div>
            )}

            {/* Section 1: Core Identity */}
            <div className="space-y-4">
              <div className="flex items-center justify-between pb-1 border-b border-hairline">
                <span className="text-xs font-mono uppercase tracking-wider text-slate font-medium">
                  1. Cardholder Identity
                </span>
                <span className="text-[11px] text-slate font-sans">* Required fields</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="Full Name *"
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => handleNameChange(e.target.value)}
                  placeholder="e.g. Alex Morgan"
                />
                <Input
                  label="Company / Organization"
                  type="text"
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  placeholder="e.g. Acme Studio"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="Job Title / Role *"
                  type="text"
                  required
                  value={jobTitle}
                  onChange={(e) => setJobTitle(e.target.value)}
                  placeholder="e.g. VP of Operations"
                />
                <Input
                  as="select"
                  label="Department / Team"
                  value={departmentId}
                  onChange={(e) => setDepartmentId(e.target.value)}
                >
                  <option value="">No department</option>
                  {departments.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}
                    </option>
                  ))}
                </Input>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="Location / Office"
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="e.g. San Francisco, CA"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="form-label">Card URL Slug *</label>
                  <div className="flex items-center">
                    <span className="inline-flex items-center px-3 py-2 text-xs font-mono bg-surface border border-r-0 border-hairline rounded-l-lg text-slate select-none">
                      /card/
                    </span>
                    <input
                      type="text"
                      required
                      value={slug}
                      onChange={(e) => handleSlugChange(e.target.value)}
                      placeholder="alex-morgan"
                      className="input rounded-l-none font-mono text-xs"
                    />
                  </div>
                </div>

                <Input
                  label="Card / Identifier Code"
                  type="text"
                  value={employeeId}
                  onChange={(e) => setEmployeeId(e.target.value)}
                  placeholder="BC-1092"
                />
              </div>

              {/* Photo Upload */}
              <ImageUpload
                label="Profile Photo / Portrait"
                description="Square (1:1). You can zoom and reposition after choosing a photo."
                value={profilePhotoUrl}
                onChange={(url: string) => setProfilePhotoUrl(url)}
                shape="circle"
              />

              <ImageUpload
                label="Cover photo / brand background"
                description="Optional. Wide (16:9). You can zoom and reposition after choosing an image."
                value={coverPhotoUrl}
                onChange={(url: string) => setCoverPhotoUrl(url)}
                shape="wide"
                placeholderText="Upload a cover image"
              />

              <div className="space-y-1.5">
                <ImageUpload
                  label="Company logo"
                  description="Optional. Brand or organization logo (PNG, SVG, or JPG). Shows on cards, brand plates, and exports."
                  value={companyLogoUrl}
                  onChange={(url: string) => setCompanyLogoUrl(url)}
                  isLogo={true}
                  placeholderText="Upload company logo"
                  shape="square"
                />
                {!companyLogoUrl && (
                  <button
                    type="button"
                    onClick={() => setCompanyLogoUrl('/logo.svg')}
                    className="text-xs text-brand-blue hover:underline inline-flex items-center gap-1 font-medium cursor-pointer"
                  >
                    Use official Zuntra logo
                  </button>
                )}
              </div>

              <Input
                as="textarea"
                label="Executive Bio / Summary"
                rows={3}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Brief introduction or executive profile..."
              />
            </div>

            {/* Section 2: Contact Channels & Privacy */}
            <div className="space-y-4 pt-2">
              <div className="flex items-center justify-between pb-1 border-b border-hairline">
                <span className="text-xs font-mono uppercase tracking-wider text-slate font-medium">
                  2. Contact Channels & Share Visibility
                </span>
                <span className="text-[11px] text-slate font-sans">Toggle eye to hide/show channel</span>
              </div>

              <div className="space-y-3">
                {/* Email */}
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-surface border border-hairline flex items-center justify-center shrink-0">
                    <Mail size={15} className="text-slate" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <input
                      type="email"
                      required
                      aria-label="Email address" value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="Email address (required) — alex.morgan@company.com"
                      className="input"
                    />
                  </div>
                  <Button
                    variant="ghost"
                    type="button"
                    aria-label="Email visibility" aria-pressed={shareEmail}
                    onClick={() => setShareEmail(!shareEmail)}
                    className={`p-2 rounded-lg border transition-colors ${
                      shareEmail ? 'border-hairline text-brand-blue bg-blue-50/40' : 'border-hairline text-slate/50 bg-surface'
                    }`}
                    title={shareEmail ? 'Visible on card' : 'Hidden from public card'}
                  >
                    {shareEmail ? <Eye size={16} /> : <EyeOff size={16} />}
                  </Button>
                </div>

                {/* Phone */}
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-surface border border-hairline flex items-center justify-center shrink-0">
                    <Phone size={15} className="text-slate" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <input
                      type="tel"
                      aria-label="Phone number" value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+1 (555) 019-2834"
                      className="input"
                    />
                  </div>
                  <Button
                    variant="ghost"
                    type="button"
                    aria-label="Phone visibility" aria-pressed={sharePhone}
                    onClick={() => setSharePhone(!sharePhone)}
                    className={`p-2 rounded-lg border transition-colors ${
                      sharePhone ? 'border-hairline text-brand-blue bg-blue-50/40' : 'border-hairline text-slate/50 bg-surface'
                    }`}
                    title={sharePhone ? 'Visible on card' : 'Hidden'}
                  >
                    {sharePhone ? <Eye size={16} /> : <EyeOff size={16} />}
                  </Button>
                </div>

                {/* Instagram */}
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-surface border border-hairline flex items-center justify-center shrink-0">
                    <Share2 size={15} className="text-slate" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <input
                      type="url"
                      aria-label="Instagram URL" value={instagramUrl}
                      onChange={(e) => setInstagramUrl(e.target.value)}
                      placeholder="https://instagram.com/alexmorgan"
                      className="input"
                    />
                  </div>
                </div>

                {/* LinkedIn */}
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-surface border border-hairline flex items-center justify-center shrink-0">
                    <Share2 size={15} className="text-slate" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <input
                      type="url"
                      aria-label="LinkedIn URL" value={linkedinUrl}
                      onChange={(e) => setLinkedinUrl(e.target.value)}
                      placeholder="https://linkedin.com/in/alexmorgan"
                      className="input"
                    />
                  </div>
                  <Button
                    variant="ghost"
                    type="button"
                    aria-label="Linkedin visibility" aria-pressed={shareLinkedin}
                    onClick={() => setShareLinkedin(!shareLinkedin)}
                    className={`p-2 rounded-lg border transition-colors ${
                      shareLinkedin ? 'border-hairline text-brand-blue bg-blue-50/40' : 'border-hairline text-slate/50 bg-surface'
                    }`}
                    title={shareLinkedin ? 'Visible' : 'Hidden'}
                  >
                    {shareLinkedin ? <Eye size={16} /> : <EyeOff size={16} />}
                  </Button>
                </div>

                {/* WhatsApp */}
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-surface border border-hairline flex items-center justify-center shrink-0">
                    <MessageSquare size={15} className="text-slate" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <input
                      type="tel"
                      aria-label="WhatsApp number" value={whatsappNumber}
                      onChange={(e) => setWhatsappNumber(e.target.value)}
                      placeholder="WhatsApp: +15550192834"
                      className="input"
                    />
                  </div>
                  <Button
                    variant="ghost"
                    type="button"
                    aria-label="Whatsapp visibility" aria-pressed={shareWhatsapp}
                    onClick={() => setShareWhatsapp(!shareWhatsapp)}
                    className={`p-2 rounded-lg border transition-colors ${
                      shareWhatsapp ? 'border-hairline text-brand-blue bg-blue-50/40' : 'border-hairline text-slate/50 bg-surface'
                    }`}
                    title={shareWhatsapp ? 'Visible' : 'Hidden'}
                  >
                    {shareWhatsapp ? <Eye size={16} /> : <EyeOff size={16} />}
                  </Button>
                </div>

                {/* Calendar / Booking */}
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-surface border border-hairline flex items-center justify-center shrink-0">
                    <Calendar size={15} className="text-slate" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <input
                      type="url"
                      aria-label="Booking URL" value={calendarUrl}
                      onChange={(e) => setCalendarUrl(e.target.value)}
                      placeholder="https://calendly.com/alex-morgan"
                      className="input"
                    />
                  </div>
                  <Button
                    variant="ghost"
                    type="button"
                    aria-label="Calendar visibility" aria-pressed={shareCalendar}
                    onClick={() => setShareCalendar(!shareCalendar)}
                    className={`p-2 rounded-lg border transition-colors ${
                      shareCalendar ? 'border-hairline text-brand-blue bg-blue-50/40' : 'border-hairline text-slate/50 bg-surface'
                    }`}
                    title={shareCalendar ? 'Visible' : 'Hidden'}
                  >
                    {shareCalendar ? <Eye size={16} /> : <EyeOff size={16} />}
                  </Button>
                </div>

                {/* Website */}
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-surface border border-hairline flex items-center justify-center shrink-0">
                    <Globe size={15} className="text-slate" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <input
                      type="url"
                      aria-label="Website URL" value={websiteUrl}
                      onChange={(e) => setWebsiteUrl(e.target.value)}
                      placeholder="https://company.com"
                      className="input"
                    />
                  </div>
                  <Button
                    variant="ghost"
                    type="button"
                    aria-label="Website visibility" aria-pressed={shareWebsite}
                    onClick={() => setShareWebsite(!shareWebsite)}
                    className={`p-2 rounded-lg border transition-colors ${
                      shareWebsite ? 'border-hairline text-brand-blue bg-blue-50/40' : 'border-hairline text-slate/50 bg-surface'
                    }`}
                    title={shareWebsite ? 'Visible' : 'Hidden'}
                  >
                    {shareWebsite ? <Eye size={16} /> : <EyeOff size={16} />}
                  </Button>
                </div>
                {/* Custom links, in your own words */}
                <div className="space-y-2 pt-1">
                  <div>
                    <label className="form-label mb-0.5">Your own links</label>
                    <p className="text-[11px] text-slate">Up to {MAX_CUSTOM_LINKS}. Use your own wording, like “Book an appointment” or “Order a sample”.</p>
                  </div>
                  {customLinks.map((link, index) => (
                    <div key={index} className="flex items-center gap-2">
                      <input aria-label={`Link ${index + 1} label`} value={link.label} maxLength={60} placeholder="Book an appointment" className="input flex-1 min-w-0"
                        onChange={(e) => setCustomLinks(customLinks.map((item, i) => i === index ? { ...item, label: e.target.value } : item))} />
                      <input aria-label={`Link ${index + 1} URL`} type="url" value={link.url} placeholder="https://…" className="input flex-1 min-w-0"
                        onChange={(e) => setCustomLinks(customLinks.map((item, i) => i === index ? { ...item, url: e.target.value } : item))} />
                      <Button variant="ghost" type="button" aria-label={`Remove link ${index + 1}`} onClick={() => setCustomLinks(customLinks.filter((_, i) => i !== index))}
                        className="p-2 rounded-lg border border-hairline text-slate hover:text-red-600"><X size={15} /></Button>
                    </div>
                  ))}
                  {customLinks.length < MAX_CUSTOM_LINKS && (
                    <Button variant="ghost" type="button" onClick={() => setCustomLinks([...customLinks, { label: '', url: '' }])}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-dashed border-hairline px-3 py-2 text-xs font-semibold text-brand-blue">
                      <Plus size={14} aria-hidden="true" />Add a link
                    </Button>
                  )}
                </div>
              </div>
            </div>

            {/* Section 3: Template & Theme Palette */}
            <div className="space-y-4 pt-2">
              <div className="pb-1 border-b border-hairline">
                <span className="text-xs font-mono uppercase tracking-wider text-slate font-medium">
                  3. Theme & Card Layout Style
                </span>
              </div>

              {/* Template Style */}
              <div>
                <label className="form-label mb-0.5">Card layout (Structure)</label>
                <p className="text-[11px] text-slate mb-2">Controls layout structure, photo framing, and action button arrangement.</p>
                <div className="rounded-2xl border border-hairline bg-surface p-4 flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-ink">
                      {businessTemplates.find(template => template.id === cardTemplate)?.name || 'Essential'}
                    </p>
                    <p className="mt-1 text-[11px] leading-relaxed text-slate">
                      {businessTemplates.find(template => template.id === cardTemplate)?.desc || 'Clean identity, clear actions and thoughtful spacing'}
                    </p>
                  </div>
                  <Button
                    variant="ghost"
                    type="button"
                    onClick={() => setShowTemplateGallery(true)}
                    className="shrink-0 rounded-full border border-ink bg-white px-4 py-2 text-xs font-semibold text-ink hover:bg-ink hover:text-white"
                  >
                    Browse layouts
                  </Button>
                </div>
              </div>

              <AccentPicker value={accentColor} brandColor={company.primary_color} onChange={setAccentColor} photoUrl={coverPhotoUrl || profilePhotoUrl} />
            </div>

            <section className="rounded-xl border border-hairline p-4 bg-surface">
              <h3 className="text-sm font-semibold">Publication</h3>
              <label className="flex items-start gap-3 mt-3 cursor-pointer">
                <input type="checkbox" checked={isActive} onChange={e => setIsActive(e.target.checked)} className="mt-1"/>
                <span><span className="block text-sm">Publish this card</span><span className="block text-xs text-slate mt-1">When enabled, anyone with the link can view your selected public details. Leave off to save an unpublished card.</span></span>
              </label>
            </section>
          </form>

          {/* Right Column: Live Real-Time Card Preview (5 cols) */}
          <div className="studio-preview lg:col-span-5 bg-surface p-6 sm:p-8 flex flex-col items-center justify-start overflow-y-auto">
            <div className="w-full max-w-[390px] sticky top-6">
              <div className="flex items-center justify-between mb-3">
                <span className="text-[11px] font-mono uppercase tracking-widest text-slate">
                  Live Mobile Preview
                </span>
                <span className="text-[10px] font-mono text-brand-blue bg-brand-blue/10 px-2 py-0.5 rounded">
                  {themePreference} theme
                </span>
              </div>

              {/* Scaled Mobile Phone Frame */}
              <div
                className={`w-full max-h-[720px] rounded-[32px] shadow-2xl border-[6px] border-[#E2E8F0] dark:border-[#27272A] overflow-y-auto transition-colors duration-300 flex flex-col ${
                  resolveTheme(themePreference).isDark ? 'dark' : ''
                }`}
                style={{
                  height: '720px',
                  backgroundColor: resolveTheme(themePreference).isDark
                    ? resolveTheme(themePreference).id === 'emerald'
                      ? '#081811'
                      : resolveTheme(themePreference).id === 'indigo'
                      ? '#090D16'
                      : resolveTheme(themePreference).id === 'sunset'
                      ? '#140A10'
                      : '#0E0D0C'
                    : resolveTheme(themePreference).id === 'frost'
                    ? '#F8FAFC'
                    : '#FAF9F6'
                }}
              >
                <PublicCard
                  key={`${themePreference}-${cardTemplate}`}
                  slug={previewData.slug}
                  isPreview={true}
                  previewEmployee={previewData}
                  previewCompany={previewCompany}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Fixed Modal Footer */}
        <footer className="shrink-0 px-6 py-3.5 border-t border-hairline bg-surface flex items-center justify-between gap-3">
          <p className="text-xs text-slate hidden sm:block">
            {isActive ? 'Saving makes these details available at your public link.' : 'Your card will be saved without public access.'}
          </p>
          <div className="flex items-center gap-3 ml-auto">
            <Button variant="ghost" type="button" onClick={handleRequestClose} disabled={saving}>
              Cancel
            </Button>
            <Button variant="primary" form="business-card-form" type="submit" disabled={saving}>
              {saving ? 'Saving...' : isEditing ? 'Save Changes' : isActive ? 'Create & publish' : 'Save unpublished card'}
            </Button>
          </div>
        </footer>
      </div>

      <ConfirmDialog
        isOpen={showDiscardConfirm}
        title="Discard unsaved changes?"
        message="You have unsaved changes in this card. If you leave now, your changes will be discarded."
        confirmLabel="Discard changes"
        cancelLabel="Keep editing"
        danger={true}
        onConfirm={() => {
          setShowDiscardConfirm(false);
          initialSnapshotRef.current = '';
          onClose();
        }}
        onCancel={() => setShowDiscardConfirm(false)}
      />

      <TemplateGalleryModal
        isOpen={showTemplateGallery}
        onClose={() => setShowTemplateGallery(false)}
        selectedTemplate={cardTemplate}
        allowedTemplateIds={BUSINESS_CARD_TEMPLATE_IDS}
        currentEmployee={previewData}
        company={company}
        onSelectTemplate={(templateId, defaultTheme) => {
          setCardTemplate(templateId);
          if (defaultTheme) setThemePreference(defaultTheme as CardThemeId);
        }}
      />
    </div>
  );
};

export default BusinessCardEditorModal;
