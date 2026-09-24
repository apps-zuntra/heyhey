import React, { useState } from 'react';
import { 
  UserPlus, 
  Search, 
  Mail, 
  Phone, 
  Building2, 
  Download, 
  Copy, 
  Check, 
  MessageSquare
} from 'lucide-react';
import { LeadContact, Employee } from '../../types';
import Button from '../common/Button';
import Input from '../common/Input';

interface LeadsViewProps {
  leads: LeadContact[];
  employees: Employee[];
}

export const LeadsView: React.FC<LeadsViewProps> = ({ leads, employees }) => {
  const [search, setSearch] = useState('');
  const [selectedEmp, setSelectedEmp] = useState('all');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const filteredLeads = leads.filter((lead) => {
    const matchesEmp = selectedEmp === 'all' || lead.employee_id === selectedEmp;
    const matchesSearch =
      lead.name.toLowerCase().includes(search.toLowerCase()) ||
      lead.email.toLowerCase().includes(search.toLowerCase()) ||
      (lead.company && lead.company.toLowerCase().includes(search.toLowerCase())) ||
      (lead.note && lead.note.toLowerCase().includes(search.toLowerCase()));

    return matchesEmp && matchesSearch;
  });

  const handleCopy = (lead: LeadContact) => {
    const text = `${lead.name} (${lead.company || 'N/A'})\nEmail: ${lead.email}\nPhone: ${lead.phone || 'N/A'}\nNote: ${lead.note || 'N/A'}`;
    navigator.clipboard.writeText(text);
    setCopiedId(lead.id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleExportCsv = () => {
    const headers = ['Date', 'Lead Name', 'Email', 'Phone', 'Company', 'Received By', 'Note'];
    const rows = filteredLeads.map((l) => [
      new Date(l.created_at).toLocaleDateString(),
      `"${l.name.replace(/"/g, '""')}"`,
      `"${l.email.replace(/"/g, '""')}"`,
      `"${l.phone.replace(/"/g, '""')}"`,
      `"${(l.company || '').replace(/"/g, '""')}"`,
      `"${(l.employee_name || '').replace(/"/g, '""')}"`,
      `"${(l.note || '').replace(/"/g, '""')}"`,
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `zuntra-captured-leads-${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-[#E6DFD8]">
        <div>
          <span className="text-[11px] font-mono uppercase tracking-widest text-[#CC785C]">
            Inbound Relationships
          </span>
          <h1 className="font-serif text-2xl sm:text-3xl text-[#141413] font-normal tracking-tight mt-0.5">
            Captured Leads & Connections
          </h1>
          <p className="text-xs sm:text-sm text-[#6C6A64] mt-1">
            Contacts submitted by prospects and clients via public employee cards.
          </p>
        </div>

        <Button
          onClick={handleExportCsv}
          disabled={filteredLeads.length === 0}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#FFFFFF] border border-[#E6DFD8] hover:border-[#141413] text-xs font-medium text-[#141413] transition-colors cursor-pointer disabled:opacity-50 self-start sm:self-auto"
        >
          <Download size={14} />
          <span>Export CSV</span>
        </Button>
      </div>

      {/* Filter / Search Bar */}
      <div className="flex flex-col sm:flex-row gap-3 bg-[#FFFFFF] p-3.5 rounded-xl border border-[#E6DFD8] shadow-2xs">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#8E8B82]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search leads by name, email, company, notes..."
            className="w-full pl-9 pr-4 py-2 text-xs sm:text-sm bg-[#FAF9F5] border border-[#E6DFD8] rounded-lg focus:outline-hidden focus:border-[#CC785C] text-[#141413]"
          />
        </div>

        <div className="sm:w-60">
          <Input as="select"
            value={selectedEmp}
            onChange={(e) => setSelectedEmp(e.target.value)}
            className="w-full py-2 px-3 text-xs sm:text-sm bg-[#FAF9F5] border border-[#E6DFD8] rounded-lg focus:outline-hidden focus:border-[#CC785C] text-[#141413]"
          >
            <option value="all">All Receiving Cards ({leads.length})</option>
            {employees.map((emp) => (
              <option key={emp.id} value={emp.id}>
                {emp.full_name}
              </option>
            ))}
          </Input>
        </div>
      </div>

      {/* Leads Table */}
      <div className="bg-[#FFFFFF] border border-[#E6DFD8] rounded-xl shadow-2xs overflow-hidden">
        {filteredLeads.length === 0 ? (
          <div className="p-12 text-center text-[#8E8B82] space-y-2">
            <UserPlus size={28} className="mx-auto text-[#8E8B82] stroke-1" />
            <div className="text-sm font-medium text-[#141413]">No captured leads found</div>
            <p className="text-xs text-[#6C6A64] max-w-sm mx-auto">
              When clients or conference attendees tap "Exchange Info" on any employee card, their details will appear here.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[#E6DFD8]">
            {filteredLeads.map((lead) => (
              <div key={lead.id} className="p-5 hover:bg-[#FAF9F5] transition-colors flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                <div className="space-y-1.5 flex-1">
                  <div className="flex items-center gap-2.5">
                    <span className="font-serif text-base text-[#141413] font-medium">
                      {lead.name}
                    </span>
                    {lead.company && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-sans text-[#6C6A64] bg-[#F5F0E8] border border-[#E6DFD8] px-2 py-0.5 rounded-full">
                        <Building2 size={11} />
                        <span>{lead.company}</span>
                      </span>
                    )}
                  </div>

                  {/* Direct Contact links */}
                  <div className="flex flex-wrap items-center gap-4 text-xs text-[#6C6A64]">
                    <a
                      href={`mailto:${lead.email}`}
                      className="inline-flex items-center gap-1.5 hover:text-[#141413] transition-colors"
                    >
                      <Mail size={13} className="text-[#8E8B82]" />
                      <span>{lead.email}</span>
                    </a>

                    {lead.phone && (
                      <a
                        href={`tel:${lead.phone}`}
                        className="inline-flex items-center gap-1.5 hover:text-[#141413] transition-colors"
                      >
                        <Phone size={13} className="text-[#8E8B82]" />
                        <span>{lead.phone}</span>
                      </a>
                    )}
                  </div>

                  {/* Lead Note */}
                  {lead.note && (
                    <div className="flex items-start gap-1.5 text-xs text-[#3D3D3A] bg-[#FAF9F5] border border-[#E6DFD8] p-2.5 rounded-lg mt-2 max-w-2xl">
                      <MessageSquare size={13} className="text-[#CC785C] shrink-0 mt-0.5" />
                      <span className="leading-relaxed">{lead.note}</span>
                    </div>
                  )}
                </div>

                {/* Right Metadata & Action */}
                <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-start gap-2 shrink-0">
                  <div className="text-[11px] font-mono text-[#8E8B82]">
                    Received by <span className="font-medium text-[#141413]">{lead.employee_name}</span>
                  </div>
                  <div className="text-[10px] font-mono text-[#8E8B82]">
                    {new Date(lead.created_at).toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                    })}
                  </div>

                  <Button
                    onClick={() => handleCopy(lead)}
                    className="p-1.5 rounded-lg border border-[#E6DFD8] text-[#6C6A64] hover:text-[#141413] hover:bg-[#FFFFFF] transition-colors cursor-pointer text-xs flex items-center gap-1 mt-1"
                    title="Copy lead contact info"
                  >
                    {copiedId === lead.id ? (
                      <>
                        <Check size={12} className="text-[#065F46]" />
                        <span className="text-[11px] text-[#065F46]">Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy size={12} />
                        <span className="text-[11px]">Copy Info</span>
                      </>
                    )}
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
