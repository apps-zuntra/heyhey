import React, { useState, useEffect } from 'react';
import { 
  Eye, 
  QrCode, 
  Download, 
  Share2, 
  MousePointerClick
} from 'lucide-react';
import { AnalyticsSummary, Employee } from '../../types';
import { dataStore } from '../../lib/store';
import Button from '../common/Button';
import Input from '../common/Input';

interface AnalyticsViewProps {
  employees: Employee[];
}

export const AnalyticsView: React.FC<AnalyticsViewProps> = ({ employees }) => {
  const [timeframe, setTimeframe] = useState<'7d' | '30d' | '90d' | 'all'>('30d');
  const [selectedEmployeeId, setSelectedEmployeeId] = useState<string>('all');
  const [analytics, setAnalytics] = useState<AnalyticsSummary | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;
    const load = async () => {
      setLoading(true);
      try {
        const empId = selectedEmployeeId === 'all' ? undefined : selectedEmployeeId;
        const data = await dataStore.getAnalytics(timeframe, empId);
        if (isMounted) setAnalytics(data);
      } catch (err) {
        console.error('Failed to load analytics:', err);
      } finally {
        if (isMounted) setLoading(false);
      }
    };
    load();
    return () => {
      isMounted = false;
    };
  }, [timeframe, selectedEmployeeId]);

  const maxVal = analytics?.eventsByDate.reduce((max, cur) => Math.max(max, cur.views, cur.interactions), 1) || 1;

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-[#E6DFD8]">
        <div>
          <span className="text-[11px] font-mono uppercase tracking-widest text-[#8E8B82]">
            Telemetry & Telemetry
          </span>
          <h1 className="font-serif text-2xl sm:text-3xl text-[#141413] font-normal tracking-tight mt-0.5">
            Card Interactions
          </h1>
          <p className="text-xs sm:text-sm text-[#6C6A64] mt-1">
            Tracking public card visits, contact imports, QR scans, and outbound clicks.
          </p>
        </div>

        {/* Date Filters + Employee Picker */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Employee filter */}
          <div className="relative">
            <Input as="select"
              value={selectedEmployeeId}
              onChange={(e) => setSelectedEmployeeId(e.target.value)}
              className="py-1.5 px-3 text-xs bg-[#FFFFFF] border border-[#E6DFD8] rounded-lg text-[#141413] focus:outline-hidden focus:border-[#CC785C]"
            >
              <option value="all">All Employees</option>
              {employees.map((emp) => (
                <option key={emp.id} value={emp.id}>
                  {emp.full_name}
                </option>
              ))}
            </Input>
          </div>

          {/* Timeframe selector */}
          <div className="flex items-center bg-[#FAF9F5] border border-[#E6DFD8] rounded-lg p-0.5">
            {(['7d', '30d', '90d', 'all'] as const).map((tf) => (
              <Button
                key={tf}
                onClick={() => setTimeframe(tf)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                  timeframe === tf
                    ? 'bg-[#FFFFFF] text-[#141413] shadow-2xs font-semibold'
                    : 'text-[#6C6A64] hover:text-[#141413]'
                }`}
              >
                {tf === '7d' ? '7 Days' : tf === '30d' ? '30 Days' : tf === '90d' ? '90 Days' : 'All Time'}
              </Button>
            ))}
          </div>
        </div>
      </div>

      {loading || !analytics ? (
        <div className="py-16 text-center text-[#8E8B82] text-sm">
          Loading telemetry data...
        </div>
      ) : (
        <>
          {/* Metric Cards Grid */}
          <div className="grid grid-cols-2 md:grid-cols-5 gap-3 sm:gap-4">
            <div className="bg-[#FFFFFF] p-4 rounded-xl border border-[#E6DFD8] shadow-2xs">
              <div className="flex items-center justify-between text-[#8E8B82] mb-1.5">
                <span className="text-[11px] font-mono uppercase tracking-wider">Total Views</span>
                <Eye size={15} />
              </div>
              <div className="font-serif text-2xl text-[#141413]">
                {analytics.totalViews}
              </div>
              <div className="text-[10px] text-[#8E8B82] mt-0.5">Public card visits</div>
            </div>

            <div className="bg-[#FFFFFF] p-4 rounded-xl border border-[#E6DFD8] shadow-2xs">
              <div className="flex items-center justify-between text-[#CC785C] mb-1.5">
                <span className="text-[11px] font-mono uppercase tracking-wider text-[#8E8B82]">QR Scans</span>
                <QrCode size={15} />
              </div>
              <div className="font-serif text-2xl text-[#141413]">
                {analytics.totalQrScans}
              </div>
              <div className="text-[10px] text-[#8E8B82] mt-0.5">Scanned from physical/mobile</div>
            </div>

            <div className="bg-[#FFFFFF] p-4 rounded-xl border border-[#E6DFD8] shadow-2xs">
              <div className="flex items-center justify-between text-[#065F46] mb-1.5">
                <span className="text-[11px] font-mono uppercase tracking-wider text-[#8E8B82]">Contact Saves</span>
                <Download size={15} />
              </div>
              <div className="font-serif text-2xl text-[#141413]">
                {analytics.totalContactSaves}
              </div>
              <div className="text-[10px] text-[#5DB872] mt-0.5">vCard (.vcf) downloaded</div>
            </div>

            <div className="bg-[#FFFFFF] p-4 rounded-xl border border-[#E6DFD8] shadow-2xs">
              <div className="flex items-center justify-between text-[#8E8B82] mb-1.5">
                <span className="text-[11px] font-mono uppercase tracking-wider">Shares</span>
                <Share2 size={15} />
              </div>
              <div className="font-serif text-2xl text-[#141413]">
                {analytics.totalShares}
              </div>
              <div className="text-[10px] text-[#8E8B82] mt-0.5">Native share & copy link</div>
            </div>

            <div className="col-span-2 md:col-span-1 bg-[#FFFFFF] p-4 rounded-xl border border-[#E6DFD8] shadow-2xs">
              <div className="flex items-center justify-between text-[#8E8B82] mb-1.5">
                <span className="text-[11px] font-mono uppercase tracking-wider">Link Clicks</span>
                <MousePointerClick size={15} />
              </div>
              <div className="font-serif text-2xl text-[#141413]">
                {analytics.totalLinkClicks}
              </div>
              <div className="text-[10px] text-[#8E8B82] mt-0.5">Phone, email, LinkedIn, web</div>
            </div>
          </div>

          {/* Activity Over Time: Elegant Restrained Bar Timeline */}
          <div className="bg-[#FFFFFF] rounded-xl border border-[#E6DFD8] p-6 shadow-2xs">
            <div className="flex items-center justify-between pb-4 mb-4 border-b border-[#E6DFD8]">
              <div>
                <h2 className="font-serif text-lg text-[#141413]">Timeline Activity</h2>
                <p className="text-xs text-[#6C6A64]">
                  Distribution of page views vs active interactions over time
                </p>
              </div>

              <div className="flex items-center gap-4 text-xs font-mono">
                <div className="flex items-center gap-1.5">
                  <div className="w-2.5 h-2.5 rounded-xs bg-[#141413]" />
                  <span className="text-[#6C6A64]">Views</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <div className="w-2.5 h-2.5 rounded-xs bg-[#CC785C]" />
                  <span className="text-[#6C6A64]">Interactions</span>
                </div>
              </div>
            </div>

            {/* Custom Bar Timeline */}
            <div className="pt-4">
              <div className="h-44 flex items-end gap-1.5 sm:gap-2.5 border-b border-[#E6DFD8] pb-1">
                {analytics.eventsByDate.map((item, idx) => {
                  const viewHeight = Math.round((item.views / maxVal) * 100);
                  const interactionHeight = Math.round((item.interactions / maxVal) * 100);

                  return (
                    <div
                      key={idx}
                      className="flex-1 flex flex-col items-center justify-end h-full group relative"
                    >
                      {/* Tooltip on hover */}
                      <div className="absolute -top-10 opacity-0 group-hover:opacity-100 transition-opacity bg-[#141413] text-[#FAF9F5] text-[10px] font-mono px-2 py-1 rounded whitespace-nowrap pointer-events-none z-10 shadow-xs">
                        {item.date}: {item.views} views, {item.interactions} actions
                      </div>

                      {/* Bar Pair */}
                      <div className="w-full flex items-end justify-center gap-0.5 sm:gap-1 h-full">
                        <div
                          style={{ height: `${Math.max(viewHeight, item.views > 0 ? 6 : 0)}%` }}
                          className="w-1/2 max-w-[14px] bg-[#141413] rounded-t-xs transition-all hover:bg-[#3D3D3A]"
                        />
                        <div
                          style={{ height: `${Math.max(interactionHeight, item.interactions > 0 ? 6 : 0)}%` }}
                          className="w-1/2 max-w-[14px] bg-[#CC785C] rounded-t-xs transition-all hover:bg-[#A9583E]"
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Date labels below */}
              <div className="flex justify-between pt-2 text-[10px] font-mono text-[#8E8B82]">
                <span>{analytics.eventsByDate[0]?.date}</span>
                <span>{analytics.eventsByDate[Math.floor(analytics.eventsByDate.length / 2)]?.date}</span>
                <span>{analytics.eventsByDate[analytics.eventsByDate.length - 1]?.date}</span>
              </div>
            </div>
          </div>

          {/* Event Breakdown Table */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Interaction Channels */}
            <div className="bg-[#FFFFFF] rounded-xl border border-[#E6DFD8] p-5 shadow-2xs">
              <h3 className="font-serif text-base text-[#141413] mb-3 pb-2 border-b border-[#E6DFD8]">
                Contact Actions Breakdown
              </h3>
              <div className="space-y-3">
                {[
                  { label: 'Save Contact (.vcf downloads)', count: analytics.eventsByType.save_contact, color: 'bg-[#5DB872]' },
                  { label: 'QR Scans', count: analytics.eventsByType.qr_scan, color: 'bg-[#CC785C]' },
                  { label: 'LinkedIn Outbound Clicks', count: analytics.eventsByType.linkedin_click, color: 'bg-[#141413]' },
                  { label: 'Email Initiations', count: analytics.eventsByType.email_click, color: 'bg-[#8E8B82]' },
                  { label: 'Phone Calls Placed', count: analytics.eventsByType.phone_click, color: 'bg-[#6C6A64]' },
                  { label: 'Website Visits', count: analytics.eventsByType.website_click, color: 'bg-[#D97706]' },
                  { label: 'Native Card Shares', count: analytics.eventsByType.share, color: 'bg-[#3D3D3A]' },
                ].map((item, i) => (
                  <div key={i} className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2 text-[#3D3D3A]">
                      <div className={`w-2 h-2 rounded-full ${item.color}`} />
                      <span>{item.label}</span>
                    </div>
                    <span className="font-mono font-medium text-[#141413]">
                      {item.count}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Performance Insights */}
            <div className="bg-[#FFFFFF] rounded-xl border border-[#E6DFD8] p-5 shadow-2xs flex flex-col justify-between">
              <div>
                <h3 className="font-serif text-base text-[#141413] mb-3 pb-2 border-b border-[#E6DFD8]">
                  Conversion Efficiency
                </h3>
                <div className="space-y-4 pt-1">
                  <div>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-[#6C6A64]">Contact Save Rate</span>
                      <span className="font-mono font-medium text-[#141413]">
                        {analytics.totalViews > 0
                          ? ((analytics.totalContactSaves / analytics.totalViews) * 100).toFixed(1)
                          : '0.0'}
                        %
                      </span>
                    </div>
                    <div className="w-full bg-[#FAF9F5] border border-[#E6DFD8] rounded-full h-2 overflow-hidden">
                      <div
                        style={{
                          width: `${Math.min(
                            100,
                            analytics.totalViews > 0
                              ? (analytics.totalContactSaves / analytics.totalViews) * 100
                              : 0
                          )}%`,
                        }}
                        className="bg-[#5DB872] h-full"
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-[#6C6A64]">Direct Link Engagement</span>
                      <span className="font-mono font-medium text-[#141413]">
                        {analytics.totalViews > 0
                          ? ((analytics.totalLinkClicks / analytics.totalViews) * 100).toFixed(1)
                          : '0.0'}
                        %
                      </span>
                    </div>
                    <div className="w-full bg-[#FAF9F5] border border-[#E6DFD8] rounded-full h-2 overflow-hidden">
                      <div
                        style={{
                          width: `${Math.min(
                            100,
                            analytics.totalViews > 0
                              ? (analytics.totalLinkClicks / analytics.totalViews) * 100
                              : 0
                          )}%`,
                        }}
                        className="bg-[#CC785C] h-full"
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-6 pt-3 border-t border-[#E6DFD8] text-[11px] text-[#8E8B82]">
                Events are recorded in compliance with privacy guidelines. No cookies or personal identifiers are stored.
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
