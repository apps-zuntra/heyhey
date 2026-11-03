import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { corsHeaders, json, readJson, requiredEnv } from '../_shared/http.ts';
import { stripeRequest } from '../_shared/stripe.ts';

const priceKeys = { 'pro:month': 'STRIPE_PRICE_PRO_MONTHLY', 'pro:year': 'STRIPE_PRICE_PRO_ANNUAL', 'team:month': 'STRIPE_PRICE_TEAM_MONTHLY', 'team:year': 'STRIPE_PRICE_TEAM_ANNUAL' } as const;

Deno.serve(async request => {
  if (request.method === 'OPTIONS') return new Response(null, { headers: corsHeaders(request) });
  if (request.method !== 'POST') return json({ error: 'Method not allowed.' }, 405, request);
  try {
    const body = await readJson(request);
    const workspaceId = String(body.workspaceId || '');
    const plan = body.plan === 'team' ? 'team' : body.plan === 'pro' ? 'pro' : '';
    const interval = body.interval === 'year' ? 'year' : body.interval === 'month' ? 'month' : '';
    const token = request.headers.get('x-zuntra-session') || '';
    if (!workspaceId || !plan || !interval || token.length < 16) return json({ error: 'Invalid checkout request.' }, 400, request);

    const supabase = createClient(requiredEnv('SUPABASE_URL'), requiredEnv('SUPABASE_SERVICE_ROLE_KEY'));
    const { data: context, error } = await supabase.rpc('zuntra_billing_context', { p_token: token, p_workspace_id: workspaceId });
    if (error || !context) return json({ error: error?.message || 'Workspace access denied.' }, 403, request);
    // A workspace with a live subscription must change plans in the billing portal, not start a second subscription.
    const { data: existing, error: existingError } = await supabase.from('zuntra_subscriptions').select('status, stripe_subscription_id').eq('workspace_id', workspaceId).maybeSingle();
    if (existingError) throw existingError;
    if (existing && ['active', 'trialing', 'past_due'].includes(existing.status)) return json({ error: 'This workspace already has a subscription. Manage it from the billing portal.' }, 409, request);
    let customer = context.stripe_customer_id as string | undefined;
    if (!customer) {
      const created = await stripeRequest('customers', { email: context.email, 'metadata[workspace_id]': workspaceId });
      customer = created.id;
      const { error: saveError } = await supabase.from('zuntra_subscriptions').upsert({ workspace_id: workspaceId, stripe_customer_id: customer }, { onConflict: 'workspace_id' });
      if (saveError) throw saveError;
    }
    const origin = requiredEnv('PUBLIC_SITE_URL').replace(/\/$/, '');
    const key = `${plan}:${interval}` as keyof typeof priceKeys;
    // The pricing page promises a 14-day trial with no card. Only first-time subscribers get one, so cancelling and resubscribing cannot restart it.
    const trialDays = Math.max(0, Math.min(90, Number(Deno.env.get('STRIPE_TRIAL_DAYS') ?? '14') || 0));
    const eligibleForTrial = trialDays > 0 && !existing?.stripe_subscription_id;
    const trial: Record<string, string> = eligibleForTrial ? {
      'subscription_data[trial_period_days]': String(trialDays),
      payment_method_collection: 'if_required',
      'subscription_data[trial_settings][end_behavior][missing_payment_method]': 'cancel',
    } : {};
    const session = await stripeRequest('checkout/sessions', {
      ...trial,
      mode: 'subscription', customer,
      'line_items[0][price]': requiredEnv(priceKeys[key]), 'line_items[0][quantity]': '1',
      success_url: `${origin}/app/${encodeURIComponent(workspaceId)}/settings/billing?checkout=success`,
      cancel_url: `${origin}/app/${encodeURIComponent(workspaceId)}/settings/billing?checkout=cancelled`,
      'subscription_data[metadata][workspace_id]': workspaceId,
      'subscription_data[metadata][plan]': plan,
      client_reference_id: workspaceId,
      allow_promotion_codes: 'true',
    });
    return json({ url: session.url }, 200, request);
  } catch (error) { return json({ error: error instanceof Error ? error.message : 'Checkout could not be started.' }, 500, request); }
});
