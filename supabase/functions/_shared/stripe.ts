import { requiredEnv } from './http.ts';

export async function stripeRequest(path: string, values?: Record<string, string>, method = 'POST') {
  const response = await fetch(`https://api.stripe.com/v1/${path}`, {
    method,
    headers: {
      authorization: `Bearer ${requiredEnv('STRIPE_SECRET_KEY')}`,
      ...(values ? { 'content-type': 'application/x-www-form-urlencoded' } : {}),
    },
    body: values ? new URLSearchParams(values) : undefined,
  });
  const payload = await response.json();
  if (!response.ok) throw new Error(payload?.error?.message || 'Stripe rejected the request.');
  return payload;
}

function constantTimeEqual(a: string, b: string) {
  if (a.length !== b.length) return false;
  let mismatch = 0;
  for (let index = 0; index < a.length; index++) mismatch |= a.charCodeAt(index) ^ b.charCodeAt(index);
  return mismatch === 0;
}

export async function verifyStripeSignature(payload: string, signatureHeader: string, secret: string) {
  // Stripe may send several v1 signatures while a webhook secret is being rotated; any one may match.
  const pairs = signatureHeader.split(',').map(part => part.trim().split('=', 2) as [string, string]);
  const timestamp = Number(pairs.find(([key]) => key === 't')?.[1]);
  const candidates = pairs.filter(([key, value]) => key === 'v1' && value).map(([, value]) => value);
  if (!Number.isFinite(timestamp) || Math.abs(Date.now() / 1000 - timestamp) > 300 || !candidates.length) return false;
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const signature = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(`${timestamp}.${payload}`));
  const expected = [...new Uint8Array(signature)].map(byte => byte.toString(16).padStart(2, '0')).join('');
  return candidates.some(candidate => constantTimeEqual(expected, candidate));
}
