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
  Sparkles,
  Share2,
  Ticket
} from 'lucide-react';
import { Employee, Department, CompanySettings } from '../../types';
import { downloadQrCode, generateQrDataUrl } from '../../utils/qr';
import { EmailSignatureModal } from './EmailSignatureModal';
import { TemplateGalleryModal } from '../card/gallery/TemplateGalleryModal';
import { CardDistributionModal } from '../card/distribution/CardDistributionModal';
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
  onEditEmployee: (emp: Employee) => void;
  onToggleStatus: (emp: Employee) => Promise<void>;
  onDeleteEmployee: (emp: Employee) => Promise<void>;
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
  onEditEmployee,
  onToggleStatus,
  onDeleteEmployee,
}) => {
  const [search, setSearch] = useState('');
  const [selectedDept, setSelectedDept] = useState<string>('all');
  const [selectedType, setSelectedType] = useState<string>('all');
  const [copiedSlug, setCopiedSlug] = useState<string | null>(null);
  const [signatureEmployee, setSignatureEmployee] = useState<Employee | null>(null);
  const [distributionEmployee, setDistributionEmployee] = useState<Employee | null>(null);
  const [distributionQrUrl, setDistributionQrUrl] = useState<string>('');
  const [galleryOpen, setGalleryOpen] = useState(false);

  React.useEffect(() => {
    if (distributionEmployee) {
      const url = `${window.location.origin}/card/${distributionEmployee.slug}`;
      generateQrDataUrl(url).then(setDistributionQrUrl);
    }
  }, [distributionEmployee]);

  const businessCardsCount = employees.filter((e) => (e.card_type || 'business') === 'business').length;
  const eventPassesCount = employees.filter((e) => e.card_type === 'event_pass').length;

  const filteredEmployees = employees.filter((emp) => {
    const matchesSearch =
      emp.full_name.toLowerCase().includes(search.toLowerCase()) ||
      emp.job_title.toLowerCase().includes(search.toLowerCase()) ||
      emp.email.toLowerCase().includes(search.toLowerCase()) ||
      emp.slug.toLowerCase().includes(search.toLowerCase()) ||
      emp.employee_id.toLowerCase().includes(search.toLowerCase());

    const matchesDept = selectedDept === 'all' || emp.department_id === selectedDept;
    const matchesType = selectedType === 'all' || (emp.card_type || 'business') === selectedType;

    return matchesSearch && matchesDept && matchesType;
  });

  const handleCopyLink = async (slug: string) => {
    const url = `${window.location.origin}/card/${slug}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedSlug(slug);
      setTimeout(() => setCopiedSlug(null), 2000);
    } catch {
      console.error('Failed to copy');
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
            Cards & Passes
          </h1>
          <p className="text-xs sm:text-sm text-slate mt-1">
            Manage your organization&apos;s verified digital business cards, event attendee passes, widgets, and brand assets.
          </p>
        </div>

        {/* Separate Action Buttons */}
        <div className="flex items-center gap-2 self-start sm:self-auto flex-wrap">
          {/* Template Gallery */}
          <Button
            variant="ghost"
            onClick={() => setGalleryOpen(true)}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-brand-blue/30 bg-brand-blue/10 text-brand-blue hover:bg-brand-blue/20 transition-colors text-xs font-mono tracking-wide cursor-pointer shadow-2xs"
          >
            <Sparkles size={14} />
            <span>Templates</span>
          </Button>

          {/* Dedicated + Business Card button */}
          <Button
            variant="primary"
            onClick={onAddBusinessCard}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium uppercase tracking-wide cursor-pointer shadow-xs"
          >
            <CreditCard size={15} />
            <span>+ Business Card</span>
          </Button>

          {/* Dedicated + Event Pass button */}
          <Button
            variant="ghost"
            onClick={onAddEventPass}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl border border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 transition-colors text-xs font-medium uppercase tracking-wide cursor-pointer shadow-xs"
          >
            <Ticket size={15} />
            <span>+ Event Pass</span>
          </Button>

          {/* Quick Create Dropdown Menu */}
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
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {[
              { id: 'all', label: `All Cards (${employees.length})` },
              { id: 'business', label: `📇 Business Cards (${businessCardsCount})` },
              { id: 'event_pass', label: `🎟️ Event Passes (${eventPassesCount})` },
            ].map((tab) => (
              <Button
                variant="ghost"
                key={tab.id}
                type="button"
                onClick={() => setSelectedType(tab.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-mono transition-all cursor-pointer whitespace-nowrap ${
                  selectedType === tab.id
                    ? 'bg-ink text-white font-medium shadow-xs'
                    : 'bg-white text-slate hover:text-ink border border-hairline'
                }`}
              >
                {tab.label}
              </Button>
            ))}
          </div>

          <div className="flex flex-col sm:flex-row gap-3 bg-white p-3.5 rounded-xl border border-hairline shadow-2xs">
            <div className="relative flex-1">
              <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-steel" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by name, role, email, identifier..."
                className="w-full pl-9 pr-4 py-2 text-xs sm:text-sm bg-surface border border-hairline rounded-lg focus:outline-hidden focus:border-brand-blue text-ink"
              />
            </div>

            <div className="sm:w-52">
              <Input
                as="select"
                value={selectedDept}
                onChange={(e) => setSelectedDept(e.target.value)}
                className="w-full py-2 px-3 text-xs sm:text-sm bg-surface border border-hairline rounded-lg focus:outline-hidden focus:border-brand-blue text-ink"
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
              No digital cards in this workspace yet
            </h3>
            <p className="text-xs text-slate leading-relaxed">
              Start by creating a digital business card or conference event pass for your team.
            </p>
          </div>
          <div className="flex items-center justify-center gap-3 pt-2">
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
        /* Employee Management Table */
        <div className="bg-white border border-hairline rounded-xl shadow-2xs overflow-hidden">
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
                            <div className="w-10 h-10 rounded-lg overflow-hidden bg-surface border border-hairline shrink-0">
                              {emp.profile_photo_url ? (
                                <img
                                  src={emp.profile_photo_url}
                                  alt={emp.full_name}
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                <div className="w-full h-full flex items-center justify-center font-sans text-sm font-semibold text-ink">
                                  {emp.full_name.charAt(0)}
                                </div>
                              )}
                            </div>
                            <div>
                              <div className="font-medium text-ink flex items-center gap-1.5 flex-wrap">
                                <span>{emp.full_name}</span>
                                <span className="text-[10px] font-mono text-slate bg-surface border border-hairline px-1.5 py-0.2 rounded">
                                  {emp.employee_id}
                                </span>
                                <span
                                  className={`text-[9px] font-mono uppercase px-1.5 py-0.2 rounded font-semibold ${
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
                              className="p-1 rounded hover:bg-surface text-slate hover:text-ink transition-colors"
                              title="Copy link"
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
                            <span>{emp.is_active ? 'Active' : 'Inactive'}</span>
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
                            <a
                              href={`/card/${emp.slug}`}
                              target="_blank"
                              rel="noreferrer"
                              className="p-1.5 rounded-lg text-slate hover:text-ink hover:bg-surface transition-colors"
                              title="View Public Card"
                            >
                              <ExternalLink size={15} />
                            </a>

                            {/* Edit */}
                            <Button
                              variant="ghost"
                              onClick={() => onEditEmployee(emp)}
                              className="p-1.5 rounded-lg text-slate hover:text-ink hover:bg-surface transition-colors cursor-pointer"
                              title={isEventPass ? 'Edit Event Pass' : 'Edit Business Card'}
                            >
                              <Edit3 size={15} />
                            </Button>

                            {/* Distribute Hub (QR, Wallet, NFC, Widget) */}
                            <Button
                              variant="ghost"
                              onClick={() => setDistributionEmployee(emp)}
                              className="p-1.5 rounded-lg text-brand-blue hover:text-ink hover:bg-blue-50/50 transition-colors cursor-pointer"
                              title="Distribute Card (QR, Apple/Google Wallet, NFC)"
                            >
                              <Share2 size={15} />
                            </Button>

                            {/* Email Signature Shortcut */}
                            <Button
                              variant="ghost"
                              onClick={() => setSignatureEmployee(emp)}
                              className="p-1.5 rounded-lg text-slate hover:text-ink hover:bg-surface transition-colors cursor-pointer"
                              title="Email Signature"
                            >
                              <Mail size={15} />
                            </Button>

                            {/* Download QR */}
                            <Button
                              variant="ghost"
                              onClick={() => handleDownloadQr(emp)}
                              className="p-1.5 rounded-lg text-slate hover:text-ink hover:bg-surface transition-colors cursor-pointer"
                              title="Download QR code"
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
                              title={emp.is_active ? 'Deactivate' : 'Activate'}
                            >
                              <Power size={15} />
                            </Button>

                            {/* Delete */}
                            <Button
                              variant="ghost"
                              onClick={() => onDeleteEmployee(emp)}
                              className="p-1.5 rounded-lg text-slate hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                              title="Delete Card"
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
