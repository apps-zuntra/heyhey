import React from 'react';
import { 
  Users, 
  CheckCircle2, 
  XCircle, 
  Eye, 
  QrCode, 
  ArrowUpRight, 
  Plus
} from 'lucide-react';
import { Employee, AnalyticsSummary, CompanySettings } from '../../types';
import Button from '../common/Button';

interface OverviewViewProps {
  employees: Employee[];
  analytics: AnalyticsSummary;
  company: CompanySettings;
  onNavigate: (tab: string) => void;
  onAddEmployee: () => void;
}

export const OverviewView: React.FC<OverviewViewProps> = ({
  employees,
  analytics,
  company,
  onNavigate,
  onAddEmployee,
}) => {
  const totalEmployees = employees.length;
  const activeCards = employees.filter((e) => e.is_active).length;
  const inactiveCards = totalEmployees - activeCards;
  const totalViews = analytics.totalViews;
  const totalQrScans = analytics.totalQrScans;

  const recentEmployees = employees.slice(0, 5);

  return (
    <div className="space-y-8">
      {/* Welcome & Context Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-6 border-b border-[#E6DFD8]">
        <div>
          <span className="text-[11px] font-mono uppercase tracking-widest text-[#8E8B82]">
            System Overview
          </span>
          <h1 className="font-serif text-3xl text-[#141413] font-normal tracking-tight mt-0.5">
            {company.company_name} Workspace
          </h1>
          <p className="text-xs sm:text-sm text-[#6C6A64] mt-1 max-w-xl">
            Multi-tenant workspace for digital business cards, event attendee passes, product showcases, and captured lead telemetry.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Button
            onClick={() => onNavigate('employees')}
            className="px-3.5 py-2 text-xs font-medium text-[#141413] bg-[#FFFFFF] border border-[#E6DFD8] hover:border-[#141413] rounded-lg transition-colors cursor-pointer"
          >
            Manage Cards
          </Button>
          <Button
            onClick={onAddEmployee}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium uppercase tracking-wider text-[#FAF9F5] bg-[#141413] hover:bg-[#252320] rounded-lg transition-colors cursor-pointer"
          >
            <Plus size={14} />
            <span>New Card</span>
          </Button>
        </div>
      </div>

      {/* Useful Metrics Grid — Restrained, Clean, No Giant Cards */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3 sm:gap-4">
        {/* Total Employees */}
        <div className="bg-[#FFFFFF] p-4 rounded-xl border border-[#E6DFD8] shadow-2xs">
          <div className="flex items-center justify-between text-[#8E8B82] mb-2">
            <span className="text-[11px] font-mono uppercase tracking-wider">Total Cards</span>
            <Users size={15} />
          </div>
          <div className="font-serif text-2xl sm:text-3xl text-[#141413] font-normal">
            {totalEmployees}
          </div>
          <div className="text-[11px] text-[#6C6A64] mt-1">Directory size</div>
        </div>

        {/* Active Cards */}
        <div className="bg-[#FFFFFF] p-4 rounded-xl border border-[#E6DFD8] shadow-2xs">
          <div className="flex items-center justify-between text-[#065F46] mb-2">
            <span className="text-[11px] font-mono uppercase tracking-wider text-[#8E8B82]">Active</span>
            <CheckCircle2 size={15} />
          </div>
          <div className="font-serif text-2xl sm:text-3xl text-[#141413] font-normal">
            {activeCards}
          </div>
          <div className="text-[11px] text-[#5DB872] mt-1">Publicly accessible</div>
        </div>

        {/* Inactive Cards */}
        <div className="bg-[#FFFFFF] p-4 rounded-xl border border-[#E6DFD8] shadow-2xs">
          <div className="flex items-center justify-between text-[#8E8B82] mb-2">
            <span className="text-[11px] font-mono uppercase tracking-wider">Inactive</span>
            <XCircle size={15} />
          </div>
          <div className="font-serif text-2xl sm:text-3xl text-[#141413] font-normal">
            {inactiveCards}
          </div>
          <div className="text-[11px] text-[#8E8B82] mt-1">Deactivated / Draft</div>
        </div>

        {/* Total Card Views */}
        <div className="bg-[#FFFFFF] p-4 rounded-xl border border-[#E6DFD8] shadow-2xs">
          <div className="flex items-center justify-between text-[#CC785C] mb-2">
            <span className="text-[11px] font-mono uppercase tracking-wider text-[#8E8B82]">Card Views</span>
            <Eye size={15} />
          </div>
          <div className="font-serif text-2xl sm:text-3xl text-[#141413] font-normal">
            {totalViews}
          </div>
          <div className="text-[11px] text-[#6C6A64] mt-1">Direct web views</div>
        </div>

        {/* Total QR Scans */}
        <div className="col-span-2 md:col-span-1 bg-[#FFFFFF] p-4 rounded-xl border border-[#E6DFD8] shadow-2xs">
          <div className="flex items-center justify-between text-[#CC785C] mb-2">
            <span className="text-[11px] font-mono uppercase tracking-wider text-[#8E8B82]">QR Scans</span>
            <QrCode size={15} />
          </div>
          <div className="font-serif text-2xl sm:text-3xl text-[#141413] font-normal">
            {totalQrScans}
          </div>
          <div className="text-[11px] text-[#6C6A64] mt-1">Physical card scans</div>
        </div>
      </div>

      {/* Dual Section: Active Cards Quick-List & Engagement Highlights */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recently Managed Cards (2 cols) */}
        <div className="lg:col-span-2 bg-[#FFFFFF] rounded-xl border border-[#E6DFD8] p-5 shadow-2xs">
          <div className="flex items-center justify-between pb-3 mb-3 border-b border-[#E6DFD8]">
            <h2 className="font-serif text-lg text-[#141413]">Recent Employee Cards</h2>
            <Button
              onClick={() => onNavigate('employees')}
              className="text-xs text-[#CC785C] hover:text-[#A9583E] font-medium flex items-center gap-1 cursor-pointer"
            >
              <span>View all ({employees.length})</span>
              <ArrowUpRight size={13} />
            </Button>
          </div>

          <div className="divide-y divide-[#E6DFD8]">
            {recentEmployees.map((emp) => (
              <div key={emp.id} className="py-3 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg overflow-hidden bg-[#FAF9F5] border border-[#E6DFD8] shrink-0">
                    {emp.profile_photo_url ? (
                      <img
                        src={emp.profile_photo_url}
                        alt={emp.full_name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center font-serif text-xs font-medium">
                        {emp.full_name.charAt(0)}
                      </div>
                    )}
                  </div>
                  <div>
                    <div className="font-medium text-xs sm:text-sm text-[#141413] flex items-center gap-2">
                      <span>{emp.full_name}</span>
                      <span className="text-[10px] font-mono text-[#8E8B82] bg-[#FAF9F5] border border-[#E6DFD8] px-1 py-0.2 rounded">
                        {emp.employee_id}
                      </span>
                    </div>
                    <div className="text-[11px] text-[#6C6A64]">{emp.job_title}</div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span
                    className={`text-[10px] font-mono px-2 py-0.5 rounded-full ${
                      emp.is_active
                        ? 'bg-[#ECFDF5] text-[#065F46] border border-[#A7F3D0]'
                        : 'bg-[#F3F4F6] text-[#4B5563] border border-[#E5E7EB]'
                    }`}
                  >
                    {emp.is_active ? 'Active' : 'Inactive'}
                  </span>

                  <a
                    href={`/card/${emp.slug}`}
                    target="_blank"
                    rel="noreferrer"
                    className="p-1.5 rounded text-[#6C6A64] hover:text-[#141413] hover:bg-[#FAF9F5] border border-[#E6DFD8] transition-colors"
                    title="Open Card"
                  >
                    <ArrowUpRight size={13} />
                  </a>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Telemetry Snapshot (1 col) */}
        <div className="bg-[#FFFFFF] rounded-xl border border-[#E6DFD8] p-5 shadow-2xs flex flex-col justify-between">
          <div>
            <div className="pb-3 mb-3 border-b border-[#E6DFD8]">
              <h2 className="font-serif text-lg text-[#141413]">Engagement Summary</h2>
              <p className="text-[11px] text-[#8E8B82]">Across all distributed cards</p>
            </div>

            <div className="space-y-3 pt-1">
              <div className="flex items-center justify-between text-xs py-1.5 border-b border-[#FAF9F5]">
                <span className="text-[#6C6A64]">Contact Files (.vcf) Saved</span>
                <span className="font-mono font-medium text-[#141413]">
                  {analytics.totalContactSaves}
                </span>
              </div>
              <div className="flex items-center justify-between text-xs py-1.5 border-b border-[#FAF9F5]">
                <span className="text-[#6C6A64]">Card Shares via Web API</span>
                <span className="font-mono font-medium text-[#141413]">
                  {analytics.totalShares}
                </span>
              </div>
              <div className="flex items-center justify-between text-xs py-1.5 border-b border-[#FAF9F5]">
                <span className="text-[#6C6A64]">Direct Contact Link Clicks</span>
                <span className="font-mono font-medium text-[#141413]">
                  {analytics.totalLinkClicks}
                </span>
              </div>
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-[#E6DFD8] bg-[#FAF9F5] -mx-5 -mb-5 p-4 rounded-b-xl">
            <Button
              onClick={() => onNavigate('analytics')}
              className="w-full py-2 px-3 text-xs font-medium text-[#141413] bg-[#FFFFFF] border border-[#E6DFD8] hover:border-[#141413] rounded-lg transition-colors cursor-pointer text-center"
            >
              Open Full Analytics
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};
