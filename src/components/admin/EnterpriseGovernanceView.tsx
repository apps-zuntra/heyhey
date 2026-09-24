import React, { useState } from 'react';
import { ShieldCheck, Building2 } from 'lucide-react';
import { CompanySettings, Department } from '../../types';
import Button from '../common/Button';

interface EnterpriseGovernanceViewProps {
  company: CompanySettings;
  departments: Department[];
  onSaveCompany?: (updates: Partial<CompanySettings>) => void;
}

const sections = ['Organization', 'Provisioning', 'Brand Kit', 'Approvals', 'Audit Log', 'Compliance'] as const;

export const EnterpriseGovernanceView: React.FC<EnterpriseGovernanceViewProps> = ({ company, departments }) => {
  const [activeTab, setActiveTab] = useState<typeof sections[number]>('Organization');
  return (
    <div className="space-y-6">
      <div className="border-b border-[#E6DFD8] pb-6">
        <ShieldCheck className="text-[#CC785C] mb-3" size={24} />
        <h1 className="text-2xl font-serif text-[#141413]">Enterprise Governance</h1>
        <p className="text-sm text-[#6C6A64] mt-2">{company.company_name}</p>
      </div>
      <div className="flex gap-2 overflow-x-auto">
        {sections.map(section => (
          <Button key={section} onClick={() => setActiveTab(section)} className={`px-4 py-2 rounded-lg text-sm whitespace-nowrap ${activeTab === section ? 'bg-[#141413] text-white' : 'bg-white border border-[#E6DFD8]'}`}>
            {section}
          </Button>
        ))}
      </div>
      <div className="bg-white border border-[#E6DFD8] rounded-2xl p-6 space-y-4">
        {activeTab === 'Organization' && <>
          <h2 className="font-serif text-lg">Departments</h2>
          {departments.length === 0 && <p className="text-sm text-[#6C6A64]">No departments yet. Add departments from Departments / Groups.</p>}
          {departments.map(department => <div key={department.id} className="flex items-center gap-3 border-b border-[#E6DFD8] py-3">
            <Building2 size={18} /><span>{department.name}</span>
            {department.employee_count !== undefined && <span className="ml-auto text-sm text-[#6C6A64]">{department.employee_count} cards</span>}
          </div>)}
        </>}
        {activeTab === 'Brand Kit' && <>
          <h2 className="font-serif text-lg">Workspace Branding</h2>
          <p className="text-sm text-[#6C6A64]">Manage your logo, colors, and default card theme in Workspace Branding.</p>
          <div className="flex gap-4">
            {[company.primary_color, company.secondary_color].filter(Boolean).map((color, i) => <span key={i} className="inline-flex items-center gap-2 text-sm"><span className="w-5 h-5 rounded border" style={{ backgroundColor: color }} />{color}</span>)}
          </div>
        </>}
        {activeTab === 'Provisioning' && <p className="text-sm text-[#6C6A64]">No identity provider is connected. SSO and SCIM provisioning are not configured.</p>}
        {activeTab === 'Approvals' && <p className="text-sm text-[#6C6A64]">Approval workflows are not configured. No requests are available.</p>}
        {activeTab === 'Audit Log' && <p className="text-sm text-[#6C6A64]">Audit logging is not connected. No audit records are available.</p>}
        {activeTab === 'Compliance' && <p className="text-sm text-[#6C6A64]">No compliance reports or verified certifications are available.</p>}
      </div>
    </div>
  );
};
