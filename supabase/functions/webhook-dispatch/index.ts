import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { corsHeaders, json, requiredEnv } from '../_shared/http.ts';
import { buildWebhookRequest, sendWebhook } from '../_shared/webhook.ts';

// Sends queued webhook deliveries. It holds no secrets of its own to leak: it only ever sends what the database has
// queued, to addresses that passed the same check when they were saved, so calling it more often than needed is harmless.
// The app calls it right after a contact is captured; schedule it every minute as well so retries keep going.
Deno.serve(async request => {
  if (request.method === 'OPTIONS') return new Response(null, { headers: corsHeaders(request) });
  try {
    const supabase = createClient(requiredEnv('SUPABASE_URL'), requiredEnv('SUPABASE_SERVICE_ROLE_KEY'));
    const { data, error } = await supabase.rpc('zuntra_claim_webhook_deliveries', { p_limit: 20 });
    if (error) return json({ error: error.message }, 500, request);
    let sent = 0;
    let failed = 0;
    await Promise.all((data || []).map(async (delivery: { id: number; event: string; payload: unknown; url: string; secret: string }) => {
      const outcome = await sendWebhook(delivery.url, await buildWebhookRequest(delivery, delivery.secret));
      await supabase.rpc('zuntra_finish_webhook_delivery', { p_id: delivery.id, p_ok: outcome.ok, p_status: outcome.status, p_error: outcome.error });
      if (outcome.ok) sent += 1; else failed += 1;
    }));
    return json({ claimed: (data || []).length, sent, failed }, 200, request);
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : 'Dispatch failed.' }, 500, request);
  }
});
