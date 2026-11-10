import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { corsHeaders, json, readJson, requiredEnv } from '../_shared/http.ts';
import { claimEmail, claimLink, newClaimToken, otpEmail, sendMail } from '../_shared/mail.ts';

// Two jobs, both needing secrets that a browser must never see:
//   send_all : an organizer emails every attendee their private card link (x-zuntra-session proves they are an admin).
//   otp      : an attendee on a claim page asks for a 6 digit code, which goes only to the email on file.
const BATCH = 100;

Deno.serve(async request => {
  if (request.method === 'OPTIONS') return new Response(null, { headers: corsHeaders(request) });
  if (request.method !== 'POST') return json({ error: 'Method not allowed.' }, 405, request);
  try {
    const body = await readJson(request);
    const supabase = createClient(requiredEnv('SUPABASE_URL'), requiredEnv('SUPABASE_SERVICE_ROLE_KEY'));
    const mail = { apiKey: requiredEnv('RESEND_API_KEY'), from: requiredEnv('MAIL_FROM') };
    const origin = requiredEnv('PUBLIC_SITE_URL');

    if (body.action === 'otp') {
      const token = String(body.token || '');
      const { data, error } = await supabase.rpc('zuntra_claim_issue_otp', { p_token: token });
      if (error) {
        const known = /wait a minute|Too many codes/.test(error.message);
        return json({ error: known ? error.message : 'This link is no longer valid.' }, known ? 429 : 400, request);
      }
      await sendMail(otpEmail({ to: data.email, name: data.name, code: data.otp }), mail);
      return json({ ok: true }, 200, request);
    }

    if (body.action === 'send_all') {
      const session = request.headers.get('x-zuntra-session') || '';
      const eventId = String(body.eventId || '');
      if (session.length < 16 || !eventId) return json({ error: 'Invalid request.' }, 400, request);
      const { data: claims, error } = await supabase.rpc('zuntra_prepare_card_claims', { p_token: session, p_event_id: eventId, p_limit: BATCH });
      if (error) return json({ error: error.message }, 403, request);
      let sent = 0, failed = 0;
      for (const claim of claims || []) {
        try {
          const token = newClaimToken();
          const { error: setError } = await supabase.rpc('zuntra_set_claim_token', { p_claim_id: claim.claim_id, p_raw_token: token });
          if (setError) throw setError;
          await sendMail(claimEmail({ to: claim.email, name: claim.name, event: claim.event_title, link: claimLink(origin, token) }), mail);
          const { error: markError } = await supabase.rpc('zuntra_mark_claim_sent', { p_claim_id: claim.claim_id });
          if (markError) throw markError;
          sent++;
        } catch { failed++; }
      }
      const { data: status } = await supabase.rpc('zuntra_card_claim_status', { p_token: session, p_event_id: eventId });
      return json({ sent, failed, remaining: status?.unsent ?? 0 }, 200, request);
    }
    return json({ error: 'Unknown action.' }, 400, request);
  } catch (error) { return json({ error: error instanceof Error ? error.message : 'Request failed.' }, 500, request); }
});
