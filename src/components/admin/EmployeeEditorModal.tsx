import React, { useState, useEffect } from 'react';
import { X, Sparkles, AlertCircle } from 'lucide-react';
import { Employee, Department, CompanySettings, CardTheme } from '../../types';
import { PublicCard } from '../card/PublicCard';
import { ImageUpload } from '../common/ImageUpload';
import { THEMES } from '../../utils/themes';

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

  const [fullName, setFullName] = useState('');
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
  const [location, setLocation] = useState('');
  const [isActive, setIsActive] = useState(true);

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
      setFullName(employee.full_name || '');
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
      setLocation(employee.location || '');
      setIsActive(employee.is_active ?? true);
      setSlugManuallyEdited(true);

      const vis = employee.channel_visibility || {};
      setShareEmail(vis.email !== false);
      setSharePhone(vis.phone !== false);
      setShareLinkedin(vis.linkedin !== false);
      setShareWhatsapp(vis.whatsapp !== false);
      setShareCalendar(vis.calendar !== false);
      setShareWebsite(vis.website !== false);
    } else {
      setFullName('');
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
      setLocation('San Francisco, CA');
      setIsActive(true);
      setSlugManuallyEdited(false);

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
      setError('Please provide employee full name');
      return;
    }
    if (!jobTitle.trim()) {
      setError('Please provide a job title');
      return;
    }
    if (!email.trim()) {
      setError('Please provide a corporate email');
      return;
    }
    if (!slug.trim()) {
      setError('Please provide a unique card slug');
      return;
    }

    setSaving(true);
    try {
      await onSave({
        full_name: fullName.trim(),
        employee_id: employeeId.trim() || `ZD-${Math.floor(1000 + Math.random() * 9000)}`,
        slug: slug.trim().toLowerCase(),
        profile_photo_url: profilePhotoUrl.trim(),
        job_title: jobTitle.trim(),
        department_id: departmentId || (departments[0]?.id ?? ''),
        bio: bio.trim(),
        email: email.trim(),
        phone: phone.trim(),
        linkedin_url: linkedinUrl.trim(),
        website_url: websiteUrl.trim(),
        whatsapp_number: whatsappNumber.trim(),
        calendar_url: calendarUrl.trim(),
        theme_preference: themePreference,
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
      });
      onClose();
    } catch (err: unknown) {
      setError((err as Error)?.message || 'Failed to save employee card');
    } finally {
      setSaving(false);
    }
  };

  if (!isOpen) return null;

  // Real-time preview employee object
  const previewData: Employee = {
    id: employee?.id || 'temp-id',
    employee_id: employeeId || 'ZD-PREVIEW',
    full_name: fullName || 'Employee Full Name',
    slug: slug || 'employee-card',
    profile_photo_url: profilePhotoUrl || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?q=80&w=600&auto=format&fit=crop',
    job_title: jobTitle || 'Job Title / Designation',
    department_id: departmentId,
    department_name: departments.find(d => d.id === departmentId)?.name || 'Department',
    bio: bio || company.default_bio || 'A short bio describing role and responsibilities.',
    email: email || 'employee@zuntradigital.com',
    phone: phone || '+1 (415) 000-0000',
    linkedin_url: linkedinUrl || 'https://linkedin.com',
    website_url: websiteUrl || company.website || 'https://zuntradigital.com',
    whatsapp_number: whatsappNumber,
    calendar_url: calendarUrl,
    theme_preference: themePreference,
    channel_visibility: {
      email: shareEmail,
      phone: sharePhone,
      linkedin: shareLinkedin,
      whatsapp: shareWhatsapp,
      calendar: shareCalendar,
      website: shareWebsite,
    },
    location: location || 'Headquarters',
    is_active: isActive,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#141413]/40 backdrop-blur-xs flex items-center justify-center p-4 sm:p-6 overflow-y-auto">
      <div className="bg-[#FFFFFF] border border-[#E6DFD8] rounded-2xl w-full max-w-6xl max-h-[92vh] flex flex-col shadow-xl overflow-hidden">
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E6DFD8] bg-[#FAF9F5]">
          <div className="flex items-center gap-3">
            <h2 className="font-serif text-xl text-[#141413]">
              {isEditing ? `Edit Card: ${employee?.full_name}` : 'Create New Employee Card'}
            </h2>
            <span className="text-[11px] font-sans text-[#6C6A64] bg-[#F5F0E8] border border-[#E6DFD8] px-2.5 py-0.5 rounded-full">
              {isEditing ? 'Updating live card' : 'Auto-generating URL'}
            </span>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-[#6C6A64] hover:text-[#141413] hover:bg-[#EFE9DE] transition-colors cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        {/* Modal Body: Split Form + Live Card Preview */}
        <div className="flex-1 overflow-y-auto grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-[#E6DFD8]">
          {/* Left Column: Form Fields (7 cols) */}
          <form onSubmit={handleSubmit} className="lg:col-span-7 p-6 sm:p-8 space-y-6">
            {error && (
              <div className="p-3.5 bg-[#FEF2F2] border border-[#FCA5A5] rounded-xl text-xs text-[#B91C1C] flex items-center gap-2">
                <AlertCircle size={16} />
                <span>{error}</span>
              </div>
            )}

            {/* Core Identification */}
            <div>
              <h3 className="text-xs font-mono uppercase tracking-wider text-[#8E8B82] mb-3">
                1. Core Profile
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#3D3D3A] mb-1.5">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => handleNameChange(e.target.value)}
                    placeholder="e.g. Praneeth Sivala"
                    className="w-full h-10 px-3.5 text-xs sm:text-sm bg-[#FAF9F5] border border-[#E6DFD8] rounded-lg focus:outline-hidden focus:border-[#CC785C] text-[#141413]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#3D3D3A] mb-1.5">
                    Job Title *
                  </label>
                  <input
                    type="text"
                    required
                    value={jobTitle}
                    onChange={(e) => setJobTitle(e.target.value)}
                    placeholder="e.g. Forward Deployed Engineer"
                    className="w-full h-10 px-3.5 text-xs sm:text-sm bg-[#FAF9F5] border border-[#E6DFD8] rounded-lg focus:outline-hidden focus:border-[#CC785C] text-[#141413]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#3D3D3A] mb-1.5">
                    Department
                  </label>
                  <select
                    value={departmentId}
                    onChange={(e) => setDepartmentId(e.target.value)}
                    className="w-full h-10 px-3 text-xs sm:text-sm bg-[#FAF9F5] border border-[#E6DFD8] rounded-lg focus:outline-hidden focus:border-[#CC785C] text-[#141413]"
                  >
                    {departments.map((dept) => (
                      <option key={dept.id} value={dept.id}>
                        {dept.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#3D3D3A] mb-1.5">
                    Internal Employee ID
                  </label>
                  <input
                    type="text"
                    value={employeeId}
                    onChange={(e) => setEmployeeId(e.target.value)}
                    placeholder="e.g. ZD-1042"
                    className="w-full h-10 px-3.5 text-xs sm:text-sm bg-[#FAF9F5] border border-[#E6DFD8] rounded-lg focus:outline-hidden focus:border-[#CC785C] font-mono text-[#141413]"
                  />
                </div>
              </div>
            </div>

            {/* Profile Photo & Slug */}
            <div className="pt-2 border-t border-[#E6DFD8]">
              <h3 className="text-xs font-mono uppercase tracking-wider text-[#8E8B82] mb-3">
                2. Visuals & Card Slug
              </h3>
              <div className="space-y-4">
                <ImageUpload
                  value={profilePhotoUrl}
                  onChange={(val) => setProfilePhotoUrl(val)}
                  label="Candidate Profile Photo"
                  description="Upload a photo from your computer or phone. We will automatically crop and optimize it into a square headshot."
                  shape="circle"
                  placeholderText="Upload employee photo"
                />

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-medium text-[#3D3D3A]">
                      Card URL Slug *
                    </label>
                    <span className="text-[11px] text-[#8E8B82] font-mono">
                      /card/{slug || '...'}
                    </span>
                  </div>
                  <div className="flex rounded-lg overflow-hidden border border-[#E6DFD8] focus-within:border-[#CC785C] bg-[#FAF9F5]">
                    <span className="px-3 py-2 text-xs text-[#8E8B82] bg-[#F5F0E8] border-r border-[#E6DFD8] select-none">
                      zuntradigital.com/card/
                    </span>
                    <input
                      type="text"
                      required
                      value={slug}
                      onChange={(e) => handleSlugChange(e.target.value)}
                      placeholder="praneeth-sivala"
                      className="flex-1 px-3 py-2 text-xs sm:text-sm bg-[#FAF9F5] focus:outline-hidden font-mono text-[#141413]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#3D3D3A] mb-1.5">
                    Professional Bio
                  </label>
                  <textarea
                    rows={3}
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    placeholder="Short 2-3 sentence overview of responsibilities and focus..."
                    className="w-full p-3 text-xs sm:text-sm bg-[#FAF9F5] border border-[#E6DFD8] rounded-lg focus:outline-hidden focus:border-[#CC785C] text-[#141413]"
                  />
                </div>
              </div>
            </div>

            {/* Contact Details & Channel Visibility */}
            <div className="pt-2 border-t border-[#E6DFD8]">
              <div className="flex items-center justify-between mb-1">
                <h3 className="text-xs font-mono uppercase tracking-wider text-[#8E8B82]">
                  3. Contact Information & Privacy Controls
                </h3>
              </div>
              <p className="text-[11px] text-[#6C6A64] mb-3">
                Toggle &quot;Visible on card&quot; on each field to control what gets shared publicly. You can uncheck Phone and WhatsApp to only share LinkedIn and Email on your card.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-medium text-[#3D3D3A]">
                      Email Address *
                    </label>
                    <label className="flex items-center gap-1.5 cursor-pointer text-[11px]">
                      <input
                        type="checkbox"
                        checked={shareEmail}
                        onChange={(e) => setShareEmail(e.target.checked)}
                        className="rounded border-[#D5CEC5] text-[#CC785C] focus:ring-[#CC785C]"
                      />
                      <span className={shareEmail ? 'text-[#065F46] font-medium' : 'text-[#8E8B82]'}>
                        {shareEmail ? '✓ Visible' : 'Hidden'}
                      </span>
                    </label>
                  </div>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@zuntradigital.com"
                    className="w-full h-10 px-3.5 text-xs sm:text-sm bg-[#FAF9F5] border border-[#E6DFD8] rounded-lg focus:outline-hidden focus:border-[#CC785C] text-[#141413]"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-medium text-[#3D3D3A]">
                      Phone Number
                    </label>
                    <label className="flex items-center gap-1.5 cursor-pointer text-[11px]">
                      <input
                        type="checkbox"
                        checked={sharePhone}
                        onChange={(e) => setSharePhone(e.target.checked)}
                        className="rounded border-[#D5CEC5] text-[#CC785C] focus:ring-[#CC785C]"
                      />
                      <span className={sharePhone ? 'text-[#065F46] font-medium' : 'text-[#8E8B82]'}>
                        {sharePhone ? '✓ Visible' : 'Hidden'}
                      </span>
                    </label>
                  </div>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+1 (415) 890-4210"
                    className="w-full h-10 px-3.5 text-xs sm:text-sm bg-[#FAF9F5] border border-[#E6DFD8] rounded-lg focus:outline-hidden focus:border-[#CC785C] text-[#141413]"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-medium text-[#3D3D3A]">
                      LinkedIn Profile URL
                    </label>
                    <label className="flex items-center gap-1.5 cursor-pointer text-[11px]">
                      <input
                        type="checkbox"
                        checked={shareLinkedin}
                        onChange={(e) => setShareLinkedin(e.target.checked)}
                        className="rounded border-[#D5CEC5] text-[#CC785C] focus:ring-[#CC785C]"
                      />
                      <span className={shareLinkedin ? 'text-[#065F46] font-medium' : 'text-[#8E8B82]'}>
                        {shareLinkedin ? '✓ Visible' : 'Hidden'}
                      </span>
                    </label>
                  </div>
                  <input
                    type="url"
                    value={linkedinUrl}
                    onChange={(e) => setLinkedinUrl(e.target.value)}
                    placeholder="https://linkedin.com/in/username"
                    className="w-full h-10 px-3.5 text-xs sm:text-sm bg-[#FAF9F5] border border-[#E6DFD8] rounded-lg focus:outline-hidden focus:border-[#CC785C] text-[#141413]"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-medium text-[#3D3D3A]">
                      WhatsApp Number
                    </label>
                    <label className="flex items-center gap-1.5 cursor-pointer text-[11px]">
                      <input
                        type="checkbox"
                        checked={shareWhatsapp}
                        onChange={(e) => setShareWhatsapp(e.target.checked)}
                        className="rounded border-[#D5CEC5] text-[#CC785C] focus:ring-[#CC785C]"
                      />
                      <span className={shareWhatsapp ? 'text-[#065F46] font-medium' : 'text-[#8E8B82]'}>
                        {shareWhatsapp ? '✓ Visible' : 'Hidden'}
                      </span>
                    </label>
                  </div>
                  <input
                    type="tel"
                    value={whatsappNumber}
                    onChange={(e) => setWhatsappNumber(e.target.value)}
                    placeholder="+14158904210 (with country code)"
                    className="w-full h-10 px-3.5 text-xs sm:text-sm bg-[#FAF9F5] border border-[#E6DFD8] rounded-lg focus:outline-hidden focus:border-[#CC785C] text-[#141413]"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-medium text-[#3D3D3A]">
                      Personal / Project Website
                    </label>
                    <label className="flex items-center gap-1.5 cursor-pointer text-[11px]">
                      <input
                        type="checkbox"
                        checked={shareWebsite}
                        onChange={(e) => setShareWebsite(e.target.checked)}
                        className="rounded border-[#D5CEC5] text-[#CC785C] focus:ring-[#CC785C]"
                      />
                      <span className={shareWebsite ? 'text-[#065F46] font-medium' : 'text-[#8E8B82]'}>
                        {shareWebsite ? '✓ Visible' : 'Hidden'}
                      </span>
                    </label>
                  </div>
                  <input
                    type="url"
                    value={websiteUrl}
                    onChange={(e) => setWebsiteUrl(e.target.value)}
                    placeholder="https://zuntradigital.com"
                    className="w-full h-10 px-3.5 text-xs sm:text-sm bg-[#FAF9F5] border border-[#E6DFD8] rounded-lg focus:outline-hidden focus:border-[#CC785C] text-[#141413]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#3D3D3A] mb-1.5">
                    Location / Office
                  </label>
                  <input
                    type="text"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="e.g. San Francisco, CA"
                    className="w-full h-10 px-3.5 text-xs sm:text-sm bg-[#FAF9F5] border border-[#E6DFD8] rounded-lg focus:outline-hidden focus:border-[#CC785C] text-[#141413]"
                  />
                </div>
              </div>
            </div>

            {/* Networking & Card Theme */}
            <div className="pt-2 border-t border-[#E6DFD8]">
              <h3 className="text-xs font-mono uppercase tracking-wider text-[#8E8B82] mb-3">
                4. Networking & Theme Preferences
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-medium text-[#3D3D3A]">
                      Meeting Scheduler URL (Cal.com / Calendly)
                    </label>
                    <label className="flex items-center gap-1.5 cursor-pointer text-[11px]">
                      <input
                        type="checkbox"
                        checked={shareCalendar}
                        onChange={(e) => setShareCalendar(e.target.checked)}
                        className="rounded border-[#D5CEC5] text-[#CC785C] focus:ring-[#CC785C]"
                      />
                      <span className={shareCalendar ? 'text-[#065F46] font-medium' : 'text-[#8E8B82]'}>
                        {shareCalendar ? '✓ Visible' : 'Hidden'}
                      </span>
                    </label>
                  </div>
                  <input
                    type="url"
                    value={calendarUrl}
                    onChange={(e) => setCalendarUrl(e.target.value)}
                    placeholder="https://cal.com/praneeth-sivala"
                    className="w-full h-10 px-3.5 text-xs sm:text-sm bg-[#FAF9F5] border border-[#E6DFD8] rounded-lg focus:outline-hidden focus:border-[#CC785C] text-[#141413]"
                  />
                  <p className="text-[11px] text-[#8E8B82] mt-1">
                    Adds a &quot;Schedule Meeting ↗&quot; action row to the card.
                  </p>
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-[#3D3D3A] mb-1.5">
                    Default Card Background Theme
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {Object.values(THEMES).map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setThemePreference(t.id)}
                        className={`p-2.5 rounded-lg border text-left cursor-pointer transition-all flex items-center gap-2.5 ${
                          themePreference === t.id
                            ? 'border-[#141413] bg-[#FAF9F5] ring-2 ring-[#CC785C]/30 shadow-xs'
                            : 'border-[#E6DFD8] bg-white hover:bg-[#FAF9F5]'
                        }`}
                      >
                        <span
                          className="w-3.5 h-3.5 rounded-full border border-black/10 shrink-0"
                          style={{ backgroundColor: t.accent }}
                        />
                        <div className="min-w-0">
                          <p className="text-xs font-medium text-[#141413] truncate">{t.name}</p>
                          <p className="text-[10px] text-[#8E8B82] truncate">{t.subtitle}</p>
                        </div>
                      </button>
                    ))}
                  </div>
                  <p className="text-[11px] text-[#8E8B82] mt-1.5">
                    This theme is applied directly to this employee&apos;s live card. Themes are set and locked by administrators.
                  </p>
                </div>
              </div>
            </div>

            {/* Status & Publication */}
            <div className="pt-2 border-t border-[#E6DFD8] flex items-center justify-between">
              <div>
                <label className="text-xs font-medium text-[#141413] block">
                  Card Visibility Status
                </label>
                <p className="text-[11px] text-[#6C6A64]">
                  When active, the public URL /card/{slug || '...'} is accessible.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsActive(!isActive)}
                className={`w-12 h-6 flex items-center rounded-full p-1 cursor-pointer transition-colors ${
                  isActive ? 'bg-[#5DB872]' : 'bg-[#E6DFD8]'
                }`}
              >
                <div
                  className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform ${
                    isActive ? 'translate-x-6' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            {/* Action buttons inside form for mobile */}
            <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#E6DFD8]">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-medium text-[#6C6A64] hover:text-[#141413] bg-[#FAF9F5] border border-[#E6DFD8] rounded-lg transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2 text-xs font-medium uppercase tracking-wider text-[#FAF9F5] bg-[#141413] hover:bg-[#252320] rounded-lg transition-colors cursor-pointer disabled:opacity-50"
              >
                {saving ? 'Saving...' : isEditing ? 'Save Changes' : 'Create Card'}
              </button>
            </div>
          </form>

          {/* Right Column: Live Card Preview on Desktop (5 cols) */}
          <div className="lg:col-span-5 bg-[#FAF9F5] p-6 flex flex-col items-center justify-start border-l border-[#E6DFD8]">
            <div className="w-full flex items-center justify-between pb-3 mb-4 border-b border-[#E6DFD8]">
              <div className="flex items-center gap-1.5 text-xs font-medium text-[#6C6A64]">
                <Sparkles size={14} className="text-[#CC785C]" />
                <span>Live Card Preview</span>
              </div>
              <span className="text-[11px] font-mono text-[#8E8B82]">
                Updates in real-time
              </span>
            </div>

            {/* Embedded Live Preview */}
            <div className="w-full transform scale-95 origin-top">
              <PublicCard
                slug={slug || 'preview'}
                isPreview={true}
                previewEmployee={previewData}
                previewCompany={company}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
