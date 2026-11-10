import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { corsHeaders, json, readJson, requiredEnv } from '../_shared/http.ts';
import { stripeRequest } from '../_shared/stripe.ts';

Deno.serve(async request => {
  if (request.method === 'OPTIONS') return new Response(null, { headers: corsHeaders(request) });
  if (request.method !== 'POST') return json({ error: 'Method not allowed.' }, 405, request);
  try {
    const body = await readJson(request);
    const workspaceId = String(body.workspaceId || '');
    const token = request.headers.get('x-zuntra-session') || '';
    const supabase = createClient(requiredEnv('SUPABASE_URL'), requiredEnv('SUPABASE_SERVICE_ROLE_KEY'));
    const { data: context, error } = await supabase.rpc('zuntra_billing_context', { p_token: token, p_workspace_id: workspaceId });
    if (error || !context?.stripe_customer_id) return json({ error: error?.message || 'No billing account is connected.' }, 403, request);
    const origin = requiredEnv('PUBLIC_SITE_URL').replace(/\/$/, '');
    const session = await stripeRequest('billing_portal/sessions', { customer: context.stripe_customer_id, return_url: `${origin}/app/${encodeURIComponent(workspaceId)}/settings/billing` });
    return json({ url: session.url }, 200, request);
  } catch (error) { return json({ error: error instanceof Error ? error.message : 'Billing portal could not be opened.' }, 500, request); }
});
