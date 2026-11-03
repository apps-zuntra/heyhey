import { useDialogFocus } from '../../../hooks/useDialogFocus';
import React, { useState, useEffect } from 'react';
import {
  X,
  AlertCircle,
  Ticket,
  RefreshCw
} from 'lucide-react';
import {
  Employee,
  Department,
  CompanySettings,
  EventItem,
  EventRegistration,
} from '../../../types';
import { PublicCard } from '../../card/PublicCard';
import { ImageUpload } from '../../common/ImageUpload';
import { THEMES, CardThemeId, resolveTheme } from '../../../utils/themes';
import Button from '../../common/Button';
import Input from '../../common/Input';
import { ConfirmDialog } from '../../common/ConfirmDialog';

const EMPTY_EVENTS: EventItem[] = [];
const EMPTY_REGISTRATIONS: EventRegistration[] = [];

interface EventPassEditorModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (employeeData: Partial<Employee>) => Promise<void>;
  employee: Employee | null;
  events?: EventItem[];
  registrations?: EventRegistration[];
  departments: Department[];
  company: CompanySettings;
}

export const EventPassEditorModal: React.FC<EventPassEditorModalProps> = ({
  isOpen,
  onClose,
  onSave,
  employee,
  events = EMPTY_EVENTS,
  registrations = EMPTY_REGISTRATIONS,
  departments,
  company,
}) => {
  const [editorView, setEditorView] = useState<'edit' | 'preview'>('edit');
  const [showDiscardConfirm, setShowDiscardConfirm] = useState(false);
  const initialSnapshotRef = React.useRef<string>('');
  const isEditing = Boolean(employee);

  // Attendee Info
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [linkedinUrl, setLinkedinUrl] = useState('');
  const [slug, setSlug] = useState('');
  const [profilePhotoUrl, setProfilePhotoUrl] = useState('');
  const [departmentId, setDepartmentId] = useState('');

  // Event Pass Specific Details
  const [eventName, setEventName] = useState('');
  const [passRole, setPassRole] = useState('VIP Delegate');
  const [ticketCode, setTicketCode] = useState('');
  const [eventDates, setEventDates] = useState('');
  const [venue, setVenue] = useState('');
  const [scheduleUrl, setScheduleUrl] = useState('');
  const [themePreference, setThemePreference] = useState<CardThemeId>('obsidian');
  const [isActive, setIsActive] = useState(true);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [slugManuallyEdited, setSlugManuallyEdited] = useState(false);

  const buildSnapshot = (data: {
    fullName: string;
    email: string;
    phone: string;
    linkedinUrl: string;
    slug: string;
    profilePhotoUrl: string;
    departmentId: string;
    eventName: string;
    passRole: string;
    ticketCode: string;
    eventDates: string;
    venue: string;
    scheduleUrl: string;
    themePreference: string;
    isActive: boolean;
  }) => JSON.stringify(data);

  const isDirty = () => {
    if (!initialSnapshotRef.current) return false;
    return (
      initialSnapshotRef.current !==
      buildSnapshot({
        fullName,
        email,
        phone,
        linkedinUrl,
        slug,
        profilePhotoUrl,
        departmentId,
        eventName,
        passRole,
        ticketCode,
        eventDates,
        venue,
        scheduleUrl,
        themePreference,
        isActive,
      })
    );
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

  const generateTicketCode = () => {
    const code = `PASS-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
    setTicketCode(code);
  };

  useEffect(() => {
    setShowDiscardConfirm(false);
    if (employee) {
      setFullName(employee.full_name || '');
      setEmail(employee.email || '');
      setPhone(employee.phone || '');
      setLinkedinUrl(employee.linkedin_url || '');
      setSlug(employee.slug || '');
      setProfilePhotoUrl(employee.profile_photo_url || '');
      setDepartmentId(employee.department_id || '');
      setThemePreference((employee.theme_preference as CardThemeId) || 'obsidian');
      setIsActive(employee.is_active ?? true);

      let eName = '';
      let pRole = 'VIP Delegate';
      let tCode = '';
      let eDates = '';
      let vLoc = '';
      let sUrl = '';

      if (employee.event_details) {
        eName = employee.event_details.event_name || '';
        pRole = employee.event_details.pass_role || employee.job_title || 'VIP Delegate';
        tCode = employee.event_details.ticket_code || employee.employee_id || '';
        eDates = employee.event_details.event_dates || '';
        vLoc = employee.event_details.venue || '';
        sUrl = employee.event_details.schedule_url || '';
      } else {
        eName = company.company_name || 'Global Summit';
        pRole = employee.job_title || 'VIP Delegate';
        tCode = employee.employee_id || `PASS-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
      }

      setEventName(eName);
      setPassRole(pRole);
      setTicketCode(tCode);
      setEventDates(eDates);
      setVenue(vLoc);
      setScheduleUrl(sUrl);
      setSlugManuallyEdited(true);

      initialSnapshotRef.current = buildSnapshot({
        fullName: employee.full_name || '',
        email: employee.email || '',
        phone: employee.phone || '',
        linkedinUrl: employee.linkedin_url || '',
        slug: employee.slug || '',
        profilePhotoUrl: employee.profile_photo_url || '',
        departmentId: employee.department_id || '',
        eventName: eName,
        passRole: pRole,
        ticketCode: tCode,
        eventDates: eDates,
        venue: vLoc,
        scheduleUrl: sUrl,
        themePreference: (employee.theme_preference as CardThemeId) || 'obsidian',
        isActive: employee.is_active ?? true,
      });
    } else {
      const defaultEvent = events[0];
      const initialName = defaultEvent ? defaultEvent.name : `${company.company_name} Conference 2026`;
      const initialDates = defaultEvent?.date || '';
      const initialVenue = defaultEvent?.venue || '';
      const initialCode = `PASS-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;

      setFullName('');
      setEmail('');
      setPhone('');
      setLinkedinUrl('');
      setSlug('');
      setProfilePhotoUrl('');
      setDepartmentId('');
      setEventName(initialName);
      setPassRole('VIP Delegate');
      setTicketCode(initialCode);
      setEventDates(initialDates);
      setVenue(initialVenue);
      setScheduleUrl('');
      setThemePreference('obsidian');
      setIsActive(false);
      setSlugManuallyEdited(false);

      initialSnapshotRef.current = buildSnapshot({
        fullName: '',
        email: '',
        phone: '',
        linkedinUrl: '',
        slug: '',
        profilePhotoUrl: '',
        departmentId: '',
        eventName: initialName,
        passRole: 'VIP Delegate',
        ticketCode: initialCode,
        eventDates: initialDates,
        venue: initialVenue,
        scheduleUrl: '',
        themePreference: 'obsidian',
        isActive: false,
      });
    }
    setError(null);
  }, [employee, isOpen, events, departments, company]);

  const handleNameChange = (val: string) => {
    setFullName(val);
    if (!slugManuallyEdited && !isEditing) {
      const generated = `pass-${val
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9\s-]/g, '')
        .replace(/\s+/g, '-')}`;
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

  // Attendees of the chosen event, so a pass can be started from the list instead of retyped.
  const attendeeChoices = registrations.filter(r => r.event_id === events.find(e => e.name === eventName)?.id);
  const handleFillFromAttendee = (registrationId: string) => {
    const reg = attendeeChoices.find(r => r.id === registrationId);
    if (!reg) return;
    handleNameChange(reg.name);
    setEmail(reg.email);
    if (reg.ticket_type) setPassRole(reg.ticket_type.replace(/\b\w/g, c => c.toUpperCase()));
    // The admission code is deliberately not copied: this card is public, the admission QR must stay private.
  };

  const handleSelectEvent = (eventTitle: string) => {
    setEventName(eventTitle);
    const matched = events.find((e) => e.name === eventTitle);
    if (matched) {
      if (matched.date) setEventDates(matched.date);
      if (matched.venue) setVenue(matched.venue);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!fullName.trim()) {
      setError('Please provide the attendee / pass holder full name');
      return;
    }
    if (!eventName.trim()) {
      setError('Please specify the event name');
      return;
    }
    const cleanSlug = (slug.trim().toLowerCase() || `${eventName.trim().toLowerCase()}-${fullName.trim().toLowerCase()}`.replace(/[^a-z0-9]+/g, '-'))
      .replace(/[^a-z0-9-]+/g, '')
      .replace(/^-+|-+$/g, '')
      .replace(/--+/g, '-');
    if (!cleanSlug) {
      setError('Please specify a unique URL slug for this event pass (letters and numbers)');
      return;
    }

    setSaving(true);
    try {
      const payload: Partial<Employee> = {
        card_type: 'event_pass',
        card_template: 'event_pass',
        full_name: fullName.trim(),
        employee_id: ticketCode.trim() || `PASS-${crypto.randomUUID().slice(0, 8).toUpperCase()}`,
        job_title: passRole.trim() || 'Attendee',
        slug: cleanSlug,
        profile_photo_url: profilePhotoUrl.trim(),
        department_id: departmentId,
        email: email.trim(),
        phone: phone.trim(),
        linkedin_url: linkedinUrl.trim(),
        website_url: scheduleUrl.trim() || company.website || '',
        theme_preference: themePreference,
        location: venue.trim(),
        is_active: isActive,
        event_details: {
          event_name: eventName.trim(),
          pass_role: passRole.trim(),
          ticket_code: ticketCode.trim(),
          event_dates: eventDates.trim(),
          venue: venue.trim(),
          schedule_url: scheduleUrl.trim(),
        },
      };

      await onSave(payload);
      initialSnapshotRef.current = '';
      onClose();
    } catch (err: unknown) {
      setError((err as Error)?.message || 'Failed to save event pass');
    } finally {
      setSaving(false);
    }
  };

  if (!isOpen) return null;

  // Real-time preview data
  const previewData: Employee = {
    ...employee,
    id: employee?.id || 'preview-pass-id',
    employee_id: ticketCode || 'PASS-9821',
    card_type: 'event_pass',
    card_template: 'event_pass',
    full_name: fullName || 'David Kim',
    slug: slug || 'pass-david-kim',
    profile_photo_url: profilePhotoUrl || '',
    job_title: passRole || 'Keynote Speaker',
    department_id: departmentId,
    department_name: 'Events & Conferences',
    bio: employee?.bio || '',
    email,
    phone,
    whatsapp_number: '',
    linkedin_url: linkedinUrl,
    website_url: scheduleUrl || company.website || '',
    theme_preference: themePreference,
    location: venue,
    is_active: isActive,
    event_details: {
      event_name: eventName || 'Global Summit 2026',
      pass_role: passRole || 'VIP Delegate',
      ticket_code: ticketCode || 'PASS-9821',
      event_dates: eventDates,
      venue,
      schedule_url: scheduleUrl,
    },
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  const rolePresets = [
    'VIP Delegate',
    'Keynote Speaker',
    'Exhibitor / Sponsor',
    'All-Access Attendee',
    'Media / Press',
    'Staff / Crew',
  ];

  return (
    <div ref={dialogRef} role="dialog" aria-modal="true" aria-label="Event profile editor" tabIndex={-1} data-view={editorView} className="creation-studio event-pass-studio fixed inset-0 z-50 bg-ink/40 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
      <div className="studio-panel flex flex-col h-[90vh] max-h-[800px] w-full max-w-6xl overflow-hidden rounded-3xl bg-white border border-hairline shadow-2xl animate-scale-up">
        {/* Modal Header */}
        <header className="studio-header shrink-0 flex flex-col gap-3 px-6 py-4 border-b border-hairline bg-white">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-brand-blue text-white flex items-center justify-center">
                <Ticket size={18} />
              </div>
              <div>
              <div className="flex items-center gap-2">
                <h2 className="font-sans text-xl text-ink font-normal">
                  {isEditing ? `Edit Event Pass: ${employee?.full_name}` : 'Create Event Pass & Badge'}
                </h2>
                <span className="text-[10px] font-mono uppercase bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded font-semibold">
                  EVENT PASS
                </span>
              </div>
              <p className="text-xs text-slate mt-0.5">
                Create a shareable event profile with your role, venue and schedule. Admission tickets are issued through event registration.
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
          <div className="studio-mobile-tabs" aria-label="Editor view"><button type="button" aria-pressed={editorView==='edit'} onClick={()=>setEditorView('edit')}>Edit</button><button type="button" aria-pressed={editorView==='preview'} onClick={()=>setEditorView('preview')}>Preview</button></div>
        </header>

        {/* Modal Body: Split Form + Live Card Preview */}
        <div className="studio-body flex-1 min-h-0 overflow-y-auto grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-hairline">
          {/* Left Column: Form Fields (7 cols) */}
          <form id="event-pass-editor-form" onSubmit={handleSubmit} className="studio-controls lg:col-span-7 p-6 sm:p-8 space-y-6">
            {error && (
              <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 flex items-center gap-2">
                <AlertCircle size={16} />
                <span>{error}</span>
              </div>
            )}

            {/* Section 1: Attendee Info */}
            <div className="space-y-4">
              <div className="flex items-center justify-between pb-1 border-b border-hairline">
                <span className="text-xs font-mono uppercase tracking-wider text-slate font-medium">
                  1. Pass Holder / Attendee Info
                </span>
                <span className="text-[11px] text-slate font-sans">* Required fields</span>
              </div>

              {attendeeChoices.length > 0 && !isEditing && (
                <div>
                  <label className="form-label" htmlFor="pass-attendee">Start from a registered attendee</label>
                  <select id="pass-attendee" className="input" defaultValue="" onChange={e => handleFillFromAttendee(e.target.value)}>
                    <option value="">Choose an attendee to fill the details…</option>
                    {attendeeChoices.map(r => <option key={r.id} value={r.id}>{r.name} · {r.email}</option>)}
                  </select>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="Attendee Full Name *"
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => handleNameChange(e.target.value)}
                  placeholder="e.g. David Kim"
                />

                <Input
                  label="Contact Email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="david.kim@attendee.org"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="form-label">Digital Pass URL Slug *</label>
                  <div className="flex items-center">
                    <span className="inline-flex items-center px-3 py-2 text-xs font-mono bg-surface border border-r-0 border-hairline rounded-l-lg text-slate select-none">
                      /card/
                    </span>
                    <input
                      type="text"
                      required
                      value={slug}
                      onChange={(e) => handleSlugChange(e.target.value)}
                      placeholder="pass-david-kim"
                      className="input rounded-l-none font-mono text-xs"
                    />
                  </div>
                </div>

                <div>
                  <label className="form-label">Internal profile reference</label>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={ticketCode}
                      onChange={(e) => setTicketCode(e.target.value)}
                      placeholder="PASS-8921"
                      className="input font-mono text-xs"
                    />
                    <Button
                      variant="ghost"
                      type="button"
                      onClick={generateTicketCode}
                      className="px-3 py-2 border border-hairline rounded-lg text-xs font-mono hover:bg-surface text-slate flex items-center gap-1 shrink-0"
                      title="Generate new profile reference"
                    >
                      <RefreshCw size={12} />
                      <span>Gen</span>
                    </Button>
                  </div>
                </div>
              </div>

              {/* Photo Upload */}
              <ImageUpload
                label="Pass Badge Portrait / Headshot"
                description="Add a portrait so other attendees can recognize you."
                value={profilePhotoUrl}
                onChange={(url: string) => setProfilePhotoUrl(url)}
                shape="circle"
              />
            </div>

            {/* Section 2: Event Details */}
            <div className="space-y-4 pt-2">
              <div className="flex items-center justify-between pb-1 border-b border-hairline">
                <span className="text-xs font-mono uppercase tracking-wider text-slate font-medium">
                  2. Conference & Event Parameters
                </span>
              </div>

              {/* Event Name */}
              <div>
                <label className="form-label">Event Name *</label>
                {events.length > 0 ? (
                  <div className="space-y-2">
                    <Input
                      as="select"
                      value={eventName}
                      onChange={(e) => handleSelectEvent(e.target.value)}
                    >
                      <option value="">-- Choose Existing Event or Type Below --</option>
                      {events.map((ev) => (
                        <option key={ev.id} value={ev.name}>
                          {ev.name} ({ev.venue})
                        </option>
                      ))}
                    </Input>
                    <input
                      type="text"
                      value={eventName}
                      onChange={(e) => setEventName(e.target.value)}
                      placeholder="Or enter custom event title..."
                      className="input text-xs"
                    />
                  </div>
                ) : (
                  <input
                    type="text"
                    required
                    value={eventName}
                    onChange={(e) => setEventName(e.target.value)}
                    placeholder="e.g. NextGen AI Summit 2026"
                    className="input"
                  />
                )}
              </div>

              {/* Role Presets */}
              <div>
                <label className="form-label mb-1.5">Pass Role / Access Tier</label>
                <div className="flex flex-wrap gap-1.5 mb-2">
                  {rolePresets.map((r) => (
                    <Button
                      variant="ghost"
                      key={r}
                      type="button"
                      onClick={() => setPassRole(r)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-mono border transition-all ${
                        passRole === r
                          ? 'bg-ink text-white border-ink'
                          : 'bg-surface text-slate border-hairline hover:border-slate'
                      }`}
                    >
                      {r}
                    </Button>
                  ))}
                </div>
                <input
                  type="text"
                  value={passRole}
                  onChange={(e) => setPassRole(e.target.value)}
                  placeholder="Custom pass role..."
                  className="input text-xs"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="Event Dates"
                  type="text"
                  value={eventDates}
                  onChange={(e) => setEventDates(e.target.value)}
                  placeholder="e.g. October 14 - 16, 2026"
                />
                <Input
                  label="Venue / Hall / Gate"
                  type="text"
                  value={venue}
                  onChange={(e) => setVenue(e.target.value)}
                  placeholder="e.g. Moscone Convention Center, Hall B"
                />
              </div>

              <Input
                label="Event Schedule / Agenda URL"
                type="url"
                value={scheduleUrl}
                onChange={(e) => setScheduleUrl(e.target.value)}
                placeholder="https://summit.org/agenda"
              />
            </div>

            {/* Section 3: Pass Color Theme */}
            <div className="space-y-4 pt-2">
              <div className="pb-1 border-b border-hairline">
                <span className="text-xs font-mono uppercase tracking-wider text-slate font-medium">
                  3. Badge Color Theme
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2">
                {(Object.keys(THEMES) as CardThemeId[]).map((themeKey) => {
                  const t = THEMES[themeKey];
                  const isSelected = themePreference === themeKey;
                  return (
                    <Button
                      variant="ghost"
                      key={themeKey}
                      type="button"
                      onClick={() => setThemePreference(themeKey)}
                      className={`p-2 rounded-xl border text-center transition-all ${
                        isSelected ? 'border-ink ring-2 ring-ink/20 shadow-xs' : 'border-hairline hover:border-slate'
                      }`}
                    >
                      <div
                        className="w-full h-7 rounded-lg mb-1.5 border border-black/10 flex items-center justify-center"
                        style={{ background: t.previewColor }}
                      >
                        <div className="w-2.5 h-2.5 rounded-full" style={{ background: t.accent }} />
                      </div>
                      <span className="text-[10px] font-mono capitalize text-ink block truncate">{t.name}</span>
                    </Button>
                  );
                })}
              </div>
            </div>

          </form>

          {/* Right Column: Live Pass Preview */}
          <div className="studio-preview lg:col-span-5 bg-surface p-6 sm:p-8 flex flex-col items-center justify-start overflow-y-auto">
            <div className="w-full max-w-[390px] sticky top-6">
              <div className="flex items-center justify-between mb-3">
                <span className="text-[11px] font-mono uppercase tracking-widest text-slate">
                  Live Event Pass Preview
                </span>
                <span className="text-[10px] font-mono text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                  {ticketCode || 'PASS-0000'}
                </span>
              </div>

              {/* Scaled Pass Phone Frame */}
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
                  key={`${themePreference}-${ticketCode}`}
                  slug={previewData.slug}
                  isPreview={true}
                  previewEmployee={previewData}
                  previewCompany={company}
                />
              </div>
            </div>
          </div>
        </div>
        <footer className="shrink-0 px-6 py-4 border-t border-hairline bg-surface flex items-center justify-end gap-3">
          <Button variant="ghost" type="button" onClick={handleRequestClose} disabled={saving}>Cancel</Button>
          <Button variant="primary" type="submit" form="event-pass-editor-form" disabled={saving}>
            {saving ? 'Generating...' : isEditing ? 'Save Pass Changes' : 'Create Event Pass'}
          </Button>
        </footer>
      </div>

      <ConfirmDialog
        isOpen={showDiscardConfirm}
        title="Discard unsaved changes?"
        message="You have unsaved changes in this event pass. If you leave now, your changes will be discarded."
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
    </div>
  );
};

export default EventPassEditorModal;
