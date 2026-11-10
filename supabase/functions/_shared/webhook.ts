/** Pure helpers for outgoing webhooks. No Deno APIs here, so Node tests can import this file. */

/** Same rule the database enforces when a webhook is saved, checked again right before every send. */
export function isSafeWebhookUrl(value: string): boolean {
  if (typeof value !== 'string' || value.length > 500) return false;
  if (!/^https:\/\/[^/:?#@\s]+(:443)?([/?#][^\s]*)?$/.test(value)) return false;
  const host = (/^https:\/\/([^/:?#@\s]+)/.exec(value)?.[1] || '').toLowerCase();
  if (!/^[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+$/.test(host)) return false;
  if (/^[0-9.]+$/.test(host)) return false;
  if (/(^|\.)(localhost|local|internal|localdomain|lan|home|corp|intranet)$/.test(host)) return false;
  return true;
}

const toHex = (buffer: ArrayBuffer) => [...new Uint8Array(buffer)].map((byte) => byte.toString(16).padStart(2, '0')).join('');

/** HMAC-SHA256 over `${timestamp}.${body}`, as lowercase hex. Receivers recompute it with their copy of the secret. */
export async function signWebhook(secret: string, timestamp: string, body: string): Promise<string> {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return toHex(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(`${timestamp}.${body}`)));
}

export interface SignedRequest { body: string; headers: Record<string, string> }

export async function buildWebhookRequest(delivery: { id: number; event: string; payload: unknown }, secret: string, now = Math.floor(Date.now() / 1000)): Promise<SignedRequest> {
  const body = JSON.stringify(delivery.payload);
  const timestamp = String(now);
  return {
    body,
    headers: {
      'content-type': 'application/json',
      'user-agent': 'HeyHeyy-Webhooks/1.0',
      'x-heyheyy-event': delivery.event,
      'x-heyheyy-delivery': String(delivery.id),
      'x-heyheyy-timestamp': timestamp,
      'x-heyheyy-signature': `sha256=${await signWebhook(secret, timestamp, body)}`,
    },
  };
}

export type SendOutcome = { ok: boolean; status: number; error: string };

/** One attempt. Redirects are never followed (they could point anywhere) and a slow receiver is cut off after 8 seconds. */
export async function sendWebhook(url: string, request: SignedRequest, fetcher: typeof fetch = fetch): Promise<SendOutcome> {
  if (!isSafeWebhookUrl(url)) return { ok: false, status: 0, error: 'The address is not allowed.' };
  try {
    const response = await fetcher(url, { method: 'POST', headers: request.headers, body: request.body, redirect: 'manual', signal: AbortSignal.timeout(8000) });
    const ok = response.status >= 200 && response.status < 300;
    return { ok, status: response.status, error: ok ? '' : `The receiver answered ${response.status}.` };
  } catch (error) {
    return { ok: false, status: 0, error: error instanceof Error && error.name === 'TimeoutError' ? 'The receiver took too long to answer.' : 'The receiver could not be reached.' };
  }
}
