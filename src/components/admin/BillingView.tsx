import React, { useState } from 'react';
import {
  Check,
  FileText,
  Download
} from 'lucide-react';
import { Organization, PlanTier } from '../../types';
import { dataStore } from '../../lib/store';
import Button from '../common/Button';

interface BillingViewProps {
  currentOrg: Organization;
  employeeCount: number;
  onRefresh: () => void;
}

export const BillingView: React.FC<BillingViewProps> = ({
  currentOrg,
  employeeCount,
  onRefresh
}) => {
  const [updating, setUpdating] = useState(false);
  const [billingError, setBillingError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const planLimit = currentOrg.plan_tier === 'enterprise' ? 100 : currentOrg.plan_tier === 'pro' ? 50 : 10;
  const usagePercent = Math.min(100, Math.round((employeeCount / planLimit) * 100));

  const handlePlanChange = async (tier: PlanTier) => {
    if (tier === currentOrg.plan_tier) return;
    setUpdating(true);
    setSuccessMsg(null);
    try {
      await dataStore.updateOrganization(currentOrg.id, {
        plan_tier: tier,
        card_limit: tier === 'enterprise' ? 100 : tier === 'pro' ? 50 : 10
      });
      setSuccessMsg(`Successfully updated workspace plan to ${tier.toUpperCase()}!`);
      onRefresh();
      setTimeout(() => setSuccessMsg(null), 3000);
    } catch (err: unknown) {
      setBillingError((err as Error)?.message || 'Failed to update subscription');
    } finally {
      setUpdating(false);
    }
  };

  const plans = [
    {
      id: 'starter' as PlanTier,
      name: 'Starter',
      price: '$0',
      period: 'forever free',
      description: 'Ideal for individuals, freelance creators, and testing single passes.',
      features: [
        '1 Workspace',
        'Up to 10 Active Cards / Passes',
        'Standard Themes (Light & Dark)',
        'Basic Lead Capture',
        '7-Day Analytics History'
      ],
      badge: 'Free Tier'
    },
    {
      id: 'pro' as PlanTier,
      name: 'Professional',
      price: '$29',
      period: 'per month',
      description: 'Built for growing teams, boutique agencies, and conference organisers.',
      features: [
        'Up to 5 Workspaces',
        'Up to 50 Active Cards / Passes',
        'All 8 Curated Luxury Themes',
        'Full Inbound Lead CRM & CSV Export',
        '90-Day Analytics Telemetry',
        'Team Member Invitations (RBAC)'
      ],
      badge: 'Most Popular',
      recommended: true
    },
    {
      id: 'enterprise' as PlanTier,
      name: 'Enterprise',
      price: '$99',
      period: 'per month',
      description: 'Dedicated infrastructure for large enterprises and multi-brand operators.',
      features: [
        'Unlimited Workspaces',
        'Unlimited Cards & Showcase Listings',
        'Custom Domain & Custom Theme Tokens',
        'Dedicated SLA & 99.9% Uptime',
        'Lifetime Analytics & Real-Time Webhooks',
        'Unlimited Team Seats & Audit Logs'
      ],
      badge: 'Maximum Scale'
    }
  ];

  const invoices: { id: string; date: string; amount: string; status: string }[] = [];

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Header */}
      <div className="border-b border-hairline pb-6">
        <div className="flex items-center gap-2 mb-1">
          <span className="px-2 py-0.5 rounded text-[10px] font-mono uppercase bg-surface border border-hairline text-steel font-semibold">
            Subscription & Licensing
          </span>
          <span className="text-[11px] font-mono text-slate">
            Workspace: <strong className="text-ink">{currentOrg.name}</strong>
          </span>
        </div>
        <h1 className="font-sans text-2xl lg:text-3xl text-ink tracking-tight">
          Billing & Workspace Plan
        </h1>
        <p className="text-xs sm:text-sm text-slate mt-1">
          Manage your subscription tier, track card seat limits, and view past billing receipts.
        </p>
      </div>

      {billingError && <p role="alert" className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">{billingError}</p>}
      {successMsg && (
        <div className="p-4 bg-[#F0FDF4] border border-[#86EFAC] rounded-2xl text-xs text-[#15803D] flex items-center gap-2 shadow-2xs">
          <Check size={16} />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Plan Usage & Seat Meter Card */}
      <div className="p-6 rounded-3xl bg-white border border-hairline shadow-2xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="text-xs font-mono uppercase tracking-wider text-steel">
              Current Plan & Capacity
            </div>
            <div className="flex items-center gap-2 mt-1">
              <span className="font-sans text-2xl font-semibold text-ink capitalize">
                {currentOrg.plan_tier || 'Starter'} Plan
              </span>
              <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded-full bg-ink text-surface font-bold">
                Active
              </span>
            </div>
          </div>

          <div className="text-right">
            <span className="text-xs text-slate">Card Limit Usage:</span>
            <div className="font-mono text-sm font-semibold text-ink">
              {employeeCount} / {currentOrg.plan_tier === 'enterprise' ? 'Unlimited' : planLimit} Cards Active
            </div>
          </div>
        </div>

        {/* Progress Bar */}
        <div>
          <div className="w-full bg-surface border border-hairline h-3 rounded-full overflow-hidden p-0.5">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                usagePercent > 90 ? 'bg-[#DC2626]' : usagePercent > 70 ? 'bg-[#D97706]' : 'bg-brand-blue'
              }`}
              style={{ width: `${Math.max(5, usagePercent)}%` }}
            />
          </div>
          <div className="flex items-center justify-between text-[11px] text-steel font-mono mt-1.5">
            <span>{usagePercent}% utilized</span>
            <span>{Math.max(0, planLimit - employeeCount)} seats remaining</span>
          </div>
        </div>
      </div>

      {/* Pricing Tiers Grid */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-sans text-lg text-ink">
            Choose Workspace Tier
          </h2>
          <span className="text-xs text-slate">
            Instant activation • Cancel anytime
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {plans.map((p) => {
            const isCurrent = (currentOrg.plan_tier || 'starter') === p.id;
            return (
              <div
                key={p.id}
                className={`p-6 rounded-3xl border flex flex-col justify-between transition-all relative ${
                  isCurrent
                    ? 'border-ink bg-surface shadow-md ring-2 ring-ink/10'
                    : p.recommended
                    ? 'border-brand-blue bg-surface-pricing-featured shadow-sm'
                    : 'border-hairline bg-white hover:border-brand-blue/40'
                }`}
              >
                {p.recommended && !isCurrent && (
                  <div className="absolute -top-3 left-6 px-2.5 py-0.5 bg-brand-blue text-surface text-[10px] font-mono uppercase font-bold rounded-full shadow-xs">
                    Recommended
                  </div>
                )}
                {isCurrent && (
                  <div className="absolute -top-3 left-6 px-2.5 py-0.5 bg-ink text-surface text-[10px] font-mono uppercase font-bold rounded-full shadow-xs">
                    Current Plan
                  </div>
                )}

                <div className="space-y-4">
                  <div>
                    <span className="text-xs font-mono uppercase tracking-wider text-steel block">
                      {p.badge}
                    </span>
                    <h3 className="font-sans text-xl text-ink font-medium mt-1">
                      {p.name}
                    </h3>
                    <p className="text-xs text-slate mt-1 leading-snug">
                      {p.description}
                    </p>
                  </div>

                  <div className="flex items-baseline gap-1 py-2 border-y border-hairline">
                    <span className="font-sans text-3xl font-semibold text-ink">
                      {p.price}
                    </span>
                    <span className="text-xs text-steel font-mono">
                      /{p.period}
                    </span>
                  </div>

                  <ul className="space-y-2 text-xs text-charcoal">
                    {p.features.map((feat, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <Check size={14} className="text-brand-blue shrink-0 mt-0.5" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="pt-6 mt-6 border-t border-hairline">
                  <Button variant="ghost"
                    type="button"
                    disabled={updating || isCurrent}
                    onClick={() => handlePlanChange(p.id)}
                    className={`w-full py-2.5 px-4 rounded-xl text-xs font-semibold uppercase tracking-wider transition-all cursor-pointer ${
                      isCurrent
                        ? 'bg-hairline text-slate cursor-default'
                        : p.recommended
                        ? 'bg-ink text-surface hover:bg-charcoal shadow-xs'
                        : 'bg-white border border-hairline text-ink hover:border-ink'
                    }`}
                  >
                    {isCurrent ? 'Current Plan' : updating ? 'Updating...' : `Select ${p.name}`}
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Invoice Receipts Table */}
      <div className="bg-white border border-hairline rounded-3xl overflow-hidden shadow-2xs">
        <div className="p-4 sm:px-6 border-b border-hairline bg-surface flex items-center justify-between">
          <div className="flex items-center gap-2">
            <FileText size={16} className="text-brand-blue" />
            <h3 className="font-sans text-sm font-semibold text-ink">
              Billing History & Invoices
            </h3>
          </div>
          <span className="text-[11px] font-mono text-steel">
            Auto-generated Receipts
          </span>
        </div>

        <div className="divide-y divide-hairline">
          {invoices.length === 0 && <p className="text-sm text-steel p-4">No invoices available.</p>}
          {invoices.map((inv) => (
            <div key={inv.id} className="p-4 sm:px-6 flex items-center justify-between text-xs hover:bg-surface/70 transition-colors">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-surface border border-hairline flex items-center justify-center text-steel">
                  <FileText size={14} />
                </div>
                <div>
                  <div className="font-mono font-semibold text-ink">{inv.id}</div>
                  <div className="text-[11px] text-steel">{inv.date}</div>
                </div>
              </div>

              <div className="flex items-center gap-4">
                <span className="font-mono font-semibold text-ink">{inv.amount}</span>
                <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase bg-[#F0FDF4] text-[#15803D] border border-[#86EFAC]">
                  {inv.status}
                </span>
                <Button variant="ghost"
                  type="button"
                  disabled title="Receipt download is unavailable"
                  className="p-1.5 rounded-lg text-steel hover:text-ink hover:bg-surface transition-colors cursor-pointer"
                >
                  <Download size={14} />
                </Button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
