import React, { useCallback, useEffect, useState } from 'react';
import { Check, Copy, KeyRound, Plug, Plus, Send, Trash2 } from 'lucide-react';
import { dataStore } from '../../lib/store';
import { errorMessage } from '../../lib/errors';
import type { Webhook, WebhookDelivery } from '../../types';
import Button from '../common/Button';
import Input from '../common/Input';

interface Props {
  canManage: boolean;
}

const SAMPLE_PAYLOAD = `{
  "event": "lead.created",
  "created_at": "2026-11-04T10:15:00Z",
  "lead_id": 123,
  "contact": { "name": "Cal Rivera", "email": "cal@example.com", "phone": "+351 900 000 000", "company": "Acme", "note": "Met at the booth" },
  "answers": { "Budget": "10-50k" },
  "hidden": { "Source": "Web Summit" },
  "campaign": { "id": "…", "name": "Web Summit 2026" },
  "card": { "id": "…", "name": "Ann Lee", "slug": "ann-lee" }
}`;

const VERIFY_SNIPPET = `// Node.js: confirm the request really came from HeyHeyy
import { createHmac, timingSafeEqual } from 'node:crypto';

function isValid(rawBody, headers, secret) {
  const expected = 'sha256=' + createHmac('sha256', secret)
    .update(headers['x-heyheyy-timestamp'] + '.' + rawBody)
    .digest('hex');
  const got = headers['x-heyheyy-signature'] || '';
  return got.length === expected.length && timingSafeEqual(Buffer.from(got), Buffer.from(expected));
}`;

const statusLabel = (hook: Webhook) => {
  if (!hook.is_active) return { text: 'Paused', tone: 'bg-amber-50 text-amber-900 border-amber-200' };
  if (hook.last_status === null) return { text: 'No deliveries yet', tone: 'bg-surface text-slate border-hairline' };
  if (hook.last_status >= 200 && hook.last_status < 300) return { text: 'Working', tone: 'bg-emerald-50 text-emerald-800 border-emerald-200' };
  return { text: 'Failing', tone: 'bg-red-50 text-red-800 border-red-200' };
};

