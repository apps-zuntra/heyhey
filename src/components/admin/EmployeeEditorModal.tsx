import React, { useState, useEffect } from 'react';
import {
  X,
  AlertCircle,
  CreditCard,
  Ticket,
  ShoppingBag,
  Palette,
  Sparkles,
} from 'lucide-react';
import {
  Employee,
  Department,
  CompanySettings,
  CardTheme,
  CardType,
  CardTemplateId,
} from '../../types';
import { PublicCard } from '../card/PublicCard';
import { ImageUpload } from '../common/ImageUpload';
import { THEMES } from '../../utils/themes';
import { TEMPLATES_CATALOG, BUSINESS_CARD_TEMPLATE_IDS } from '../../utils/card-templates';
import { TemplateGalleryModal } from '../card/gallery/TemplateGalleryModal';
import { dataStore } from '../../lib/store';
import Button from '../common/Button';
import { isWorkspaceContainerName } from '../../utils/presentation';
import Input from '../common/Input';

interface EmployeeEditorModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (employeeData: Partial<Employee>) => Promise<void>;
  employee: Employee | null;
  departments: Department[];
  company: CompanySettings;
}

export const EmployeeEditorModal: React.FC<EmployeeEditorModalProps> = ({
  isOpen,
  onClose,
  onSave,
  employee,
  departments,
  company,
}) => {
  const isEditing = Boolean(employee);

  // Card Archetype
  const [cardType, setCardType] = useState<CardType>('business');

  // Core profile fields
  const [fullName, setFullName] = useState('');
  const [companyName, setCompanyName] = useState(employee?.company_name || (company.company_name && !isWorkspaceContainerName(company.company_name) ? company.company_name : ''));
  const [employeeId, setEmployeeId] = useState('');
  const [slug, setSlug] = useState('');
  const [profilePhotoUrl, setProfilePhotoUrl] = useState('');
  const [jobTitle, setJobTitle] = useState('');
  const [departmentId, setDepartmentId] = useState('');
  const [bio, setBio] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [linkedinUrl, setLinkedinUrl] = useState('');
  const [websiteUrl, setWebsiteUrl] = useState('');
  const [whatsappNumber, setWhatsappNumber] = useState('');
  const [calendarUrl, setCalendarUrl] = useState('');
  const [themePreference, setThemePreference] = useState<CardTheme>('ivory');
  const [cardTemplate, setCardTemplate] = useState<CardTemplateId>('connect');
  const [isGalleryOpen, setIsGalleryOpen] = useState(false);
  const [location, setLocation] = useState('');
  const [isActive, setIsActive] = useState(true);

  // Event Pass details
  const [eventName, setEventName] = useState('');
  const [passRole, setPassRole] = useState('');
  const [ticketCode, setTicketCode] = useState('');
  const [eventDates, setEventDates] = useState('');
  const [venue, setVenue] = useState('');
  const [scheduleUrl, setScheduleUrl] = useState('');

  // Product Showcase details
  const [itemName, setItemName] = useState('');
  const [tagline, setTagline] = useState('');
  const [priceLabel, setPriceLabel] = useState('');
  const [highlightsText, setHighlightsText] = useState('');
  const [brochureUrl, setBrochureUrl] = useState('');
  const [ctaLabel, setCtaLabel] = useState('Inquire & Book Tour');

  // Creator details
  const [creatorBadge, setCreatorBadge] = useState('');
  const [featuredProjectTitle, setFeaturedProjectTitle] = useState('');
  const [featuredProjectUrl, setFeaturedProjectUrl] = useState('');
  const [portfolioUrl, setPortfolioUrl] = useState('');
  const [githubUrl, setGithubUrl] = useState('');
  const [youtubeUrl, setYoutubeUrl] = useState('');

  // Channel sharing permissions / privacy toggles
  const [shareEmail, setShareEmail] = useState(true);
  const [sharePhone, setSharePhone] = useState(true);
  const [shareLinkedin, setShareLinkedin] = useState(true);
  const [shareWhatsapp, setShareWhatsapp] = useState(true);
  const [shareCalendar, setShareCalendar] = useState(true);
  const [shareWebsite, setShareWebsite] = useState(true);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [slugManuallyEdited, setSlugManuallyEdited] = useState(false);

  // Pre-fill on open or reset
  useEffect(() => {
    if (employee) {
      setCardType(employee.card_type || 'business');
      setFullName(employee.full_name || '');
      setCompanyName(employee.company_name || (company.company_name && !isWorkspaceContainerName(company.company_name) ? company.company_name : ''));
      setEmployeeId(employee.employee_id || '');
      setSlug(employee.slug || '');
      setProfilePhotoUrl(employee.profile_photo_url || '');
      setJobTitle(employee.job_title || '');
      setDepartmentId(employee.department_id || (departments[0]?.id ?? ''));
      setBio(employee.bio || '');
      setEmail(employee.email || '');
      setPhone(employee.phone || '');
      setLinkedinUrl(employee.linkedin_url || '');
      setWebsiteUrl(employee.website_url || '');
      setWhatsappNumber(employee.whatsapp_number || '');
      setCalendarUrl(employee.calendar_url || '');
      setThemePreference((employee.theme_preference as CardTheme) || 'ivory');
      setCardTemplate((employee.card_template as CardTemplateId) || 'minimal');
      setLocation(employee.location || '');
      setIsActive(employee.is_active ?? true);
      setSlugManuallyEdited(true);

      // Event details
      if (employee.event_details) {
        setEventName(employee.event_details.event_name || '');
        setPassRole(employee.event_details.pass_role || '');
        setTicketCode(employee.event_details.ticket_code || '');
        setEventDates(employee.event_details.event_dates || '');
        setVenue(employee.event_details.venue || '');
        setScheduleUrl(employee.event_details.schedule_url || '');
      }

      // Product details
      if (employee.product_details) {
        setItemName(employee.product_details.item_name || '');
        setTagline(employee.product_details.tagline || '');
        setPriceLabel(employee.product_details.price_label || '');
        setHighlightsText((employee.product_details.highlights || []).join(', '));
        setBrochureUrl(employee.product_details.brochure_url || '');
        setCtaLabel(employee.product_details.cta_label || 'Inquire & Book Tour');
      }

      // Creator details
      if (employee.creator_details) {
        setCreatorBadge(employee.creator_details.creator_badge || '');
        setFeaturedProjectTitle(employee.creator_details.featured_project_title || '');
        setFeaturedProjectUrl(employee.creator_details.featured_project_url || '');
        setPortfolioUrl(employee.creator_details.portfolio_url || '');
        setGithubUrl(employee.creator_details.github_url || '');
        setYoutubeUrl(employee.creator_details.youtube_url || '');
      }

      const vis = employee.channel_visibility || {};
      setShareEmail(vis.email !== false);
      setSharePhone(vis.phone !== false);
      setShareLinkedin(vis.linkedin !== false);
      setShareWhatsapp(vis.whatsapp !== false);
      setShareCalendar(vis.calendar !== false);
      setShareWebsite(vis.website !== false);
    } else {
      setCardType('business');
      setFullName('');
      setCompanyName(company.company_name && !isWorkspaceContainerName(company.company_name) ? company.company_name : '');
      setEmployeeId(`ZD-${Math.floor(1000 + Math.random() * 9000)}`);
      setSlug('');
      setProfilePhotoUrl('');
      setJobTitle('');
      setDepartmentId(departments[0]?.id ?? '');
      setBio(company.default_bio || '');
      setEmail('');
      setPhone('');
      setLinkedinUrl('');
      setWebsiteUrl(company.website || '');
      setWhatsappNumber('');
      setCalendarUrl('');
      setThemePreference(company.default_theme || 'ivory');
      setCardTemplate('connect');
      setLocation('');
      setIsActive(true);
      setSlugManuallyEdited(false);

      // Event defaults
      setEventName(company.company_name || '');
      setPassRole('');
      setTicketCode(`PASS-${Math.floor(1000 + Math.random() * 9000)}`);
      setEventDates('');
      setVenue('');
      setScheduleUrl('');

      // Product defaults
      setItemName('');
      setTagline('');
      setPriceLabel('');
      setHighlightsText('');
      setBrochureUrl('');
      setCtaLabel('Inquire & Book Tour');

      // Creator defaults
      setCreatorBadge('');
      setFeaturedProjectTitle('');
      setFeaturedProjectUrl('');
      setPortfolioUrl('');
      setGithubUrl('');
      setYoutubeUrl('');

      setShareEmail(true);
      setSharePhone(true);
      setShareLinkedin(true);
      setShareWhatsapp(true);
      setShareCalendar(true);
      setShareWebsite(true);
    }
    setError(null);
  }, [employee, isOpen, departments, company]);

  // Auto-generate slug when name changes (unless manually edited)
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
      setError(
        cardType === 'product_showcase'
          ? 'Please provide product / item name'
          : 'Please provide full name'
      );
      return;
    }
    if (!jobTitle.trim() && cardType !== 'product_showcase') {
      setError('Please provide a job title or subtitle');
      return;
    }
    if (!email.trim()) {
      setError('Please provide a contact / inquiry email');
      return;
    }
    const cleanSlug = (slug.trim().toLowerCase() || fullName.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-'))
      .replace(/[^a-z0-9-]+/g, '')
      .replace(/^-+|-+$/g, '')
      .replace(/--+/g, '-');
    if (!cleanSlug) {
      setError('Please provide a unique card slug (letters and numbers)');
      return;
    }

    setSaving(true);
    try {
      const payload: Partial<Employee> = {
        card_type: cardType,
        full_name: fullName.trim(),
        company_name: companyName.trim() || undefined,
        employee_id: employeeId.trim() || `ZD-${Math.floor(1000 + Math.random() * 9000)}`,
        slug: cleanSlug,
        profile_photo_url: profilePhotoUrl.trim(),
        job_title: jobTitle.trim() || (cardType === 'product_showcase' ? tagline.trim() : 'Specialist'),
        department_id: departmentId || (departments[0]?.id ?? ''),
        bio: bio.trim(),
        email: email.trim(),
        phone: phone.trim(),
        linkedin_url: linkedinUrl.trim(),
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
        location: location.trim(),
        is_active: isActive,
      };

      if (companyName.trim() && (!company.company_name || isWorkspaceContainerName(company.company_name))) {
        try {
          await dataStore.updateCompanySettings({ company_name: companyName.trim() });
        } catch { /* ignore */ }
      }

      if (cardType === 'event_pass') {
        payload.event_details = {
          event_name: eventName.trim() || company.company_name,
          pass_role: passRole.trim(),
          ticket_code: ticketCode.trim() || employeeId,
          event_dates: eventDates.trim(),
          venue: venue.trim(),
          schedule_url: scheduleUrl.trim(),
        };
      } else if (cardType === 'product_showcase') {
        payload.product_details = {
          item_name: itemName.trim() || fullName.trim(),
          tagline: tagline.trim() || jobTitle.trim(),
          price_label: priceLabel.trim(),
          highlights: highlightsText.split(',').map(s => s.trim()).filter(Boolean),
          brochure_url: brochureUrl.trim(),
          cta_label: ctaLabel.trim() || 'Inquire & Book Tour',
        };
      } else if (cardType === 'creator') {
        payload.creator_details = {
          creator_badge: creatorBadge.trim() || jobTitle.trim(),
          featured_project_title: featuredProjectTitle.trim(),
          featured_project_url: featuredProjectUrl.trim(),
          portfolio_url: portfolioUrl.trim(),
          github_url: githubUrl.trim(),
          youtube_url: youtubeUrl.trim(),
        };
      }

      await onSave(payload);
      onClose();
    } catch (err: unknown) {
      setError((err as Error)?.message || 'Failed to save card');
    } finally {
      setSaving(false);
    }
  };

  if (!isOpen) return null;

  // Real-time preview employee object
  const previewData: Employee = {
    id: employee?.id || 'temp-id',
    employee_id: employeeId || '',
    card_type: cardType,
    full_name: fullName,
    company_name: companyName.trim() || undefined,
    slug: slug || 'preview-card',
    profile_photo_url: profilePhotoUrl || '',
    job_title: jobTitle,
    department_id: departmentId,
    department_name: departments.find(d => d.id === departmentId)?.name || 'General',
    bio: bio || company.default_bio || '',
    email: email || '',
    phone: phone || '',
    linkedin_url: linkedinUrl || '',
    website_url: websiteUrl || company.website || '',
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
    location: location || '',
    is_active: isActive,
    event_details: {
      event_name: eventName || company.company_name,
      pass_role: passRole || '',
      ticket_code: ticketCode || '',
      event_dates: eventDates || '',
      venue: venue || '',
      schedule_url: scheduleUrl,
    },
    product_details: {
      item_name: itemName || fullName || '',
      tagline: tagline || jobTitle || '',
      price_label: priceLabel || '',
      highlights: highlightsText ? highlightsText.split(',').map(s => s.trim()).filter(Boolean) : [],
      brochure_url: brochureUrl,
      cta_label: ctaLabel || 'Inquire & Book Tour',
    },
    creator_details: {
      creator_badge: creatorBadge || '',
      featured_project_title: featuredProjectTitle || '',
      featured_project_url: featuredProjectUrl || '#',
      portfolio_url: portfolioUrl,
      github_url: githubUrl,
      youtube_url: youtubeUrl,
    },
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  const cardTypeOptions = [
    {
      id: 'business' as CardType,
      label: 'Business Card',
      desc: 'Team & executive digital business card',
      icon: CreditCard,
    },
    {
      id: 'event_pass' as CardType,
      label: 'Event Pass',
      desc: 'Conference attendee & speaker digital badge',
      icon: Ticket,
    },
    {
      id: 'product_showcase' as CardType,
      label: 'Product / Asset',
      desc: 'Real estate, product or service showcase',
      icon: ShoppingBag,
    },
    {
      id: 'creator' as CardType,
      label: 'Creator / Bio',
      desc: 'Designer, influencer & portfolio links',
      icon: Palette,
    },
  ];

  return (
    <div className="fixed inset-0 z-50 bg-ink/40 backdrop-blur-xs flex items-center justify-center p-4 sm:p-6 overflow-y-auto">
      <div className="flex flex-col h-[90vh] max-h-[800px] w-full max-w-6xl overflow-hidden rounded-3xl bg-white border border-hairline shadow-xl animate-scale-up">
        {/* Modal Header */}
        <header className="shrink-0 flex items-center justify-between px-6 py-4 border-b border-hairline bg-surface">
          <div className="flex items-center gap-3">
            <h2 className="font-sans text-xl text-ink">
              {isEditing ? `Edit: ${employee?.full_name}` : 'Create New Card / Pass'}
            </h2>
            <span className="text-[11px] font-mono uppercase bg-ink text-surface px-2.5 py-0.5 rounded font-semibold">
              {cardType.replace('_', ' ')}
            </span>
          </div>
          <Button variant="ghost"
            onClick={onClose}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-slate hover:text-ink hover:bg-[#EFE9DE] transition-colors cursor-pointer"
          >
            <X size={18} />
          </Button>
        </header>

        {/* Modal Body: Split Form + Live Card Preview */}
        <div className="flex-1 min-h-0 overflow-y-auto grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-hairline">
          {/* Left Column: Form Fields (7 cols) */}
          <form id="employee-editor-form" onSubmit={handleSubmit} className="lg:col-span-7 p-6 sm:p-8 space-y-6">
            {error && (
              <div className="p-3.5 bg-[#FEF2F2] border border-[#FCA5A5] rounded-xl text-xs text-[#B91C1C] flex items-center gap-2">
                <AlertCircle size={16} />
                <span>{error}</span>
              </div>
            )}

            {/* Section 0: Card Archetype / Use Case Selector */}
            <div className="p-4 rounded-xl bg-surface border border-hairline">
              <label className="block text-xs font-mono uppercase tracking-wider text-steel mb-2.5">
                Card Archetype / Purpose
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {cardTypeOptions.map((opt) => {
                  const Icon = opt.icon;
                  const isSelected = cardType === opt.id;
                  return (
                    <Button variant="ghost"
                      key={opt.id}
                      type="button"
                      onClick={() => setCardType(opt.id)}
                      className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between ${
                        isSelected
                          ? 'bg-ink text-surface border-ink shadow-xs'
                          : 'bg-white text-ink border-hairline hover:border-brand-blue'
                      }`}
                    >
                      <Icon size={16} className={isSelected ? 'text-brand-blue' : 'text-steel'} />
                      <div className="mt-2">
                        <div className="text-xs font-semibold leading-tight">{opt.label}</div>
                        <div className={`text-[10px] mt-0.5 line-clamp-1 ${isSelected ? 'text-[#A09D96]' : 'text-steel'}`}>
                          {opt.desc}
                        </div>
                      </div>
                    </Button>
                  );
                })}
              </div>
            </div>

            {/* Archetype Specific Fields */}
            {cardType === 'event_pass' && (
              <div className="p-4 rounded-xl bg-amber-500/5 border border-amber-500/20 space-y-3">
                <div className="flex items-center gap-1.5 text-xs font-mono uppercase tracking-wider text-amber-700 font-semibold">
                  <Ticket size={14} />
                  <span>Event & Badge Details</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-medium text-charcoal mb-1">
                      Event Name
                    </label>
                    <input
                      type="text"
                      value={eventName}
                      onChange={(e) => setEventName(e.target.value)}
                      placeholder="e.g. Apex AI Summit 2026"
                      className="w-full h-9 px-3 text-xs bg-white border border-hairline rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-charcoal mb-1">
                      Pass Role / Tier
                    </label>
                    <Input as="select"
                      value={passRole}
                      onChange={(e) => setPassRole(e.target.value)}
                      className="w-full h-9 px-3 text-xs bg-white border border-hairline rounded-lg"
                    >
                      <option value="Keynote Speaker">Keynote Speaker</option>
                      <option value="VIP Delegate">VIP Delegate</option>
                      <option value="Panelist">Panelist</option>
                      <option value="Exhibitor">Exhibitor</option>
                      <option value="General Attendee">General Attendee</option>
                    </Input>
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-charcoal mb-1">
                      Ticket / Pass Code
                    </label>
                    <input
                      type="text"
                      value={ticketCode}
                      onChange={(e) => setTicketCode(e.target.value)}
                      placeholder="e.g. APEX-KEY-908"
                      className="w-full h-9 px-3 text-xs font-mono bg-white border border-hairline rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-charcoal mb-1">
                      Dates & Venue
                    </label>
                    <input
                      type="text"
                      value={eventDates}
                      onChange={(e) => setEventDates(e.target.value)}
                      placeholder="e.g. Oct 14-16, 2026 • Moscone Center"
                      className="w-full h-9 px-3 text-xs bg-white border border-hairline rounded-lg"
                    />
                  </div>
                </div>
              </div>
            )}

            {cardType === 'product_showcase' && (
              <div className="p-4 rounded-xl bg-emerald-500/5 border border-emerald-500/20 space-y-3">
                <div className="flex items-center gap-1.5 text-xs font-mono uppercase tracking-wider text-emerald-700 font-semibold">
                  <ShoppingBag size={14} />
                  <span>Product / Asset Details</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-medium text-charcoal mb-1">
                      Price / Investment Label
                    </label>
                    <input
                      type="text"
                      value={priceLabel}
                      onChange={(e) => setPriceLabel(e.target.value)}
                      placeholder="e.g. $4,850,000 or $99 / mo"
                      className="w-full h-9 px-3 text-xs font-mono bg-white border border-hairline rounded-lg text-emerald-700 font-semibold"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-charcoal mb-1">
                      Action Button Text
                    </label>
                    <input
                      type="text"
                      value={ctaLabel}
                      onChange={(e) => setCtaLabel(e.target.value)}
                      placeholder="e.g. Inquire & Book Private Tour"
                      className="w-full h-9 px-3 text-xs bg-white border border-hairline rounded-lg"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-medium text-charcoal mb-1">
                      Highlight Bullets (Comma Separated)
                    </label>
                    <input
                      type="text"
                      value={highlightsText}
                      onChange={(e) => setHighlightsText(e.target.value)}
                      placeholder="e.g. Panoramic Ocean Views, Private Pool, Dedicated Helipad"
                      className="w-full h-9 px-3 text-xs bg-white border border-hairline rounded-lg"
                    />
                  </div>
                </div>
              </div>
            )}

            {cardType === 'creator' && (
              <div className="p-4 rounded-xl bg-indigo-500/5 border border-indigo-500/20 space-y-3">
                <div className="flex items-center gap-1.5 text-xs font-mono uppercase tracking-wider text-indigo-700 font-semibold">
                  <Palette size={14} />
                  <span>Creator & Featured Project</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-medium text-charcoal mb-1">
                      Featured Work / Drop Title
                    </label>
                    <input
                      type="text"
                      value={featuredProjectTitle}
                      onChange={(e) => setFeaturedProjectTitle(e.target.value)}
                      placeholder="e.g. Aura Spatial UI 2.0"
                      className="w-full h-9 px-3 text-xs bg-white border border-hairline rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-charcoal mb-1">
                      Featured Work URL
                    </label>
                    <input
                      type="url"
                      value={featuredProjectUrl}
                      onChange={(e) => setFeaturedProjectUrl(e.target.value)}
                      placeholder="https://example.com/project"
                      className="w-full h-9 px-3 text-xs bg-white border border-hairline rounded-lg"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Core Identification */}
            <div>
              <h3 className="text-xs font-mono uppercase tracking-wider text-steel mb-3">
                1. Core Identity
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-charcoal mb-1.5">
                    {cardType === 'product_showcase' ? 'Item / Asset Name *' : 'Full Name *'}
                  </label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => handleNameChange(e.target.value)}
                    placeholder={cardType === 'product_showcase' ? 'Enter product name' : 'Enter full name'}
                    className="w-full h-10 px-3.5 text-xs sm:text-sm bg-surface border border-hairline rounded-lg focus:outline-hidden focus:border-brand-blue text-ink"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-charcoal mb-1.5">
                    Company / Organization
                  </label>
                  <input
                    type="text"
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    placeholder="e.g. Acme Studio"
                    className="w-full h-10 px-3.5 text-xs sm:text-sm bg-surface border border-hairline rounded-lg focus:outline-hidden focus:border-brand-blue text-ink"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-charcoal mb-1.5">
                    {cardType === 'product_showcase' ? 'Tagline / Category' : 'Job Title / Role *'}
                  </label>
                  <input
                    type="text"
                    required
                    value={jobTitle}
                    onChange={(e) => setJobTitle(e.target.value)}
                    placeholder={cardType === 'product_showcase' ? 'e.g. Oceanfront Penthouse' : 'e.g. Forward Deployed Engineer'}
                    className="w-full h-10 px-3.5 text-xs sm:text-sm bg-surface border border-hairline rounded-lg focus:outline-hidden focus:border-brand-blue text-ink"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-charcoal mb-1.5">
                    Card URL Slug *
                  </label>
                  <div className="flex items-center">
                    <span className="h-10 px-3 bg-[#EFE9DE] border border-r-0 border-hairline rounded-l-lg text-xs font-mono text-steel flex items-center">
                      /card/
                    </span>
                    <input
                      type="text"
                      required
                      value={slug}
                      onChange={(e) => handleSlugChange(e.target.value)}
                      placeholder="praneeth-sivala"
                      className="w-full h-10 px-3 text-xs sm:text-sm font-mono bg-surface border border-hairline rounded-r-lg focus:outline-hidden focus:border-brand-blue text-ink"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-charcoal mb-1.5">
                    Identifier / Code
                  </label>
                  <input
                    type="text"
                    value={employeeId}
                    onChange={(e) => setEmployeeId(e.target.value)}
                    placeholder="ZD-1001"
                    className="w-full h-10 px-3.5 text-xs sm:text-sm font-mono bg-surface border border-hairline rounded-lg focus:outline-hidden focus:border-brand-blue text-ink"
                  />
                </div>

                <div className="sm:col-span-2">
                  <ImageUpload
                    label={cardType === 'product_showcase' ? 'Product / Asset Photo URL' : 'Profile Photo URL'}
                    value={profilePhotoUrl}
                    onChange={(url) => setProfilePhotoUrl(url)}
                    placeholderText="https://..."
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-charcoal mb-1.5">
                    Summary / Bio
                  </label>
                  <textarea
                    rows={2}
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    placeholder="Brief description..."
                    className="w-full p-3 text-xs sm:text-sm bg-surface border border-hairline rounded-lg focus:outline-hidden focus:border-brand-blue text-ink"
                  />
                </div>
              </div>
            </div>

            {/* Contact Information & Privacy Controls */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-xs font-mono uppercase tracking-wider text-steel">
                  2. Contact Channels & Privacy
                </h3>
                <span className="text-[10px] text-brand-blue font-mono">
                  Toggle sharing visibility per channel
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Email */}
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-medium text-charcoal">
                      Contact Email *
                    </label>
                    <Button variant="ghost"
                      type="button"
                      onClick={() => setShareEmail(!shareEmail)}
                      className={`text-[10px] font-mono px-2 py-0.5 rounded cursor-pointer transition-colors ${
                        shareEmail ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-stone-100 text-stone-500 border border-stone-200'
                      }`}
                    >
                      {shareEmail ? '✓ Visible' : 'Hidden'}
                    </Button>
                  </div>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="contact@company.com"
                    className="w-full h-10 px-3.5 text-xs sm:text-sm bg-surface border border-hairline rounded-lg focus:outline-hidden focus:border-brand-blue text-ink"
                  />
                </div>

                {/* Phone */}
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-medium text-charcoal">
                      Phone Number
                    </label>
                    <Button variant="ghost"
                      type="button"
                      onClick={() => setSharePhone(!sharePhone)}
                      className={`text-[10px] font-mono px-2 py-0.5 rounded cursor-pointer transition-colors ${
                        sharePhone ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-stone-100 text-stone-500 border border-stone-200'
                      }`}
                    >
                      {sharePhone ? '✓ Visible' : 'Hidden'}
                    </Button>
                  </div>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+1 (415) 890-4210"
                    className="w-full h-10 px-3.5 text-xs sm:text-sm bg-surface border border-hairline rounded-lg focus:outline-hidden focus:border-brand-blue text-ink"
                  />
                </div>

                {/* LinkedIn */}
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-medium text-charcoal">
                      LinkedIn URL
                    </label>
                    <Button variant="ghost"
                      type="button"
                      onClick={() => setShareLinkedin(!shareLinkedin)}
                      className={`text-[10px] font-mono px-2 py-0.5 rounded cursor-pointer transition-colors ${
                        shareLinkedin ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-stone-100 text-stone-500 border border-stone-200'
                      }`}
                    >
                      {shareLinkedin ? '✓ Visible' : 'Hidden'}
                    </Button>
                  </div>
                  <input
                    type="url"
                    value={linkedinUrl}
                    onChange={(e) => setLinkedinUrl(e.target.value)}
                    placeholder="https://linkedin.com/in/..."
                    className="w-full h-10 px-3.5 text-xs sm:text-sm bg-surface border border-hairline rounded-lg focus:outline-hidden focus:border-brand-blue text-ink"
                  />
                </div>

                {/* WhatsApp */}
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-medium text-charcoal">
                      WhatsApp
                    </label>
                    <Button variant="ghost"
                      type="button"
                      onClick={() => setShareWhatsapp(!shareWhatsapp)}
                      className={`text-[10px] font-mono px-2 py-0.5 rounded cursor-pointer transition-colors ${
                        shareWhatsapp ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-stone-100 text-stone-500 border border-stone-200'
                      }`}
                    >
                      {shareWhatsapp ? '✓ Visible' : 'Hidden'}
                    </Button>
                  </div>
                  <input
                    type="text"
                    value={whatsappNumber}
                    onChange={(e) => setWhatsappNumber(e.target.value)}
                    placeholder="+14158904210"
                    className="w-full h-10 px-3.5 text-xs sm:text-sm bg-surface border border-hairline rounded-lg focus:outline-hidden focus:border-brand-blue text-ink"
                  />
                </div>

                {/* Website */}
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-medium text-charcoal">
                      Website URL
                    </label>
                    <Button variant="ghost"
                      type="button"
                      onClick={() => setShareWebsite(!shareWebsite)}
                      className={`text-[10px] font-mono px-2 py-0.5 rounded cursor-pointer transition-colors ${
                        shareWebsite ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-stone-100 text-stone-500 border border-stone-200'
                      }`}
                    >
                      {shareWebsite ? '✓ Visible' : 'Hidden'}
                    </Button>
                  </div>
                  <input
                    type="url"
                    value={websiteUrl}
                    onChange={(e) => setWebsiteUrl(e.target.value)}
                    placeholder="https://..."
                    className="w-full h-10 px-3.5 text-xs sm:text-sm bg-surface border border-hairline rounded-lg focus:outline-hidden focus:border-brand-blue text-ink"
                  />
                </div>

                {/* Calendar */}
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-medium text-charcoal">
                      Meeting Scheduler
                    </label>
                    <Button variant="ghost"
                      type="button"
                      onClick={() => setShareCalendar(!shareCalendar)}
                      className={`text-[10px] font-mono px-2 py-0.5 rounded cursor-pointer transition-colors ${
                        shareCalendar ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-stone-100 text-stone-500 border border-stone-200'
                      }`}
                    >
                      {shareCalendar ? '✓ Visible' : 'Hidden'}
                    </Button>
                  </div>
                  <input
                    type="url"
                    value={calendarUrl}
                    onChange={(e) => setCalendarUrl(e.target.value)}
                    placeholder="https://cal.com/..."
                    className="w-full h-10 px-3.5 text-xs sm:text-sm bg-surface border border-hairline rounded-lg focus:outline-hidden focus:border-brand-blue text-ink"
                  />
                </div>
              </div>
            </div>

            {/* Theme & Status */}
            <div>
              <h3 className="text-xs font-mono uppercase tracking-wider text-steel mb-3">
                3. Theme & Status
              </h3>

              {/* ── Card Template Picker ─────────────────────────── */}
              <div className="mb-4">
                <div className="flex items-center justify-between mb-2">
                  <label className="block text-xs font-medium text-charcoal">
                    Card Layout Template
                  </label>
                  <Button variant="ghost"
                    type="button"
                    onClick={() => setIsGalleryOpen(true)}
                    className="inline-flex items-center gap-1 text-xs font-mono font-medium text-brand-blue hover:underline cursor-pointer"
                  >
                    <span>Browse all {BUSINESS_CARD_TEMPLATE_IDS.length} styles</span>
                    <Sparkles size={13} className="text-brand-blue" />
                  </Button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {([
                    {
                      id: 'connect' as const,
                      label: 'Connect',
                      desc: 'Cover · Portrait · Logo',
                      icon: '◎',
                    },
                    {
                      id: 'scan_share' as const,
                      label: 'Scan & Share',
                      desc: 'Pull down for your QR',
                      icon: '▣',
                    },
                    {
                      id: 'poster' as const,
                      label: 'Poster',
                      desc: 'Giant name · Bold colour',
                      icon: '▬',
                    },
                    {
                      id: 'event_pass' as const,
                      label: 'Event Pass',
                      desc: 'Conference badge · Gate QR pass',
                      icon: '◫',
                    },
                  ] as const).map((tpl) => (
                    <Button variant="ghost"
                      key={tpl.id}
                      type="button"
                      onClick={() => setCardTemplate(tpl.id)}
                      className={`relative flex flex-col items-start gap-1 p-3 rounded-xl border-2 text-left transition-all cursor-pointer ${
                        cardTemplate === tpl.id
                          ? 'border-brand-blue bg-[#FDF5EF]'
                          : 'border-hairline bg-surface hover:border-[#D4B896]'
                      }`}
                    >
                      <div className={`w-8 h-8 rounded-lg flex items-center justify-center text-sm font-bold ${cardTemplate === tpl.id ? 'bg-brand-blue/10 text-brand-blue' : 'bg-hairline-soft text-steel'}`}>
                        {tpl.icon}
                      </div>
                      <span className={`text-xs font-semibold ${cardTemplate === tpl.id ? 'text-brand-blue' : 'text-ink'}`}>{tpl.label}</span>
                      <span className="text-[10px] text-steel leading-tight">{tpl.desc}</span>
                      {cardTemplate === tpl.id && (
                        <span className="absolute top-2 right-2 w-4 h-4 rounded-full bg-brand-blue flex items-center justify-center">
                          <svg className="w-2.5 h-2.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>
                        </span>
                      )}
                    </Button>
                  ))}
                </div>

                {/* Gallery trigger banner */}
                <Button variant="ghost"
                  type="button"
                  onClick={() => setIsGalleryOpen(true)}
                  className="w-full mt-2.5 py-2 px-3 rounded-xl border border-dashed border-brand-blue/40 bg-brand-blue/5 hover:bg-brand-blue/10 transition-colors flex items-center justify-between text-xs font-mono text-brand-blue cursor-pointer"
                >
                  <span className="flex items-center gap-1.5">
                    <Sparkles size={13} aria-hidden="true" />
                    <span>Active: <strong>{TEMPLATES_CATALOG.find(t => t.id === cardTemplate)?.name || cardTemplate}</strong></span>
                  </span>
                  <span className="font-semibold underline">Explore all {BUSINESS_CARD_TEMPLATE_IDS.length} styles →</span>
                </Button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
                <div>
                  <label className="block text-xs font-medium text-charcoal mb-1.5">
                    Card Visual Theme
                  </label>
                  <Input as="select"
                    value={themePreference}
                    onChange={(e) => setThemePreference(e.target.value as CardTheme)}
                    className="w-full h-10 px-3.5 text-xs sm:text-sm bg-surface border border-hairline rounded-lg focus:outline-hidden focus:border-brand-blue text-ink"
                  >
                    {Object.values(THEMES).map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name} ({t.isDark ? 'Dark' : 'Light'})
                      </option>
                    ))}
                  </Input>
                </div>

                <div>
                  <label className="block text-xs font-medium text-charcoal mb-1.5">
                    Card Active Status
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer h-10">
                    <input
                      type="checkbox"
                      checked={isActive}
                      onChange={(e) => setIsActive(e.target.checked)}
                      className="w-4 h-4 rounded text-brand-blue focus:ring-brand-blue"
                    />
                    <span className="text-xs text-charcoal">
                      Card is active and publicly accessible
                    </span>
                  </label>
                </div>
              </div>
            </div>

          </form>

          {/* Right Column: Real-time Live Preview (5 cols) */}
          <div className="lg:col-span-5 p-6 sm:p-8 bg-surface flex flex-col items-center justify-center min-h-[580px]">
            <div className="w-full flex items-center justify-between mb-3 px-1">
              <span className="text-[10px] font-mono uppercase tracking-widest text-steel">
                Live Real-Time Preview
              </span>
              <span className="text-[10px] font-mono text-brand-blue">
                {themePreference} theme
              </span>
            </div>

            <div className="w-full max-w-[360px] transform scale-[0.92] sm:scale-100 origin-top">
              <PublicCard
                slug={previewData.slug}
                isPreview={true}
                previewEmployee={previewData}
                previewCompany={company}
              />
            </div>
          </div>
        </div>
        <footer className="shrink-0 px-6 py-4 border-t border-hairline bg-surface flex items-center justify-end gap-3">
          <Button variant="ghost" type="button" onClick={onClose} className="px-4 py-2 text-xs font-medium text-slate hover:text-ink transition-colors cursor-pointer">Cancel</Button>
          <Button type="submit" form="employee-editor-form" disabled={saving} className="px-6 py-2.5 rounded-xl bg-ink text-surface hover:bg-charcoal text-xs font-semibold uppercase tracking-wider transition-colors shadow-xs cursor-pointer disabled:opacity-50">
            {saving ? 'Saving...' : isEditing ? 'Save Changes' : 'Publish Card'}
          </Button>
        </footer>
      </div>

      {/* 9-Template Gallery Modal with Live Viewport Simulator */}
      <TemplateGalleryModal
        isOpen={isGalleryOpen}
        onClose={() => setIsGalleryOpen(false)}
        selectedTemplate={cardTemplate}
        onSelectTemplate={(tplId, defTheme) => {
          setCardTemplate(tplId);
          if (defTheme) setThemePreference(defTheme);
        }}
        currentEmployee={previewData}
        company={company}
      />
    </div>
  );
};
