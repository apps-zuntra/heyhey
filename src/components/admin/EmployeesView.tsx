import React, { useState } from 'react';
import {
  Search,
  ExternalLink,
  Edit3,
  Copy,
  Download,
  Trash2,
  Check,
  Power,
  UserCheck,
  UserX,
  Mail,
  CreditCard,
  Share2,
  Eye,
  Ticket
} from 'lucide-react';
import { Employee, Department, CompanySettings } from '../../types';
import { downloadQrCode, generateQrDataUrl } from '../../utils/qr';
import { EmailSignatureModal } from './EmailSignatureModal';
import { TemplateGalleryModal } from '../card/gallery/TemplateGalleryModal';
import { CardDistributionModal } from '../card/distribution/CardDistributionModal';
import { CardPreviewModal } from '../card/modals/CardPreviewModal';
import { CreateMenuDropdown } from './creation/CreateMenuDropdown';
import Button from '../common/Button';
import Input from '../common/Input';

interface EmployeesViewProps {
  employees: Employee[];
  departments: Department[];
  company: CompanySettings;
  eventCounts: Record<string, number>;
  onAddEmployee?: () => void;
  onAddBusinessCard: () => void;
  onAddEventPass: () => void;
  onOpenWidget?: () => void;
  onOpenBanner?: () => void;
  onOpenSignatureBanner?: () => void;
  onOpenCard?: (emp: Employee) => void;
  onEditEmployee: (emp: Employee) => void;
  onToggleStatus: (emp: Employee) => Promise<void> | void;
  onDeleteEmployee: (emp: Employee) => Promise<void> | void;
}

