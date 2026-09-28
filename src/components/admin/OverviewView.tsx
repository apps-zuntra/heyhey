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
import { CreateMenuDropdown } from './creation/CreateMenuDropdown';

interface OverviewViewProps {
  employees: Employee[];
  analytics: AnalyticsSummary;
  company: CompanySettings;
  onNavigate: (tab: string) => void;
  onAddEmployee?: () => void;
  onAddBusinessCard?: () => void;
  onAddEventPass?: () => void;
  onOpenWidget?: () => void;
  onOpenBanner?: () => void;
  onOpenSignatureBanner?: () => void;
}

export const OverviewView: React.FC<OverviewViewProps> = ({
  employees,
  analytics,
  company,
  onNavigate,
  onAddEmployee,
  onAddBusinessCard,
  onAddEventPass,
  onOpenWidget,
  onOpenBanner,
  onOpenSignatureBanner,
}) => {
  const totalEmployees = employees.length;
  const activeCards = employees.filter((e) => e.is_active).length;
  const inactiveCards = totalEmployees - activeCards;
  const totalViews = analytics.totalViews;
  const totalQrScans = analytics.totalQrScans;

  const recentEmployees = employees.slice(0, 5);

  const rawName = company.company_name?.trim();
  const workspaceTitle = rawName
    ? (/workspace$/i.test(rawName) ? rawName : `${rawName} Workspace`)
    : 'Organization Workspace';

  return (
    <div className="space-y-8">
      {/* Welcome & Context Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-6 border-b border-hairline">
        <div>
          <span className="text-[11px] font-mono uppercase tracking-widest text-steel">
            System Overview
          </span>
          <h1 className="font-sans text-3xl text-ink font-normal tracking-tight mt-0.5">
            {workspaceTitle}
          </h1>
          <p className="text-xs sm:text-sm text-slate mt-1 max-w-xl">
            Multi-tenant workspace for digital business cards, event attendee passes, product showcases, and captured lead telemetry.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Button variant="ghost"
            onClick={() => onNavigate('employees')}
            className="px-3.5 py-2 text-xs font-medium text-ink bg-[#FFFFFF] border border-hairline hover:border-ink rounded-lg transition-colors cursor-pointer"
          >
            Manage Cards
          </Button>
          {onAddBusinessCard && onAddEventPass ? (
            <CreateMenuDropdown
              onOpenBusinessCard={onAddBusinessCard}
              onOpenEventPass={onAddEventPass}
              onOpenWidget={onOpenWidget || (() => {})}
              onOpenBanner={onOpenBanner || (() => {})}
              onOpenSignatureBanner={onOpenSignatureBanner || (() => {})}
            />
          ) : (
            <Button
              onClick={onAddEmployee}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium uppercase tracking-wider text-surface bg-ink hover:bg-charcoal rounded-lg transition-colors cursor-pointer"
            >
              <Plus size={14} />
              <span>New Card</span>
            </Button>
          )}
        </div>
      </div>

      {/* Useful Metrics Grid — Restrained, Clean, No Giant Cards */}
      <div className="overview-metrics grid grid-cols-2 xl:grid-cols-5 gap-3 sm:gap-4">
        {/* Total Employees */}
        <div className="bg-[#FFFFFF] p-4 rounded-xl border border-hairline shadow-2xs">
          <div className="flex items-center justify-between text-steel mb-2">
            <span className="text-[11px] font-mono uppercase tracking-wider">Total Cards</span>
            <Users size={15} />
          </div>
          <div className="font-sans text-2xl sm:text-3xl text-ink font-normal">
            {totalEmployees}
          </div>
          <div className="text-[11px] text-slate mt-1">Directory size</div>
        </div>

        {/* Active Cards */}
        <div className="bg-[#FFFFFF] p-4 rounded-xl border border-hairline shadow-2xs">
          <div className="flex items-center justify-between text-[#065F46] mb-2">
            <span className="text-[11px] font-mono uppercase tracking-wider text-steel">Active</span>
            <CheckCircle2 size={15} />
          </div>
          <div className="font-sans text-2xl sm:text-3xl text-ink font-normal">
            {activeCards}
          </div>
          <div className="text-[11px] text-[#5DB872] mt-1">Publicly accessible</div>
        </div>

        {/* Inactive Cards */}
        <div className="bg-[#FFFFFF] p-4 rounded-xl border border-hairline shadow-2xs">
          <div className="flex items-center justify-between text-steel mb-2">
            <span className="text-[11px] font-mono uppercase tracking-wider">Inactive</span>
            <XCircle size={15} />
          </div>
          <div className="font-sans text-2xl sm:text-3xl text-ink font-normal">
            {inactiveCards}
          </div>
          <div className="text-[11px] text-steel mt-1">Deactivated / Draft</div>
        </div>

        {/* Total Card Views */}
        <div className="bg-[#FFFFFF] p-4 rounded-xl border border-hairline shadow-2xs">
          <div className="flex items-center justify-between text-brand-blue mb-2">
            <span className="text-[11px] font-mono uppercase tracking-wider text-steel">Card Views</span>
            <Eye size={15} />
          </div>
          <div className="font-sans text-2xl sm:text-3xl text-ink font-normal">
            {totalViews}
          </div>
          <div className="text-[11px] text-slate mt-1">Direct web views</div>
        </div>

        {/* Total QR Scans */}
        <div className="col-span-2 md:col-span-1 bg-[#FFFFFF] p-4 rounded-xl border border-hairline shadow-2xs">
          <div className="flex items-center justify-between text-brand-blue mb-2">
            <span className="text-[11px] font-mono uppercase tracking-wider text-steel">QR Scans</span>
            <QrCode size={15} />
          </div>
          <div className="font-sans text-2xl sm:text-3xl text-ink font-normal">
            {totalQrScans}
          </div>
          <div className="text-[11px] text-slate mt-1">Physical card scans</div>
        </div>
      </div>

      {/* Dual Section: Active Cards Quick-List & Engagement Highlights */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Recently Managed Cards (2 cols) */}
        <div className="xl:col-span-2 bg-[#FFFFFF] rounded-xl border border-hairline p-5 shadow-2xs">
          <div className="flex items-center justify-between pb-3 mb-3 border-b border-hairline">
            <h2 className="font-sans text-lg text-ink">Recent Employee Cards</h2>
            <Button variant="ghost"
              onClick={() => onNavigate('employees')}
              className="text-xs text-brand-blue hover:text-blue-pressed font-medium flex items-center gap-1 cursor-pointer"
            >
              <span>View all ({employees.length})</span>
              <ArrowUpRight size={13} />
            </Button>
          </div>

          <div className="divide-y divide-hairline">
            {recentEmployees.length === 0 && (
              <div className="py-10 text-center flex flex-col items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-yellow-light flex items-center justify-center text-ink-deep"><Users size={22} /></div>
                <h3 className="text-base text-ink">Your next connection starts here</h3>
                <p className="text-sm text-slate max-w-xs">Create your first digital card and give your team a new way to connect.</p>
                <Button onClick={onAddEmployee} className="mt-2">Create your first card</Button>
              </div>
            )}
            {recentEmployees.map((emp) => (
              <div key={emp.id} className="py-3 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg overflow-hidden bg-surface border border-hairline shrink-0 relative">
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
                        <div className="w-full h-full items-center justify-center font-sans text-xs font-medium hidden">
                          {(emp.full_name ?? '?').charAt(0)}
                        </div>
                      </>
                    ) : (
                      <div className="w-full h-full flex items-center justify-center font-sans text-xs font-medium">
                        {(emp.full_name ?? '?').charAt(0)}
                      </div>
                    )}
                  </div>
                  <div>
                    <div className="font-medium text-xs sm:text-sm text-ink flex items-center gap-2">
                      <span>{emp.full_name}</span>
                      <span className="text-[10px] font-mono text-steel bg-surface border border-hairline px-1 py-0.2 rounded">
                        {emp.employee_id}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate">{emp.job_title}</div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span
                    className={`text-[10px] font-mono px-2 py-0.5 rounded-full ${
                      emp.is_active
                        ? 'bg-[#ECFDF5] text-[#065F46] border border-[#A7F3D0]'
                        : 'bg-[#F3F4F6] text-[#4B5563] border border-hairline'
                    }`}
                  >
                    {emp.is_active ? 'Active' : 'Inactive'}
                  </span>

                  <a
                    href={`/card/${emp.slug}`}
                    target="_blank"
                    rel="noreferrer"
                    className="p-1.5 rounded text-slate hover:text-ink hover:bg-surface border border-hairline transition-colors"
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
        <div className="bg-[#FFFFFF] rounded-xl border border-hairline p-5 shadow-2xs flex flex-col justify-between">
          <div>
            <div className="pb-3 mb-3 border-b border-hairline">
              <h2 className="font-sans text-lg text-ink">Engagement Summary</h2>
              <p className="text-[11px] text-steel">Across all distributed cards</p>
            </div>

            <div className="space-y-3 pt-1">
              <div className="flex items-center justify-between text-xs py-1.5 border-b border-surface">
                <span className="text-slate">Contact Files (.vcf) Saved</span>
                <span className="font-mono font-medium text-ink">
                  {analytics.totalContactSaves}
                </span>
              </div>
              <div className="flex items-center justify-between text-xs py-1.5 border-b border-surface">
                <span className="text-slate">Card Shares via Web API</span>
                <span className="font-mono font-medium text-ink">
                  {analytics.totalShares}
                </span>
              </div>
              <div className="flex items-center justify-between text-xs py-1.5 border-b border-surface">
                <span className="text-slate">Direct Contact Link Clicks</span>
                <span className="font-mono font-medium text-ink">
                  {analytics.totalLinkClicks}
                </span>
              </div>
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-hairline bg-surface -mx-5 -mb-5 p-4 rounded-b-xl">
            <Button variant="ghost"
              onClick={() => onNavigate('analytics')}
              className="w-full py-2 px-3 text-xs font-medium text-ink bg-[#FFFFFF] border border-hairline hover:border-ink rounded-lg transition-colors cursor-pointer text-center"
            >
              Open Full Analytics
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};