export const IntegrationsView: React.FC<Props> = ({ canManage }) => {
  const [hooks, setHooks] = useState<Webhook[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [name, setName] = useState('');
  const [url, setUrl] = useState('');
  const [saving, setSaving] = useState(false);
  const [secret, setSecret] = useState<{ name: string; value: string } | null>(null);
  const [copied, setCopied] = useState(false);
  const [openId, setOpenId] = useState('');
  const [deliveries, setDeliveries] = useState<WebhookDelivery[]>([]);
  const [notice, setNotice] = useState('');

  const load = useCallback(async () => {
    if (!canManage) { setLoading(false); return; }
    try { setHooks(await dataStore.getWebhooks()); setError(''); }
    catch (err) { setError(errorMessage(err)); }
    finally { setLoading(false); }
  }, [canManage]);
  useEffect(() => { void load(); }, [load]);

  const loadDeliveries = async (id: string) => {
    try { setDeliveries(await dataStore.getWebhookDeliveries(id)); } catch (err) { setError(errorMessage(err)); }
  };

  const guarded = async (action: () => Promise<void>) => {
    setError(''); setNotice('');
    try { await action(); } catch (err) { setError(errorMessage(err)); }
  };

  const add = () => guarded(async () => {
    setSaving(true);
    try {
      const result = await dataStore.saveWebhook({ name: name.trim(), url: url.trim() });
      if (result.secret) setSecret({ name: name.trim(), value: result.secret });
      setName(''); setUrl('');
      await load();
    } finally { setSaving(false); }
  });

  const copy = async (text: string) => {
    try { await navigator.clipboard.writeText(text); setCopied(true); setTimeout(() => setCopied(false), 2000); }
    catch { setError('Could not copy. Select the text and copy it by hand.'); }
  };

  if (!canManage) {
    return (
      <div className="space-y-4">
        <h1 className="font-sans text-2xl sm:text-3xl text-ink font-normal tracking-tight">Integrations</h1>
        <p className="text-sm text-slate">Only owners and admins can manage integrations.</p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="pb-4 border-b border-hairline">
        <span className="text-[11px] font-mono uppercase tracking-widest text-brand-blue">Connect your tools</span>
        <h1 className="font-sans text-2xl sm:text-3xl text-ink font-normal tracking-tight mt-0.5">Integrations</h1>
        <p className="text-sm text-slate mt-1 max-w-2xl">Send every new contact to the tools you already use. Add a webhook address and each contact is posted to it within moments, with its campaign, custom answers and hidden fields. It works with Zapier, Make, n8n and any CRM that accepts webhooks.</p>
      </div>

      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      {notice && <p role="status" className="text-sm text-emerald-800">{notice}</p>}

      {secret && (
        <section className="rounded-2xl border border-amber-300 bg-amber-50 p-4 sm:p-5" aria-live="polite">
          <h2 className="text-base text-ink flex items-center gap-2"><KeyRound size={16} /> Signing secret for “{secret.name}”</h2>
          <p className="text-xs text-slate mt-1">Copy it now. For your security it is not shown again. You only need it if the receiver should verify that requests really come from HeyHeyy.</p>
          <div className="mt-3 flex flex-col sm:flex-row gap-2">
            <code className="flex-1 min-w-0 break-all rounded-lg bg-white border border-hairline px-3 py-2 text-xs">{secret.value}</code>
            <Button variant="secondary" onClick={() => void copy(secret.value)} className="inline-flex items-center gap-1.5 text-xs">{copied ? <Check size={14} /> : <Copy size={14} />} {copied ? 'Copied' : 'Copy'}</Button>
            <Button variant="ghost" onClick={() => setSecret(null)} className="text-xs">Done</Button>
          </div>
        </section>
      )}

      <section className="rounded-2xl border border-hairline bg-white p-4 sm:p-5">
        <h2 className="text-lg text-ink flex items-center gap-2"><Plug size={17} /> Webhooks</h2>
        {loading && <p className="text-sm text-slate mt-3">Loading...</p>}
        {!loading && hooks.length === 0 && <p className="text-sm text-slate mt-3">No webhooks yet. Add one below.</p>}
        <ul className="mt-3 space-y-3">
          {hooks.map((hook) => {
            const state = statusLabel(hook);
            return (
              <li key={hook.id} className="rounded-xl border border-hairline p-3.5">
                <div className="flex flex-wrap items-center gap-2">
                  <strong className="text-sm font-medium text-ink">{hook.name}</strong>
                  <span className={`text-[11px] px-2 py-0.5 rounded-full border ${state.tone}`}>{state.text}</span>
                  {hook.pending > 0 && <span className="text-[11px] text-slate">{hook.pending} waiting to send</span>}
                </div>
                <p className="text-xs text-slate mt-1 break-all">{hook.url}</p>
                {hook.last_error && hook.is_active && <p className="text-xs text-red-700 mt-1">{hook.last_error}</p>}
                <div className="flex flex-wrap gap-2 mt-3">
                  <Button variant="secondary" className="inline-flex items-center gap-1.5 text-xs" onClick={() => guarded(async () => { await dataStore.sendTestWebhook(hook.id); setNotice('Test sent. Refresh the history in a moment to see the result.'); await load(); if (openId === hook.id) await loadDeliveries(hook.id); })}><Send size={13} /> Send test</Button>
                  <Button variant="secondary" className="text-xs" onClick={() => guarded(async () => { await dataStore.saveWebhook({ id: hook.id, name: hook.name, url: hook.url, is_active: !hook.is_active }); await load(); })}>{hook.is_active ? 'Pause' : 'Resume'}</Button>
                  <Button variant="secondary" className="inline-flex items-center gap-1.5 text-xs" onClick={() => guarded(async () => { const result = await dataStore.saveWebhook({ id: hook.id, name: hook.name, url: hook.url, rotate_secret: true }); if (result.secret) setSecret({ name: hook.name, value: result.secret }); await load(); })}><KeyRound size={13} /> New secret</Button>
                  <Button variant="ghost" className="text-xs" onClick={() => { const next = openId === hook.id ? '' : hook.id; setOpenId(next); if (next) void loadDeliveries(next); }}>{openId === hook.id ? 'Hide history' : 'History'}</Button>
                  <Button variant="ghost" aria-label={`Delete ${hook.name}`} className="inline-flex items-center gap-1.5 text-xs text-red-700" onClick={() => { if (window.confirm(`Delete “${hook.name}”? Contacts stop being sent to it.`)) void guarded(async () => { await dataStore.deleteWebhook(hook.id); setOpenId(''); await load(); }); }}><Trash2 size={13} /> Delete</Button>
                </div>
                {openId === hook.id && (
                  <div className="mt-3 border-t border-hairline pt-3">
                    {deliveries.length === 0 ? <p className="text-xs text-slate">Nothing sent yet.</p> : (
                      <ul className="divide-y divide-hairline text-xs">
                        {deliveries.map((delivery) => (
                          <li key={delivery.id} className="py-2 flex flex-wrap items-center gap-x-3 gap-y-1">
                            <span className={`px-1.5 py-0.5 rounded border ${delivery.status === 'sent' ? 'border-emerald-200 text-emerald-800 bg-emerald-50' : delivery.status === 'failed' ? 'border-red-200 text-red-800 bg-red-50' : 'border-hairline text-slate bg-surface'}`}>{delivery.status}</span>
                            <span className="text-ink">{delivery.event === 'test' ? 'Test' : 'New contact'}</span>
                            <span className="text-slate">{new Date(delivery.created_at).toLocaleString()}</span>
                            <span className="text-slate">{delivery.attempts} attempt{delivery.attempts === 1 ? '' : 's'}</span>
                            {delivery.response_status ? <span className="text-slate">HTTP {delivery.response_status}</span> : null}
                            {delivery.last_error && delivery.status !== 'sent' && <span className="text-red-700">{delivery.last_error}</span>}
                          </li>
                        ))}
                      </ul>
                    )}
                    <Button variant="ghost" className="text-xs mt-2" onClick={() => void loadDeliveries(hook.id)}>Refresh</Button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>

        {hooks.length < 5 && (
          <div className="mt-5 pt-5 border-t border-hairline space-y-3">
            <h3 className="text-sm text-ink">Add a webhook</h3>
            <div className="grid sm:grid-cols-[12rem_1fr_auto] gap-2 items-end">
              <Input label="Name" value={name} maxLength={60} placeholder="e.g. Zapier" onChange={(e) => setName(e.target.value)} />
              <Input label="Address (https)" value={url} maxLength={500} placeholder="https://hooks.zapier.com/hooks/catch/…" onChange={(e) => setUrl(e.target.value)} />
              <Button onClick={() => void add()} disabled={saving || !name.trim() || !url.trim()} className="inline-flex items-center gap-1.5"><Plus size={15} /> {saving ? 'Adding...' : 'Add'}</Button>
            </div>
            <p className="text-xs text-slate">Up to 5 webhooks. Only public https addresses are accepted.</p>
          </div>
        )}
      </section>

      <section className="rounded-2xl border border-hairline bg-white p-4 sm:p-5 space-y-4">
        <h2 className="text-lg text-ink">Connect Zapier in four steps</h2>
        <ol className="list-decimal pl-5 space-y-1.5 text-sm text-slate">
          <li>In Zapier, make a new Zap and choose <strong className="text-ink">Webhooks by Zapier</strong> as the trigger, then <strong className="text-ink">Catch Hook</strong>.</li>
          <li>Copy the address Zapier gives you and paste it above as a new webhook.</li>
          <li>Press <strong className="text-ink">Send test</strong>. Zapier receives a sample contact, so you can map its fields.</li>
          <li>Add your action, such as “Create contact” in HubSpot, Salesforce, Pipedrive or Google Sheets, and turn the Zap on.</li>
        </ol>
        <details className="text-sm">
          <summary className="cursor-pointer text-ink">What is sent</summary>
          <pre className="mt-2 overflow-x-auto rounded-lg bg-surface border border-hairline p-3 text-xs">{SAMPLE_PAYLOAD}</pre>
          <p className="text-xs text-slate mt-2">Each request is a POST with JSON. If the receiver does not answer with a 2xx status, it is retried after 1 minute, 5 minutes, 30 minutes and 2 hours, then marked failed. Headers: <code>x-heyheyy-event</code>, <code>x-heyheyy-delivery</code>, <code>x-heyheyy-timestamp</code>, <code>x-heyheyy-signature</code>.</p>
        </details>
        <details className="text-sm">
          <summary className="cursor-pointer text-ink">Verify the signature (for developers)</summary>
          <pre className="mt-2 overflow-x-auto rounded-lg bg-surface border border-hairline p-3 text-xs">{VERIFY_SNIPPET}</pre>
          <p className="text-xs text-slate mt-2">The signature is an HMAC-SHA256 of the timestamp, a dot, and the raw request body, made with your signing secret. Reject requests with an old timestamp to stop replays.</p>
        </details>
      </section>
    </div>
  );
};

export default IntegrationsView;
