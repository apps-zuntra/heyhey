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
import type { CardRank } from '../../utils/card-ranking';

interface AnalyticsViewProps {
  employees: Employee[];
  loadAnalytics?: typeof dataStore.getAnalytics;
  loadRanking?: (timeframe: string) => Promise<CardRank[]>;
}

export const AnalyticsView: React.FC<AnalyticsViewProps> = ({ employees, loadAnalytics = dataStore.getAnalytics, loadRanking = dataStore.getCardRanking }) => {
  const [timeframe, setTimeframe] = useState<'7d' | '30d' | '90d' | 'all'>('30d');
  const [selectedEmployeeId, setSelectedEmployeeId] = useState<string>('all');
  const [analytics, setAnalytics] = useState<AnalyticsSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error,setError] = useState('');
  const [attempt,setAttempt] = useState(0);
  const [ranking, setRanking] = useState<CardRank[]>([]);

  useEffect(() => {
    let isMounted = true;
    const load = async () => {
      setLoading(true); setError('');
      try {
        const empId = selectedEmployeeId === 'all' ? undefined : selectedEmployeeId;
        const data = await loadAnalytics(timeframe, empId);
        if (isMounted) setAnalytics(data);
      } catch (err) {
        if(isMounted) setError(err instanceof Error ? err.message : 'Analytics could not be loaded.');
      } finally {
        if (isMounted) setLoading(false);
      }
    };
    load();
    return () => {
      isMounted = false;
    };
  }, [timeframe, selectedEmployeeId, attempt, loadAnalytics]);

  useEffect(() => {
    let current = true;
    if (employees.length < 2) { setRanking([]); return; }
    loadRanking(timeframe).then((rows) => { if (current) setRanking(rows); }).catch(() => { if (current) setRanking([]); });
    return () => { current = false; };
  }, [timeframe, employees.length, attempt, loadRanking]);

  const maxVal = analytics?.eventsByDate.reduce((max, cur) => Math.max(max, cur.views, cur.interactions), 1) || 1;

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-hairline">
        <div>
          <span className="text-[11px] font-mono uppercase tracking-widest text-steel">
            Performance overview
          </span>
          <h1 className="font-sans text-2xl sm:text-3xl text-ink font-normal tracking-tight mt-0.5">
            Card Interactions
          </h1>
          <p className="text-xs sm:text-sm text-slate mt-1">
            Tracking public card visits, contact imports, QR scans, and outbound clicks.
          </p>
        </div>

        {/* Date filters + card picker */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Card filter: pointless with a single card, so only offer it when there is a choice */}
          {employees.length > 1 && <div className="relative">
            <Input as="select"
              value={selectedEmployeeId}
              onChange={(e) => setSelectedEmployeeId(e.target.value)}
              className="py-1.5 px-3 text-xs bg-[#FFFFFF] border border-hairline rounded-lg text-ink focus:outline-hidden focus:border-brand-blue"
            >
              <option value="all">All cards</option>
              {employees.map((emp) => (
                <option key={emp.id} value={emp.id}>
                  {emp.full_name}
                </option>
              ))}
            </Input>
          </div>}

          {/* Timeframe selector */}
          <div className="flex items-center bg-surface border border-hairline rounded-lg p-0.5">
            {(['7d', '30d', '90d', 'all'] as const).map((tf) => (
              <Button variant="ghost"
                key={tf}
                onClick={() => setTimeframe(tf)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                  timeframe === tf
                    ? 'bg-[#FFFFFF] text-ink shadow-2xs font-semibold'
                    : 'text-slate hover:text-ink'
                }`}
              >
                {tf === '7d' ? '7 Days' : tf === '30d' ? '30 Days' : tf === '90d' ? '90 Days' : 'All Time'}
              </Button>
            ))}
          </div>
        </div>
      </div>

      {error ? <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-6 space-y-3"><p className="text-sm text-red-800">{error}</p><Button variant="secondary" onClick={() => setAttempt(n=>n+1)}>Retry analytics</Button></div> : loading || !analytics ? (
        <div className="py-16 text-center text-steel text-sm">
          Loading analytics…
        </div>
      ) : (
        <>
          {selectedEmployeeId === 'all' && ranking.length > 1 && (
            <section className="bg-[#FFFFFF] rounded-xl border border-hairline shadow-2xs p-5" aria-labelledby="best-cards-title">
              <h2 id="best-cards-title" className="text-base text-ink">Best-performing cards</h2>
              <p className="text-xs text-slate mt-1">Ranked by results: people who saved the contact or shared their details back. The percentage is results per view.</p>
              <ol className="mt-3 divide-y divide-hairline">
                {ranking.slice(0, 5).map((row, index) => {
                  const person = employees.find((employee) => employee.id === row.employee_id);
                  return (
                    <li key={row.employee_id} className="flex items-center gap-3 py-2.5 text-sm">
                      <span className="w-5 text-steel tabular-nums">{index + 1}</span>
                      <span className="flex-1 min-w-0 truncate text-ink">{person?.full_name || 'Removed card'}</span>
                      <span className="text-xs text-slate tabular-nums">{row.views} views</span>
                      <span className="text-xs text-slate tabular-nums">{row.results} results</span>
                      <span className="w-12 text-right text-xs font-medium text-ink tabular-nums">{row.rate}%</span>
                    </li>
                  );
                })}
              </ol>
            </section>
          )}

          {/* Metric Cards Grid */}
          <div className="grid grid-cols-2 xl:grid-cols-6 gap-3 sm:gap-4">
            <div className="bg-[#FFFFFF] p-4 rounded-xl border border-hairline shadow-2xs">
              <div className="flex items-center justify-between text-steel mb-1.5">
                <span className="text-[11px] font-mono uppercase tracking-wider">Total Views</span>
                <Eye size={15} />
              </div>
              <div className="font-sans text-2xl text-ink">
                {analytics.totalViews}
              </div>
              <div className="text-[10px] text-steel mt-0.5">Public card visits</div>
            </div>

            <div className="bg-[#FFFFFF] p-4 rounded-xl border border-hairline shadow-2xs">
              <div className="flex items-center justify-between text-steel mb-1.5"><span className="text-[11px] font-mono uppercase tracking-wider">Unique sessions</span><Eye size={15}/></div>
              <div className="font-sans text-2xl text-ink">{analytics.uniqueVisitors}</div>
              <div className="text-[10px] text-steel mt-0.5">Privacy-safe browser sessions</div>
            </div>

            <div className="bg-[#FFFFFF] p-4 rounded-xl border border-hairline shadow-2xs">
              <div className="flex items-center justify-between text-brand-blue mb-1.5">
                <span className="text-[11px] font-mono uppercase tracking-wider text-steel">QR Scans</span>
                <QrCode size={15} />
              </div>
              <div className="font-sans text-2xl text-ink">
                {analytics.totalQrScans}
              </div>
              <div className="text-[10px] text-steel mt-0.5">Scanned from physical/mobile</div>
            </div>

            <div className="bg-[#FFFFFF] p-4 rounded-xl border border-hairline shadow-2xs">
              <div className="flex items-center justify-between text-[#065F46] mb-1.5">
                <span className="text-[11px] font-mono uppercase tracking-wider text-steel">Contact Saves</span>
                <Download size={15} />
              </div>
              <div className="font-sans text-2xl text-ink">
                {analytics.totalContactSaves}
              </div>
              <div className={`text-[10px] mt-0.5 ${analytics.totalContactSaves > 0 ? 'text-[#2f7a45]' : 'text-steel'}`}>{analytics.totalContactSaves > 0 ? 'vCard (.vcf) downloaded' : 'No saves yet'}</div>
            </div>

            <div className="bg-[#FFFFFF] p-4 rounded-xl border border-hairline shadow-2xs">
              <div className="flex items-center justify-between text-steel mb-1.5">
                <span className="text-[11px] font-mono uppercase tracking-wider">Shares</span>
                <Share2 size={15} />
              </div>
              <div className="font-sans text-2xl text-ink">
                {analytics.totalShares}
              </div>
              <div className="text-[10px] text-steel mt-0.5">Native share & copy link</div>
            </div>

            <div className="bg-[#FFFFFF] p-4 rounded-xl border border-hairline shadow-2xs">
              <div className="flex items-center justify-between text-steel mb-1.5">
                <span className="text-[11px] font-mono uppercase tracking-wider">Link Clicks</span>
                <MousePointerClick size={15} />
              </div>
              <div className="font-sans text-2xl text-ink">
                {analytics.totalLinkClicks}
              </div>
              <div className="text-[10px] text-steel mt-0.5">Phone, email, LinkedIn, web</div>
            </div>
          </div>

          {/* Activity Over Time: Elegant Restrained Bar Timeline */}
          <div className="bg-[#FFFFFF] rounded-xl border border-hairline p-6 shadow-2xs">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between pb-4 mb-4 border-b border-hairline">
              <div>
                <h2 className="font-sans text-lg text-ink">Timeline Activity</h2>
                <p className="text-xs text-slate">
                  Distribution of page views vs active interactions over time
                </p>
              </div>

              <div className="flex items-center gap-4 text-xs font-mono">
                <div className="flex items-center gap-1.5">
                  <div className="w-2.5 h-2.5 rounded-xs bg-ink" />
                  <span className="text-slate">Views</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <div className="w-2.5 h-2.5 rounded-xs bg-brand-blue" />
                  <span className="text-slate">Interactions</span>
                </div>
              </div>
            </div>

            {/* Custom Bar Timeline */}
            <div className="pt-4">
              <div className="h-44 flex items-end gap-1.5 sm:gap-2.5 border-b border-hairline pb-1">
                {analytics.eventsByDate.map((item, idx) => {
                  const viewHeight = Math.round((item.views / maxVal) * 100);
                  const interactionHeight = Math.round((item.interactions / maxVal) * 100);

                  return (
                    <div
                      key={idx}
                      className="flex-1 flex flex-col items-center justify-end h-full group relative"
                    >
                      {/* Tooltip on hover */}
                      <div className="absolute -top-10 opacity-0 group-hover:opacity-100 transition-opacity bg-ink text-surface text-[10px] font-mono px-2 py-1 rounded whitespace-nowrap pointer-events-none z-10 shadow-xs">
                        {item.date}: {item.views} views, {item.interactions} actions
                      </div>

                      {/* Bar Pair */}
                      <div className="w-full flex items-end justify-center gap-0.5 sm:gap-1 h-full">
                        <div
                          style={{ height: `${Math.max(viewHeight, item.views > 0 ? 6 : 0)}%` }}
                          className="w-1/2 max-w-[14px] bg-ink rounded-t-xs transition-all hover:bg-charcoal"
                        />
                        <div
                          style={{ height: `${Math.max(interactionHeight, item.interactions > 0 ? 6 : 0)}%` }}
                          className="w-1/2 max-w-[14px] bg-brand-blue rounded-t-xs transition-all hover:bg-blue-pressed"
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Date labels below */}
              <div className="flex justify-between pt-2 text-[10px] font-mono text-steel">
                <span>{analytics.eventsByDate[0]?.date}</span>
                <span>{analytics.eventsByDate[Math.floor(analytics.eventsByDate.length / 2)]?.date}</span>
                <span>{analytics.eventsByDate[analytics.eventsByDate.length - 1]?.date}</span>
              </div>
            </div>
          </div>

          {/* Event Breakdown Table */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Interaction Channels */}
            <div className="bg-[#FFFFFF] rounded-xl border border-hairline p-5 shadow-2xs">
              <h3 className="font-sans text-base text-ink mb-3 pb-2 border-b border-hairline">
                Contact Actions Breakdown
              </h3>
              <div className="space-y-3">
                {[
                  { label: 'Save Contact (.vcf downloads)', count: analytics.eventsByType.save_contact, color: 'bg-[#5DB872]' },
                  { label: 'QR Scans', count: analytics.eventsByType.qr_scan, color: 'bg-brand-blue' },
                  { label: 'LinkedIn Outbound Clicks', count: analytics.eventsByType.linkedin_click, color: 'bg-ink' },
                  { label: 'Email Initiations', count: analytics.eventsByType.email_click, color: 'bg-steel' },
                  { label: 'Phone Calls Placed', count: analytics.eventsByType.phone_click, color: 'bg-slate' },
                  { label: 'Website Visits', count: analytics.eventsByType.website_click, color: 'bg-[#D97706]' },
                  { label: 'Native Card Shares', count: analytics.eventsByType.share, color: 'bg-charcoal' },
                ].map((item, i) => (
                  <div key={i} className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2 text-charcoal">
                      <div className={`w-2 h-2 rounded-full ${item.color}`} />
                      <span>{item.label}</span>
                    </div>
                    <span className="font-mono font-medium text-ink">
                      {item.count}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Performance Insights */}
            <div className="bg-[#FFFFFF] rounded-xl border border-hairline p-5 shadow-2xs flex flex-col justify-between">
              <div>
                <h3 className="font-sans text-base text-ink mb-3 pb-2 border-b border-hairline">
                  Conversion Efficiency
                </h3>
                <div className="space-y-4 pt-1">
                  <div>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-slate">Contact Save Rate</span>
                      <span className="font-mono font-medium text-ink">
                        {analytics.totalViews > 0
                          ? ((analytics.totalContactSaves / analytics.totalViews) * 100).toFixed(1)
                          : '0.0'}
                        %
                      </span>
                    </div>
                    <div className="w-full bg-surface border border-hairline rounded-full h-2 overflow-hidden">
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
                      <span className="text-slate">Direct Link Engagement</span>
                      <span className="font-mono font-medium text-ink">
                        {analytics.totalViews > 0
                          ? ((analytics.totalLinkClicks / analytics.totalViews) * 100).toFixed(1)
                          : '0.0'}
                        %
                      </span>
                    </div>
                    <div className="w-full bg-surface border border-hairline rounded-full h-2 overflow-hidden">
                      <div
                        style={{
                          width: `${Math.min(
                            100,
                            analytics.totalViews > 0
                              ? (analytics.totalLinkClicks / analytics.totalViews) * 100
                              : 0
                          )}%`,
                        }}
                        className="bg-brand-blue h-full"
                      />
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between text-xs mb-1"><span className="text-slate">Contact Exchange Rate</span><span className="font-mono font-medium text-ink">{analytics.totalViews > 0 ? ((analytics.totalContactExchanges / analytics.totalViews) * 100).toFixed(1) : '0.0'}%</span></div>
                    <div className="w-full bg-surface border border-hairline rounded-full h-2 overflow-hidden"><div style={{width:`${Math.min(100,analytics.totalViews > 0 ? analytics.totalContactExchanges / analytics.totalViews * 100 : 0)}%`}} className="bg-ink h-full"/></div>
                  </div>
                </div>
              </div>

              <div className="mt-6 pt-3 border-t border-hairline text-[11px] text-steel">
                Attribution stores a random session identifier, coarse device class, and source domain—never a full referrer URL or browser fingerprint.
              </div>
            </div>
          </div>
          <div className="grid md:grid-cols-2 gap-6">
            {[['Traffic sources', analytics.sourceBreakdown], ['Device classes', analytics.deviceBreakdown]].map(([label, values]) => <section key={label as string} className="card"><h3 className="text-base text-ink mb-3">{label as string}</h3><div className="space-y-2">{Object.entries(values as Record<string,number>).sort((a,b)=>b[1]-a[1]).slice(0,8).map(([name,count])=><div key={name} className="flex justify-between text-xs"><span className="truncate text-slate">{name}</span><span className="font-mono text-ink">{count}</span></div>)}{Object.keys(values as object).length===0&&<p className="text-xs text-slate">No attributed visits in this range.</p>}</div></section>)}
          </div>
        </>
      )}
    </div>
  );
};