export const EmployeesView: React.FC<EmployeesViewProps> = ({
  employees,
  departments,
  company,
  eventCounts,
  onAddBusinessCard,
  onAddEventPass,
  onOpenWidget,
  onOpenBanner,
  onOpenSignatureBanner,
  onOpenCard,
  onEditEmployee,
  onToggleStatus,
  onDeleteEmployee,
}) => {
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [selectedDept, setSelectedDept] = useState<string>('all');
  const [selectedType, setSelectedType] = useState<string>('all');
  const [copiedSlug, setCopiedSlug] = useState<string | null>(null);
  const [signatureEmployee, setSignatureEmployee] = useState<Employee | null>(null);
  const [distributionEmployee, setDistributionEmployee] = useState<Employee | null>(null);
  const [distributionQrUrl, setDistributionQrUrl] = useState<string>('');
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [previewEmployee, setPreviewEmployee] = useState<Employee | null>(null);

  React.useEffect(() => {
    if (distributionEmployee) {
      const url = `${window.location.origin}/card/${distributionEmployee.slug}`;
      generateQrDataUrl(url).then(setDistributionQrUrl);
    }
  }, [distributionEmployee]);

  const businessCardsCount = employees.filter((e) => (e.card_type || 'business') === 'business').length;
  const eventPassesCount = employees.filter((e) => e.card_type === 'event_pass').length;

  const filteredEmployees = employees.filter((emp) => {
    if (status !== 'all' && emp.is_active !== (status === 'published')) return false;
    const matchesSearch =
      (emp.full_name ?? '').toLowerCase().includes(search.toLowerCase()) ||
      (emp.job_title ?? '').toLowerCase().includes(search.toLowerCase()) ||
      (emp.email ?? '').toLowerCase().includes(search.toLowerCase()) ||
      (emp.slug ?? '').toLowerCase().includes(search.toLowerCase()) ||
      (emp.employee_id ?? '').toLowerCase().includes(search.toLowerCase());

    const matchesDept = selectedDept === 'all' || emp.department_id === selectedDept;
    const matchesType = selectedType === 'all' || (emp.card_type || 'business') === selectedType;

    return matchesSearch && matchesDept && matchesType;
  });

  const handleCopyLink = async (slug: string) => {
    const url = `${window.location.origin}/card/${slug}`;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url);
      } else {
        const textarea = document.createElement('textarea');
        textarea.value = url;
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.focus();
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
      }
      setCopiedSlug(slug);
      setTimeout(() => setCopiedSlug(null), 2000);
    } catch {
      window.prompt('Copy your card link:', url);
    }
  };

  const handleDownloadQr = (emp: Employee) => {
    const url = `${window.location.origin}/card/${emp.slug}`;
    downloadQrCode(url, `${emp.slug}-qr.png`);
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-hairline">
        <div>
          <h1 className="font-sans text-2xl sm:text-3xl text-ink font-normal">
            Cards
          </h1>
          <p className="text-xs sm:text-sm text-slate mt-1">
            Create, review, and share the professional identities in your workspace.
          </p>
        </div>

        {/* Action Buttons — only the dropdown */}
        <div className="flex items-center gap-2 self-start sm:self-auto">
          <CreateMenuDropdown
            onOpenBusinessCard={onAddBusinessCard}
            onOpenEventPass={onAddEventPass}
            onOpenWidget={onOpenWidget || (() => {})}
            onOpenBanner={onOpenBanner || (() => {})}
            onOpenSignatureBanner={onOpenSignatureBanner || (() => {})}
          />
        </div>
      </div>

      {/* Filter Tabs & Search Bar */}
      {employees.length > 0 && (
        <div className="space-y-3">
          {/* Segmented Type Switcher */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
            <Button
              variant="ghost"
              type="button"
              onClick={() => setSelectedType('all')}
              className={`px-3 py-1.5 rounded-xl text-xs font-mono transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                selectedType === 'all'
                  ? 'bg-ink text-white font-medium shadow-xs'
                  : 'bg-white text-slate hover:text-ink border border-hairline'
              }`}
            >
              All Cards ({employees.length})
            </Button>
            <Button
              variant="ghost"
              type="button"
              onClick={() => setSelectedType('business')}
              className={`px-3 py-1.5 rounded-xl text-xs font-mono transition-all cursor-pointer whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 ${
                selectedType === 'business'
                  ? 'bg-ink text-white font-medium shadow-xs'
                  : 'bg-white text-slate hover:text-ink border border-hairline'
              }`}
            >
              <CreditCard size={13} className={selectedType === 'business' ? 'text-white' : 'text-slate'} />
              <span>Business Cards ({businessCardsCount})</span>
            </Button>
            <Button
              variant="ghost"
              type="button"
              onClick={() => setSelectedType('event_pass')}
              className={`px-3 py-1.5 rounded-xl text-xs font-mono transition-all cursor-pointer whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 ${
                selectedType === 'event_pass'
                  ? 'bg-ink text-white font-medium shadow-xs'
                  : 'bg-white text-slate hover:text-ink border border-hairline'
              }`}
            >
              <Ticket size={13} className={selectedType === 'event_pass' ? 'text-white' : 'text-emerald-600'} />
              <span>Event Passes ({eventPassesCount})</span>
            </Button>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 bg-white p-3.5 rounded-xl border border-hairline shadow-2xs">
            <div className="relative flex-1">
              <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-steel" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                aria-label="Search cards"
                placeholder="Search by name, role, email, identifier..."
                className="w-full h-11 pl-9 pr-4 py-2 text-xs sm:text-sm bg-surface border border-hairline rounded-lg focus:outline-hidden focus:border-brand-blue text-ink"
              />
            </div>

            <div className="sm:w-44">
              <Input
                as="select"
                aria-label="Filter publication status"
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="w-full h-11 py-2 px-3 text-xs sm:text-sm bg-surface border border-hairline rounded-lg focus:outline-hidden focus:border-brand-blue text-ink"
              >
                <option value="all">All Statuses</option>
                <option value="published">Published</option>
                <option value="unpublished">Unpublished</option>
              </Input>
            </div>
            <div className="sm:w-52">
              <Input
                as="select"
                aria-label="Filter cards by department"
                value={selectedDept}
                onChange={(e) => setSelectedDept(e.target.value)}
                className="w-full h-11 py-2 px-3 text-xs sm:text-sm bg-surface border border-hairline rounded-lg focus:outline-hidden focus:border-brand-blue text-ink"
              >
                <option value="all">All Departments ({employees.length})</option>
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </Input>
            </div>
          </div>
        </div>
      )}

      {employees.length === 0 ? (
        <div className="bg-white border border-hairline rounded-3xl p-12 text-center shadow-2xs space-y-5 animate-fade-in">
          <div className="w-16 h-16 rounded-2xl bg-surface border border-hairline flex items-center justify-center text-brand-blue mx-auto shadow-xs">
            <CreditCard size={30} />
          </div>
          <div className="max-w-md mx-auto space-y-1">
            <h3 className="font-sans text-lg font-medium text-ink">
              No digital cards created yet
            </h3>
            <p className="text-xs text-slate leading-relaxed">
              Start by creating a digital business card or conference event pass for your team.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3 pt-2">
            <Button
              variant="primary"
              onClick={onAddBusinessCard}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold uppercase tracking-wider transition-all shadow-xs cursor-pointer"
            >
              <CreditCard size={15} />
              <span>Create Business Card</span>
            </Button>
            <Button
              variant="ghost"
              onClick={onAddEventPass}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 text-xs font-semibold uppercase tracking-wider transition-all shadow-xs cursor-pointer"
            >
              <Ticket size={15} />
              <span>Create Event Pass</span>
            </Button>
          </div>
        </div>
      ) : (
        <>
          {/* Mobile Card List (< 768px) */}
          <div className="md:hidden space-y-3">
            {filteredEmployees.length === 0 ? (
              <div className="bg-white border border-hairline rounded-2xl p-8 text-center text-slate text-xs">
                No cards matched your filter.
              </div>
            ) : (
              filteredEmployees.map((emp) => {
                const views = eventCounts[emp.id] || 0;
                const isEventPass = emp.card_type === 'event_pass';
                return (
                  <div
                    key={emp.id}
                    className="bg-white border border-hairline rounded-2xl p-4 shadow-2xs space-y-3"
                  >
                    {/* Top Identity Row */}
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-11 h-11 rounded-xl overflow-hidden bg-surface border border-hairline shrink-0 relative flex items-center justify-center font-bold text-ink text-sm">
                          {emp.profile_photo_url ? (
                            <img
                              src={emp.profile_photo_url}
                              alt={emp.full_name}
                              className="w-full h-full object-cover"
                              onError={(e) => {
                                (e.currentTarget as HTMLElement).style.display = 'none';
                              }}
                            />
                          ) : null}
                          <span className={emp.profile_photo_url ? 'hidden' : 'block'}>
                            {(emp.full_name ?? '?').charAt(0).toUpperCase()}
                          </span>
                        </div>

                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <button className="font-semibold text-ink text-sm truncate text-left hover:underline" onClick={() => (onOpenCard ?? onEditEmployee)(emp)}>{emp.full_name}</button>
                            <span
                              className={`text-[10px] font-mono uppercase px-1.5 py-0.5 rounded font-bold shrink-0 ${
                                isEventPass
                                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                  : 'bg-blue-50 text-brand-blue border border-blue-200'
                              }`}
                            >
                              {isEventPass ? 'Pass' : 'Card'}
                            </span>
                          </div>
                          <p className="text-xs text-slate truncate mt-0.5">{emp.job_title || 'No title set'}</p>
                          {emp.email && <p className="text-[11px] text-steel truncate mt-0.5 font-mono">{emp.email}</p>}
                        </div>
                      </div>

                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium shrink-0 ${
                          emp.is_active
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-surface text-slate border border-hairline'
                        }`}
                      >
                        {emp.is_active ? <UserCheck size={10} /> : <UserX size={10} />}
                        <span>{emp.is_active ? 'Published' : 'Unpublished'}</span>
                      </span>
                    </div>

                    {/* Metadata strip */}
                    <div className="flex min-w-0 items-center justify-between gap-2 pt-2.5 border-t border-hairline/60 text-xs">
                      <div className="flex min-w-0 flex-1 items-center gap-1.5">
                        <span className="min-w-0 max-w-[42%] truncate font-mono text-[11px] text-slate bg-surface px-1.5 py-0.5 rounded border border-hairline">
                          {emp.employee_id}
                        </span>
                        <span className="min-w-0 truncate text-[11px] text-slate bg-surface px-1.5 py-0.5 rounded border border-hairline">
                          {emp.department_name || 'General'}
                        </span>
                      </div>
                      <span className="shrink-0 font-mono text-[11px] text-slate font-medium">
                        {views} {views === 1 ? 'view' : 'views'}
                      </span>
                    </div>

                    {/* Action Bar */}
                    <div className="flex flex-wrap items-center justify-between gap-1 pt-2 border-t border-hairline">
                      <div className="flex flex-wrap items-center gap-0.5">
                        <Button
                          variant="ghost"
                          onClick={() => setPreviewEmployee(emp)}
                          className="p-2 rounded-lg text-slate hover:text-ink hover:bg-surface transition-colors"
                          title="Preview card"
                          aria-label={`Preview ${emp.full_name}'s card`}
                        >
                          <Eye size={16} />
                        </Button>
                        <a
                          href={`/card/${emp.slug}`}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center justify-center min-h-10 min-w-10 sm:min-h-0 sm:min-w-0 p-2 rounded-lg text-slate hover:text-ink hover:bg-surface transition-colors"
                          title="View Public Card"
                          aria-label="View Public Card"
                        >
                          <ExternalLink size={16} />
                        </a>
                        <Button
                          variant="ghost"
                          onClick={() => handleCopyLink(emp.slug)}
                          disabled={!emp.is_active}
                          className="p-2 rounded-lg text-slate hover:text-ink hover:bg-surface transition-colors"
                          title={emp.is_active ? "Copy Link" : "Publish this card to enable sharing"}
                          aria-label="Copy Link"
                        >
                          {copiedSlug === emp.slug ? (
                            <Check size={16} className="text-brand-blue" />
                          ) : (
                            <Copy size={16} />
                          )}
                        </Button>
                        <Button
                          variant="ghost"
                          onClick={() => onEditEmployee(emp)}
                          className="p-2 rounded-lg text-slate hover:text-ink hover:bg-surface transition-colors"
                          title="Edit Card"
                          aria-label="Edit Card"
                        >
                          <Edit3 size={16} />
                        </Button>
                        <Button
                          variant="ghost"
                          onClick={() => setDistributionEmployee(emp)}
                          disabled={!emp.is_active}
                          className="p-2 rounded-lg text-brand-blue hover:text-ink hover:bg-blue-50/50 transition-colors"
                          title={emp.is_active ? "Distribute QR/Wallet" : "Publish this card to enable sharing"}
                          aria-label="Distribute Card"
                        >
                          <Share2 size={16} />
                        </Button>
                        <Button
                          variant="ghost"
                          onClick={() => setSignatureEmployee(emp)}
                          disabled={!emp.is_active}
                          className="p-2 rounded-lg text-slate hover:text-ink hover:bg-surface transition-colors"
                          title={emp.is_active ? "Email Signature" : "Publish this card to enable sharing"}
                          aria-label="Email Signature"
                        >
                          <Mail size={16} />
                        </Button>
                        <Button
                          variant="ghost"
                          onClick={() => handleDownloadQr(emp)}
                          disabled={!emp.is_active}
                          className="p-2 rounded-lg text-slate hover:text-ink hover:bg-surface transition-colors"
                          title={emp.is_active ? "Download QR code" : "Publish this card to enable sharing"}
                          aria-label="Download QR code"
                        >
                          <Download size={16} />
                        </Button>
                      </div>

                      <div className="flex items-center gap-0.5">
                        <Button
                          variant="ghost"
                          onClick={() => onToggleStatus(emp)}
                          className={`p-2 rounded-lg transition-colors ${
                            emp.is_active
                              ? 'text-slate hover:text-rose-600 hover:bg-rose-50'
                              : 'text-slate hover:text-emerald-600 hover:bg-emerald-50'
                          }`}
                          title={emp.is_active ? 'Unpublish' : 'Publish'}
                          aria-label={emp.is_active ? 'Unpublish' : 'Publish'}
                        >
                          <Power size={16} />
                        </Button>
                        <Button
                          variant="ghost"
                          onClick={() => onDeleteEmployee(emp)}
                          className="p-2 rounded-lg text-slate hover:text-rose-600 hover:bg-rose-50 transition-colors"
                          title="Delete Card"
                          aria-label="Delete Card"
                        >
                          <Trash2 size={16} />
                        </Button>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Desktop Table (>= 768px) */}
          <div className="hidden md:block bg-white border border-hairline rounded-xl shadow-2xs overflow-hidden">
            <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-surface border-b border-hairline text-[11px] font-mono uppercase tracking-wider text-slate">
                  <th className="py-3 px-4 font-medium">Cardholder / Attendee</th>
                  <th className="py-3 px-4 font-medium hidden sm:table-cell">Role & Purpose</th>
                  <th className="py-3 px-4 font-medium hidden md:table-cell">Department</th>
                  <th className="py-3 px-4 font-medium hidden lg:table-cell">Card URL</th>
                  <th className="py-3 px-4 font-medium text-center">Status</th>
                  <th className="py-3 px-4 font-medium text-right hidden sm:table-cell">Views</th>
                  <th className="py-3 px-4 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline text-xs sm:text-sm text-ink">
                {filteredEmployees.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-12 text-center text-slate">
                      No cards matched your filter.
                    </td>
                  </tr>
                ) : (
                  filteredEmployees.map((emp) => {
                    const views = eventCounts[emp.id] || 0;
                    const isEventPass = emp.card_type === 'event_pass';
                    return (
                      <tr key={emp.id} className="hover:bg-surface transition-colors">
                        {/* Profile + Name */}
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-lg overflow-hidden bg-surface border border-hairline shrink-0 relative">
                              {emp.profile_photo_url ? (
                                <>
                                  <img
                                    src={emp.profile_photo_url}
                                    alt={emp.full_name}
                                    className="w-full h-full object-cover"
                                    onError={(e) => {
                                      e.currentTarget.style.display = 'none';
                                      const fallback = e.currentTarget.nextElementSibling as HTMLElement;
                                      if (fallback) fallback.style.display = 'flex';
                                    }}
                                  />
                                  <div className="w-full h-full items-center justify-center font-sans text-sm font-semibold text-ink hidden">
                                    {(emp.full_name ?? '?').charAt(0)}
                                  </div>
                                </>
                              ) : (
                                <div className="w-full h-full flex items-center justify-center font-sans text-sm font-semibold text-ink">
                                  {(emp.full_name ?? '?').charAt(0)}
                                </div>
                              )}
                            </div>
                            <div>
                              <div className="font-medium text-ink flex items-center gap-1.5 flex-wrap">
                                <button className="text-left hover:underline" onClick={() => (onOpenCard ?? onEditEmployee)(emp)}>{emp.full_name}</button>
                                <span className="text-[10px] font-mono text-slate bg-surface border border-hairline px-1.5 py-0.2 rounded">
                                  {emp.employee_id}
                                </span>
                                <span
                                  className={`text-[10px] font-mono uppercase px-1.5 py-0.2 rounded font-semibold ${
                                    isEventPass
                                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                      : 'bg-blue-50 text-brand-blue border border-blue-200'
                                  }`}
                                >
                                  {isEventPass ? 'Event Pass' : 'Business Card'}
                                </span>
                              </div>
                              <div className="text-xs text-slate sm:hidden">{emp.job_title}</div>
                              <div className="text-[11px] text-slate truncate max-w-[180px]">
                                {emp.email}
                              </div>
                            </div>
                          </div>
                        </td>

                        {/* Designation */}
                        <td className="py-3 px-4 hidden sm:table-cell text-ink">
                          {emp.job_title}
                        </td>

                        {/* Department */}
                        <td className="py-3 px-4 hidden md:table-cell text-slate">
                          <span className="inline-block bg-surface border border-hairline px-2 py-0.5 rounded text-xs">
                            {emp.department_name || 'General'}
                          </span>
                        </td>

                        {/* Card URL */}
                        <td className="py-3 px-4 hidden lg:table-cell">
                          <div className="flex items-center gap-1.5 font-mono text-xs text-slate">
                            <span className="truncate max-w-[150px]">/card/{emp.slug}</span>
                            <Button
                              variant="ghost"
                              onClick={() => handleCopyLink(emp.slug)}
                              disabled={!emp.is_active}
                              className="p-1 rounded hover:bg-surface text-slate hover:text-ink transition-colors"
                              title={emp.is_active ? "Copy link" : "Publish this card to enable sharing"}
                            >
                              {copiedSlug === emp.slug ? (
                                <Check size={12} className="text-brand-blue" />
                              ) : (
                                <Copy size={12} />
                              )}
                            </Button>
                          </div>
                        </td>

                        {/* Status */}
                        <td className="py-3 px-4 text-center">
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-medium ${
                              emp.is_active
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                : 'bg-surface text-slate border border-hairline'
                            }`}
                          >
                            {emp.is_active ? <UserCheck size={11} /> : <UserX size={11} />}
                            <span>{emp.is_active ? 'Published' : 'Unpublished'}</span>
                          </span>
                        </td>

                        {/* Views */}
                        <td className="py-3 px-4 text-right hidden sm:table-cell font-mono text-xs text-ink">
                          {views}
                        </td>

                        {/* Actions */}
                        <td className="py-3 px-4 text-right">
                          <div className="flex items-center justify-end gap-1">
                            {/* View Card */}
                            <Button
                              variant="ghost"
                              onClick={() => setPreviewEmployee(emp)}
                              className="p-1.5 rounded-lg text-slate hover:text-ink hover:bg-surface transition-colors cursor-pointer"
                              title="Preview card"
                              aria-label={`Preview ${emp.full_name}'s card`}
                            >
                              <Eye size={15} />
                            </Button>
                            <a
                              href={`/card/${emp.slug}`}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center justify-center min-h-10 min-w-10 sm:min-h-0 sm:min-w-0 p-1.5 rounded-lg text-slate hover:text-ink hover:bg-surface transition-colors"
                              title="View Public Card"
                              aria-label={`Open ${emp.full_name}'s public card`}
                            >
                              <ExternalLink size={15} />
                            </a>

                            {/* Edit */}
                            <Button
                              variant="ghost"
                              onClick={() => onEditEmployee(emp)}
                              className="p-1.5 rounded-lg text-slate hover:text-ink hover:bg-surface transition-colors cursor-pointer"
                              title={isEventPass ? 'Edit Event Pass' : 'Edit Business Card'}
                              aria-label={`Edit ${emp.full_name}'s ${isEventPass ? 'event pass' : 'card'}`}
                            >
                              <Edit3 size={15} />
                            </Button>

                            {/* Distribute Hub (QR, Wallet, NFC, Widget) */}
                            <Button
                              variant="ghost"
                              onClick={() => setDistributionEmployee(emp)}
                              disabled={!emp.is_active}
                              className="p-1.5 rounded-lg text-brand-blue hover:text-ink hover:bg-blue-50/50 transition-colors cursor-pointer"
                              title={emp.is_active ? "Distribute Card (QR, Apple/Google Wallet, NFC)" : "Publish this card to enable sharing"}
                              aria-label={`Share ${emp.full_name}'s card`}
                            >
                              <Share2 size={15} />
                            </Button>

                            {/* Email Signature Shortcut */}
                            <Button
                              variant="ghost"
                              onClick={() => setSignatureEmployee(emp)}
                              disabled={!emp.is_active}
                              className="p-1.5 rounded-lg text-slate hover:text-ink hover:bg-surface transition-colors cursor-pointer"
                              title={emp.is_active ? "Email Signature" : "Publish this card to enable sharing"}
                              aria-label={`Email signature for ${emp.full_name}`}
                            >
                              <Mail size={15} />
                            </Button>

                            {/* Download QR */}
                            <Button
                              variant="ghost"
                              onClick={() => handleDownloadQr(emp)}
                              disabled={!emp.is_active}
                              className="p-1.5 rounded-lg text-slate hover:text-ink hover:bg-surface transition-colors cursor-pointer"
                              title={emp.is_active ? "Download QR code" : "Publish this card to enable sharing"}
                              aria-label={`Download QR code for ${emp.full_name}`}
                            >
                              <Download size={15} />
                            </Button>

                            {/* Toggle active status */}
                            <Button
                              variant="ghost"
                              onClick={() => onToggleStatus(emp)}
                              className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                                emp.is_active
                                  ? 'text-slate hover:text-rose-600 hover:bg-rose-50'
                                  : 'text-slate hover:text-emerald-600 hover:bg-emerald-50'
                              }`}
                              title={emp.is_active ? 'Unpublish' : 'Publish'}
                              aria-label={`${emp.is_active ? 'Unpublish' : 'Publish'} ${emp.full_name}'s card`}
                            >
                              <Power size={15} />
                            </Button>

                            {/* Delete, set apart so it is not hit by accident */}
                            <span aria-hidden="true" className="mx-1.5 h-4 w-px bg-hairline" />
                            <Button
                              variant="ghost"
                              onClick={() => onDeleteEmployee(emp)}
                              className="p-1.5 rounded-lg text-slate hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                              title="Delete Card"
                              aria-label={`Delete ${emp.full_name}'s card`}
                            >
                              <Trash2 size={15} />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
        </>
      )}

      {/* Signature Modal */}
      {signatureEmployee && (
        <EmailSignatureModal
          isOpen={Boolean(signatureEmployee)}
          onClose={() => setSignatureEmployee(null)}
          employee={signatureEmployee}
          company={company}
        />
      )}

      {/* Template Gallery Modal */}
      {employees.length > 0 && (
        <TemplateGalleryModal
          isOpen={galleryOpen}
          onClose={() => setGalleryOpen(false)}
          selectedTemplate={employees[0].card_template || 'minimal'}
          onSelectTemplate={() => {
            onAddBusinessCard();
            setGalleryOpen(false);
          }}
          currentEmployee={employees[0]}
          company={company}
        />
      )}

      {previewEmployee && (
        <CardPreviewModal
          employee={previewEmployee}
          company={company}
          onClose={() => setPreviewEmployee(null)}
          onEdit={(emp) => { setPreviewEmployee(null); onEditEmployee(emp); }}
        />
      )}

      {/* Distribution Modal */}
      {distributionEmployee && (
        <CardDistributionModal
          isOpen={Boolean(distributionEmployee)}
          onClose={() => setDistributionEmployee(null)}
          employee={distributionEmployee}
          company={company}
          qrDataUrl={distributionQrUrl}
        />
      )}
    </div>
  );
};

export default EmployeesView;
