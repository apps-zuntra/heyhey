import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { corsHeaders, json, readJson, requiredEnv } from '../_shared/http.ts';
import { buildPass, parseServiceAccount, signSaveJwt, type WalletCard } from '../_shared/google-wallet.ts';

type Row = Record<string, any>;

// Only visible channels are copied onto the pass, exactly like the public card page.
function channelValue(record: Row, type: string) {
  const channel = Array.isArray(record.channels) ? record.channels.find((c: Row) => c.type === type) : undefined;
  if (channel?.hidden === true) return '';
  return String(record[type] ?? channel?.value ?? '');
}

Deno.serve(async request => {
  if (request.method === 'OPTIONS') return new Response(null, { headers: corsHeaders(request) });
  if (request.method !== 'POST') return json({ error: 'Method not allowed.' }, 405, request);
  try {
    const issuerId = Deno.env.get('GOOGLE_ISSUER_ID');
    const accountRaw = Deno.env.get('GOOGLE_SERVICE_ACCOUNT_KEY');
    if (!issuerId || !accountRaw) return json({ error: 'Google Wallet is not set up yet.', code: 'not_configured' }, 503, request);

    const body = await readJson(request);
    const slug = String(body.slug || '').trim().toLowerCase();
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) return json({ error: 'That card link is not valid.' }, 400, request);

    // Anonymous client: the public-card function only returns published cards.
    const supabase = createClient(requiredEnv('SUPABASE_URL'), requiredEnv('SUPABASE_ANON_KEY'));
    const { data, error } = await supabase.rpc('zuntra_public_card', { card_slug: slug });
    if (error || !data) return json({ error: 'This card is not available.' }, 404, request);

    const record: Row = data.employee ?? data;
    const meta: Row = record.meta && typeof record.meta === 'object' ? record.meta : {};
    const card: WalletCard = {
      id: record.id,
      slug: record.slug || slug,
      full_name: record.full_name ?? record.name,
      job_title: record.job_title ?? record.title,
      company_name: meta.company_name || record.company_name || data.org_name || data.company?.company_name,
      email: channelValue(record, 'email'),
      phone: channelValue(record, 'phone'),
      website: channelValue(record, 'website') || record.website_url || '',
      avatar_url: record.profile_photo_url ?? record.avatar_url,
      accent_color: meta.accent_color || record.accent_color,
    };

    const site = requiredEnv('PUBLIC_SITE_URL');
    const pass = buildPass(card, { issuerId, siteUrl: site });
    const origins = (Deno.env.get('ALLOWED_ORIGINS') || site).split(',').map(o => o.trim()).filter(Boolean);
    const jwt = await signSaveJwt(pass, parseServiceAccount(accountRaw), origins);
    return json({ saveUrl: `https://pay.google.com/gp/v/save/${jwt}` }, 200, request);
  } catch (error) {
    console.error('google-wallet-pass failed', error);
    return json({ error: 'The Google Wallet pass could not be created.' }, 500, request);
  }
});
