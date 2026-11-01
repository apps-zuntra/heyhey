import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { json, requiredEnv } from '../_shared/http.ts';
import { stripeRequest, verifyStripeSignature } from '../_shared/stripe.ts';

Deno.serve(async request => {
  if (request.method !== 'POST') return json({ error: 'Method not allowed.' }, 405);
  const raw = await request.text();
  const signature = request.headers.get('stripe-signature') || '';
  if (!await verifyStripeSignature(raw, signature, requiredEnv('STRIPE_WEBHOOK_SECRET'))) return json({ error: 'Invalid Stripe signature.' }, 400);
  const event = JSON.parse(raw);
  const supabase = createClient(requiredEnv('SUPABASE_URL'), requiredEnv('SUPABASE_SERVICE_ROLE_KEY'));
  const { data: processed } = await supabase.from('zuntra_billing_events').select('stripe_event_id').eq('stripe_event_id', event.id).maybeSingle();
  if (processed) return json({ received: true, duplicate: true });

  const object = event.data?.object || {};
  let subscription = object;
  if (event.type === 'checkout.session.completed' && object.subscription) subscription = await stripeRequest(`subscriptions/${object.subscription}`, undefined, 'GET');
  if (event.type === 'invoice.payment_failed') {
    const subscriptionId = typeof object.subscription === 'string' ? object.subscription : object.parent?.subscription_details?.subscription;
    if (subscriptionId) {
      const { error } = await supabase.from('zuntra_subscriptions').update({ status: 'past_due', updated_at: new Date().toISOString() }).eq('stripe_subscription_id', subscriptionId);
      if (error) return json({ error: error.message }, 500);
    }
  }
  if (event.type === 'checkout.session.completed' || event.type === 'customer.subscription.updated' || event.type === 'customer.subscription.deleted') {
    const workspaceId = subscription.metadata?.workspace_id || object.client_reference_id;
    if (workspaceId) {
      const price = subscription.items?.data?.[0]?.price;
      // Newer Stripe API versions report the period end on the subscription item instead of the subscription.
      const periodEnd = subscription.current_period_end ?? subscription.items?.data?.[0]?.current_period_end;
      const { error } = await supabase.from('zuntra_subscriptions').upsert({
        workspace_id: workspaceId,
        stripe_customer_id: subscription.customer || object.customer,
        stripe_subscription_id: subscription.id,
        plan: subscription.metadata?.plan || 'pro',
        status: subscription.status,
        billing_interval: price?.recurring?.interval || null,
        current_period_end: periodEnd ? new Date(periodEnd * 1000).toISOString() : null,
        cancel_at_period_end: Boolean(subscription.cancel_at_period_end),
        seat_limit: subscription.metadata?.plan === 'team' ? 10 : 1,
        updated_at: new Date().toISOString(),
      }, { onConflict: 'workspace_id' });
      if (error) return json({ error: error.message }, 500);
    }
  }
  const { error: markerError } = await supabase.from('zuntra_billing_events').insert({ stripe_event_id: event.id, event_type: event.type });
  if (markerError?.code !== '23505' && markerError) return json({ error: markerError.message }, 500);
  return json({ received: true });
});
