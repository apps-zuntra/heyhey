// Plain email building and sending through Resend (https://resend.com). No Deno globals here, so it can be unit tested.
// Needs RESEND_API_KEY and MAIL_FROM (an address on a domain verified in Resend, e.g. "HeyHeyy <cards@yourdomain.com>").

export const escapeHtml = (value: unknown) => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] as string));

export interface Mail { to: string; subject: string; html: string; text: string }

/** A claim link only ever points at our own site's /claim/<token> page. */
export function claimLink(origin: string, token: string) {
  return `${origin.replace(/\/$/, '')}/claim/${encodeURIComponent(token)}`;
}

export function claimEmail(input: { to: string; name: string; event: string; link: string }): Mail {
  const name = escapeHtml(input.name), event = escapeHtml(input.event), link = escapeHtml(input.link);
  return {
    to: input.to,
    subject: `Your digital card for ${input.event.slice(0, 80)}`,
    html: `<p>Hi ${name},</p><p>We made a digital business card for you for <strong>${event}</strong>. Claim it to make it yours: add your photo and links, then use it for networking at events and after.</p>` +
      `<p><a href="${link}" style="display:inline-block;padding:12px 20px;background:#111;color:#fff;border-radius:8px;text-decoration:none">Claim my card</a></p>` +
      `<p>You will confirm this email address with a 6 digit code before anything changes. If you were not expecting this, ignore this email and nothing will happen.</p>`,
    text: `Hi ${input.name},\n\nWe made a digital business card for you for ${input.event}. Claim it here:\n${input.link}\n\nYou will confirm this email address with a 6 digit code first. If you were not expecting this, ignore this email.`,
  };
}

export function otpEmail(input: { to: string; name: string; code: string }): Mail {
  return {
    to: input.to,
    subject: `Your code is ${input.code}`,
    html: `<p>Hi ${escapeHtml(input.name)},</p><p>Your code to claim your card is:</p><p style="font-size:28px;letter-spacing:6px;font-weight:bold">${escapeHtml(input.code)}</p>` +
      `<p>It expires in 10 minutes. Never share it. We will never ask you for it.</p><p>If you did not ask for this, you can ignore this email.</p>`,
    text: `Hi ${input.name},\n\nYour code to claim your card is ${input.code}. It expires in 10 minutes. Never share it.\n\nIf you did not ask for this, ignore this email.`,
  };
}

export async function sendMail(mail: Mail, config: { apiKey: string; from: string }, fetcher: typeof fetch = fetch): Promise<void> {
  const response = await fetcher('https://api.resend.com/emails', {
    method: 'POST',
    headers: { authorization: `Bearer ${config.apiKey}`, 'content-type': 'application/json' },
    body: JSON.stringify({ from: config.from, to: [mail.to], subject: mail.subject, html: mail.html, text: mail.text }),
  });
  if (!response.ok) throw new Error(`Email provider refused the message (${response.status}).`);
}

/** 32 random bytes as URL-safe text: the claim token. */
export function newClaimToken(random: (bytes: Uint8Array) => Uint8Array = bytes => crypto.getRandomValues(bytes)): string {
  const bytes = random(new Uint8Array(32));
  let text = '';
  for (const byte of bytes) text += String.fromCharCode(byte);
  return btoa(text).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
