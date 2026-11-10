import { useEffect, useState } from 'react';
import { Check, CreditCard, Layers, Loader2 } from 'lucide-react';
import type { BillingSummary, Organization } from '../../types';
import { dataStore } from '../../lib/store';
import { errorMessage } from '../../lib/errors';
import Button from '../common/Button';
interface Props { currentOrg: Organization; employeeCount: number; onRefresh: () => void; }
export function BillingView({ currentOrg, employeeCount }: Props) {
  const limit = currentOrg.card_limit;
  const [summary, setSummary] = useState<BillingSummary | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState('');
  useEffect(() => { let active = true; setError(''); void dataStore.getBillingSummary(currentOrg.id).then(value => { if (active) setSummary(value); }).catch(reason => { if (active) setError(errorMessage(reason)); }); return () => { active = false; }; }, [currentOrg.id]);
  const redirect = async (kind: 'portal' | 'pro-month' | 'pro-year' | 'team-month' | 'team-year') => {
    setBusy(kind); setError('');
    try {
      const url = kind === 'portal' ? await dataStore.createBillingPortal(currentOrg.id) : await dataStore.createCheckout(currentOrg.id, kind.startsWith('team') ? 'team' : 'pro', kind.endsWith('year') ? 'year' : 'month');
      window.location.assign(url);
    } catch (reason) { setError(errorMessage(reason)); setBusy(''); }
  };
  const plan = summary?.plan || currentOrg.plan_tier || 'starter';
  return <div className="space-y-6 max-w-5xl">
    <header><p className="eyebrow">Workspace administration</p><h1 className="text-3xl mt-2">Plan & usage</h1><p className="text-sm text-slate mt-2">Transparent subscriptions for {currentOrg.name}. Changes and cancellation are handled through Stripe's secure portal.</p></header>
    {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">{error}</p>}
    <div className="grid sm:grid-cols-2 gap-4"><section className="card"><CreditCard size={22} className="text-brand-blue"/><p className="text-xs text-slate mt-5">Workspace plan</p><h2 className="text-3xl mt-2 capitalize">{plan}</h2><p className="text-xs text-slate mt-3">Status: <span className="capitalize">{summary?.status || 'loading'}</span>{summary?.cancel_at_period_end ? ' · Cancels at period end' : ''}</p>{summary?.configured && <Button variant="secondary" className="mt-5" disabled={Boolean(busy)} onClick={() => void redirect('portal')}>{busy === 'portal' && <Loader2 size={15} className="animate-spin"/>}Manage or cancel</Button>}</section><section className="card"><Layers size={22} className="text-brand-blue"/><p className="text-xs text-slate mt-5">Cards in this workspace</p><h2 className="text-3xl mt-2">{employeeCount}{typeof limit === 'number' && <span className="text-base text-slate"> / {limit}</span>}</h2>{typeof limit === 'number' && limit > 0 && <progress aria-label="Card limit usage" className="w-full mt-4 accent-brand-blue" max={limit} value={Math.min(employeeCount, limit)}/>}</section></div>
    <div className="grid md:grid-cols-2 gap-4">
      <section className="card space-y-4"><div><p className="eyebrow">Solo Pro</p><h2 className="text-2xl mt-2">$4.99 <span className="text-sm text-slate">/ month</span></h2></div><ul className="space-y-2 text-sm text-slate"><li className="flex gap-2"><Check size={16}/>Unlimited cards</li><li className="flex gap-2"><Check size={16}/>Custom links and portfolio cards</li><li className="flex gap-2"><Check size={16}/>Contact pipeline and exports</li></ul><div className="flex flex-wrap gap-2"><Button disabled={Boolean(busy)} onClick={() => void redirect('pro-month')}>Choose monthly</Button><Button variant="secondary" disabled={Boolean(busy)} onClick={() => void redirect('pro-year')}>$49 yearly</Button></div></section>
      <section className="card space-y-4"><div><p className="eyebrow">Team & Studio</p><h2 className="text-2xl mt-2">$12.99 <span className="text-sm text-slate">/ month</span></h2></div><ul className="space-y-2 text-sm text-slate"><li className="flex gap-2"><Check size={16}/>Up to 10 active member cards</li><li className="flex gap-2"><Check size={16}/>Invitations and role controls</li><li className="flex gap-2"><Check size={16}/>Central brand management</li></ul><div className="flex flex-wrap gap-2"><Button disabled={Boolean(busy)} onClick={() => void redirect('team-month')}>Choose monthly</Button><Button variant="secondary" disabled={Boolean(busy)} onClick={() => void redirect('team-year')}>$129 yearly</Button></div></section>
    </div>
    {!summary?.configured && <p className="rounded-xl border border-hairline bg-surface-yellow p-4 text-sm text-slate">Checkout becomes available after the Stripe test keys, prices, webhook, and Edge Functions are configured for this deployment. No payment details are collected by HeyHeyy itself.</p>}
  </div>;
}
