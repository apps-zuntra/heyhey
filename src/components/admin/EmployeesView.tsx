import React, { useState } from 'react';
import { 
  Plus, 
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
  Share2
} from 'lucide-react';
import { Employee, Department, CompanySettings } from '../../types';
import { downloadQrCode } from '../../utils/qr';
import { EmailSignatureModal } from './EmailSignatureModal';
import { TemplateGalleryModal } from '../card/gallery/TemplateGalleryModal';
import { CardDistributionModal } from '../card/distribution/CardDistributionModal';
import Button from '../common/Button';
import Input from '../common/Input';

interface EmployeesViewProps {
  employees: Employee[];
  departments: Department[];
  company: CompanySettings;
  eventCounts: Record<string, number>;
  onAddEmployee: () => void;
  onEditEmployee: (emp: Employee) => void;
  onToggleStatus: (emp: Employee) => Promise<void>;
  onDeleteEmployee: (emp: Employee) => Promise<void>;
}

export const EmployeesView: React.FC<EmployeesViewProps> = ({
  employees,
  departments,
  company,
  eventCounts,
  onAddEmployee,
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
  const [galleryOpen, setGalleryOpen] = useState(false);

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
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl sm:text-3xl text-[#141413] font-normal">
            Cards & Passes
          </h1>
          <p className="text-xs sm:text-sm text-[#6C6A64] mt-1">
            Manage digital business cards, event passes, product showcases, and creator portfolios.
          </p>
        </div>

        <div className="flex items-center gap-2.5 self-start sm:self-auto flex-wrap">
          <Button
            onClick={() => setGalleryOpen(true)}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-[#CC785C]/30 bg-[#CC785C]/10 text-[#CC785C] hover:bg-[#CC785C]/20 transition-colors text-xs font-mono tracking-wide cursor-pointer shadow-2xs"
          >
            <Sparkles size={14} />
            <span>Template Studio (9 Styles)</span>
          </Button>

          <Button
            onClick={onAddEmployee}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#141413] text-[#FAF9F5] hover:bg-[#252320] transition-colors text-xs font-medium tracking-wide uppercase cursor-pointer shadow-xs"
          >
            <Plus size={16} />
            <span>Add Card / Pass</span>
          </Button>
        </div>
      </div>

      {/* Filter / Search Bar */}
      {employees.length > 0 && (
        <div className="flex flex-col sm:flex-row gap-3 bg-[#FFFFFF] p-3.5 rounded-xl border border-[#E6DFD8] shadow-2xs">
          <div className="relative flex-1">
            <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#8E8B82]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name, role, email, employee ID..."
              className="w-full pl-9 pr-4 py-2 text-xs sm:text-sm bg-[#FAF9F5] border border-[#E6DFD8] rounded-lg focus:outline-hidden focus:border-[#CC785C] text-[#141413]"
            />
          </div>

          <div className="sm:w-52">
            <Input as="select"
              value={selectedDept}
              onChange={(e) => setSelectedDept(e.target.value)}
              className="w-full py-2 px-3 text-xs sm:text-sm bg-[#FAF9F5] border border-[#E6DFD8] rounded-lg focus:outline-hidden focus:border-[#CC785C] text-[#141413]"
            >
              <option value="all">All Categories ({employees.length})</option>
              {departments.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </Input>
          </div>

          <div className="sm:w-48">
            <Input as="select"
              value={selectedType}
              onChange={(e) => setSelectedType(e.target.value)}
              className="w-full py-2 px-3 text-xs sm:text-sm bg-[#FAF9F5] border border-[#E6DFD8] rounded-lg focus:outline-hidden focus:border-[#CC785C] text-[#141413]"
            >
              <option value="all">All Card Archetypes</option>
              <option value="business">💼 Business Cards</option>
              <option value="event_pass">🎫 Event Passes</option>
              <option value="product_showcase">🛍️ Products / Assets</option>
              <option value="creator">🎨 Creator Cards</option>
            </Input>
          </div>
        </div>
      )}

      {employees.length === 0 ? (
        <div className="bg-white border border-[#E6DFD8] rounded-3xl p-12 text-center shadow-2xs space-y-4 animate-fade-in">
          <div className="w-16 h-16 rounded-2xl bg-[#FAF9F5] border border-[#E6DFD8] flex items-center justify-center text-[#CC785C] mx-auto shadow-xs">
            <CreditCard size={30} />
          </div>
          <div className="max-w-md mx-auto space-y-1">
            <h3 className="font-serif text-lg font-medium text-[#141413]">
              No digital cards in this workspace yet
            </h3>
            <p className="text-xs text-[#6C6A64] leading-relaxed">
              Create employee business cards, conference speaker passes, real estate showcase listings, or creator links.
            </p>
          </div>
          <Button
            onClick={onAddEmployee}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#141413] hover:bg-[#252320] text-[#FAF9F5] text-xs font-semibold uppercase tracking-wider transition-all shadow-xs cursor-pointer"
          >
            <Plus size={15} />
            <span>Create Your First Card</span>
          </Button>
        </div>
      ) : (
        /* Employee Management Table */
        <div className="bg-[#FFFFFF] border border-[#E6DFD8] rounded-xl shadow-2xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#FAF9F5] border-b border-[#E6DFD8] text-[11px] font-mono uppercase tracking-wider text-[#6C6A64]">
                  <th className="py-3 px-4 font-medium">Employee</th>
                  <th className="py-3 px-4 font-medium hidden sm:table-cell">Designation</th>
                  <th className="py-3 px-4 font-medium hidden md:table-cell">Department</th>
                  <th className="py-3 px-4 font-medium hidden lg:table-cell">Card URL</th>
                  <th className="py-3 px-4 font-medium text-center">Status</th>
                  <th className="py-3 px-4 font-medium text-right hidden sm:table-cell">Views</th>
                  <th className="py-3 px-4 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6DFD8] text-xs sm:text-sm text-[#141413]">
                {filteredEmployees.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-12 text-center text-[#8E8B82]">
                      No cards matched your search criteria.
                    </td>
                  </tr>
                ) : (
                filteredEmployees.map((emp) => {
                  const views = eventCounts[emp.id] || 0;
                  return (
                    <tr key={emp.id} className="hover:bg-[#FAF9F5] transition-colors">
                      {/* Profile + Name */}
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-lg overflow-hidden bg-[#F5F0E8] border border-[#E6DFD8] shrink-0">
                            {emp.profile_photo_url ? (
                              <img
                                src={emp.profile_photo_url}
                                alt={emp.full_name}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center font-serif text-sm font-semibold text-[#141413]">
                                {emp.full_name.charAt(0)}
                              </div>
                            )}
                          </div>
                          <div>
                            <div className="font-medium text-[#141413] flex items-center gap-1.5 flex-wrap">
                              <span>{emp.full_name}</span>
                              <span className="text-[10px] font-mono text-[#8E8B82] bg-[#FAF9F5] border border-[#E6DFD8] px-1.5 py-0.2 rounded">
                                {emp.employee_id}
                              </span>
                              <span className={`text-[9px] font-mono uppercase px-1.5 py-0.2 rounded font-semibold ${
                                emp.card_type === 'event_pass' 
                                  ? 'bg-amber-500/10 text-amber-700 border border-amber-500/30'
                                  : emp.card_type === 'product_showcase'
                                  ? 'bg-emerald-500/10 text-emerald-700 border border-emerald-500/30'
                                  : emp.card_type === 'creator'
                                  ? 'bg-indigo-500/10 text-indigo-700 border border-indigo-500/30'
                                  : 'bg-[#F5F0E8] text-[#8E8B82] border border-[#E6DFD8]'
                              }`}>
                                {emp.card_type ? emp.card_type.replace('_', ' ') : 'business'}
                              </span>
                            </div>
                            <div className="text-xs text-[#8E8B82] sm:hidden">{emp.job_title}</div>
                            <div className="text-[11px] text-[#6C6A64] truncate max-w-[180px]">
                              {emp.email}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Designation */}
                      <td className="py-3 px-4 hidden sm:table-cell text-[#3D3D3A]">
                        {emp.job_title}
                      </td>

                      {/* Department */}
                      <td className="py-3 px-4 hidden md:table-cell text-[#6C6A64]">
                        <span className="inline-block bg-[#F5F0E8] border border-[#E6DFD8] px-2 py-0.5 rounded text-xs">
                          {emp.department_name || 'General'}
                        </span>
                      </td>

                      {/* Card URL */}
                      <td className="py-3 px-4 hidden lg:table-cell">
                        <div className="flex items-center gap-1.5 font-mono text-xs text-[#6C6A64]">
                          <span className="truncate max-w-[150px]">/card/{emp.slug}</span>
                          <Button
                            onClick={() => handleCopyLink(emp.slug)}
                            className="p-1 rounded hover:bg-[#EFE9DE] text-[#8E8B82] hover:text-[#141413] transition-colors"
                            title="Copy link"
                          >
                            {copiedSlug === emp.slug ? (
                              <Check size={12} className="text-[#CC785C]" />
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
                              ? 'bg-[#ECFDF5] text-[#065F46] border border-[#A7F3D0]'
                              : 'bg-[#F3F4F6] text-[#4B5563] border border-[#E5E7EB]'
                          }`}
                        >
                          {emp.is_active ? <UserCheck size={11} /> : <UserX size={11} />}
                          <span>{emp.is_active ? 'Active' : 'Inactive'}</span>
                        </span>
                      </td>

                      {/* Views */}
                      <td className="py-3 px-4 text-right hidden sm:table-cell font-mono text-xs text-[#3D3D3A]">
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
                            className="p-1.5 rounded-lg text-[#6C6A64] hover:text-[#141413] hover:bg-[#F5F0E8] transition-colors"
                            title="View Public Card"
                          >
                            <ExternalLink size={15} />
                          </a>

                          {/* Edit */}
                          <Button
                            onClick={() => onEditEmployee(emp)}
                            className="p-1.5 rounded-lg text-[#6C6A64] hover:text-[#141413] hover:bg-[#F5F0E8] transition-colors cursor-pointer"
                            title="Edit Card"
                          >
                            <Edit3 size={15} />
                          </Button>

                          {/* Distribute Hub (QR, Wallet, NFC, Widget) */}
                          <Button
                            onClick={() => setDistributionEmployee(emp)}
                            className="p-1.5 rounded-lg text-[#CC785C] hover:text-[#141413] hover:bg-[#F5EBE6] transition-colors cursor-pointer"
                            title="Distribute Card (QR, Apple/Google Wallet, NFC, Widget)"
                          >
                            <Share2 size={15} />
                          </Button>

                          {/* Email Signature Generator */}
                          <Button
                            onClick={() => setSignatureEmployee(emp)}
                            className="p-1.5 rounded-lg text-[#6C6A64] hover:text-[#141413] hover:bg-[#F5F0E8] transition-colors cursor-pointer hidden md:inline-block"
                            title="Generate Corporate Email Signature"
                          >
                            <Mail size={15} />
                          </Button>

                          {/* Download QR */}
                          <Button
                            onClick={() => handleDownloadQr(emp)}
                            className="p-1.5 rounded-lg text-[#6C6A64] hover:text-[#141413] hover:bg-[#F5F0E8] transition-colors cursor-pointer hidden sm:inline-block"
                            title="Download QR Code"
                          >
                            <Download size={15} />
                          </Button>

                          {/* Toggle Active/Inactive */}
                          <Button
                            onClick={() => onToggleStatus(emp)}
                            className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                              emp.is_active
                                ? 'text-[#6C6A64] hover:text-[#B91C1C] hover:bg-[#FEF2F2]'
                                : 'text-[#8E8B82] hover:text-[#065F46] hover:bg-[#ECFDF5]'
                            }`}
                            title={emp.is_active ? 'Deactivate Card' : 'Activate Card'}
                          >
                            <Power size={15} />
                          </Button>

                          {/* Delete */}
                          <Button
                            onClick={() => onDeleteEmployee(emp)}
                            className="p-1.5 rounded-lg text-[#8E8B82] hover:text-[#B91C1C] hover:bg-[#FEF2F2] transition-colors cursor-pointer"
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

      {/* Corporate Email Signature Modal */}
      <EmailSignatureModal
        isOpen={Boolean(signatureEmployee)}
        onClose={() => setSignatureEmployee(null)}
        employee={signatureEmployee}
        company={company}
      />

      {/* Card Multi-Channel Distribution Hub Modal (QR, Wallet Pass, NFC, Widget) */}
      <CardDistributionModal
        isOpen={Boolean(distributionEmployee)}
        onClose={() => setDistributionEmployee(null)}
        employee={distributionEmployee}
        company={company}
        qrDataUrl=""
      />

      {/* 9-Template Gallery & Live Simulator */}
      {employees.length > 0 && (
        <TemplateGalleryModal
          isOpen={galleryOpen}
          onClose={() => setGalleryOpen(false)}
          selectedTemplate={employees[0].card_template || 'minimal'}
          onSelectTemplate={() => {
            onAddEmployee();
          }}
          currentEmployee={employees[0]}
          company={company}
        />
      )}
    </div>
  );
};
