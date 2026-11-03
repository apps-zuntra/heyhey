import type { EventRegistration } from '../types';

/** What a scanned QR (or typed text) means for one event. A pass QR is JSON; a typed value is a code or an email. */
export function parseScan(raw: string, eventId: string): { ticket: string } | { error: string } {
  const text = raw.trim();
  if (!text) return { error: 'Enter a valid ticket code or email.' };
  if (/^https?:\/\//i.test(text)) {
    // The badge QR is the attendee's public card link: /card/<slug> (or /p/<slug>).
    try {
      const match = new URL(text).pathname.match(/^\/(?:card|p)\/([^/]+)\/?$/);
      if (match) return { ticket: `card:${decodeURIComponent(match[1])}` };
    } catch { /* fall through */ }
    return { error: 'This QR code is not an event badge.' };
  }
  if (!text.startsWith('{')) return { ticket: text };
  try {
    const payload = JSON.parse(text);
    if (payload?.eventId !== eventId) return { error: 'This QR code does not belong to the selected event.' };
    const code = typeof payload.passCode === 'string' ? payload.passCode.trim() : '';
    return code ? { ticket: code } : { error: 'This QR code has no pass code.' };
  } catch {
    return { error: 'This QR code is not an event pass.' };
  }
}

export interface Attendance {
  total: number;
  checkedIn: number;
  rate: number;
  byType: { type: string; total: number; checkedIn: number }[];
  /** Check-ins per hour (UTC), oldest first, for a small timeline. */
  timeline: { hour: string; count: number }[];
}

export function attendanceSummary(registrations: EventRegistration[]): Attendance {
  const types = new Map<string, { total: number; checkedIn: number }>();
  const hours = new Map<string, number>();
  let checkedIn = 0;
  for (const reg of registrations) {
    const type = reg.ticket_type || 'general';
    const row = types.get(type) ?? { total: 0, checkedIn: 0 };
    row.total++;
    if (reg.checked_in) {
      row.checkedIn++; checkedIn++;
      const time = reg.checked_in_at ? Date.parse(reg.checked_in_at) : NaN;
      if (Number.isFinite(time)) {
        const hour = new Date(time).toISOString().slice(0, 13) + ':00';
        hours.set(hour, (hours.get(hour) ?? 0) + 1);
      }
    }
    types.set(type, row);
  }
  return {
    total: registrations.length, checkedIn,
    rate: registrations.length ? Math.round((checkedIn / registrations.length) * 100) : 0,
    byType: [...types].map(([type, v]) => ({ type, ...v })).sort((a, b) => b.total - a.total),
    timeline: [...hours].map(([hour, count]) => ({ hour, count })).sort((a, b) => a.hour.localeCompare(b.hour)),
  };
}

const esc = (value: unknown) => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] as string));

export interface BadgeItem { key: string; name: string; company?: string; ticket_type: string; caption?: string }

/** A print-ready page of name badges, six to a sheet, each with ONE QR (the attendee's card). `qr` maps item.key to a PNG data: URL. */
export function badgeSheetHtml(eventName: string, items: BadgeItem[], qr: Record<string, string>): string {
  const badges = items.map(item => {
    const image = /^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(qr[item.key] ?? '') ? qr[item.key] : '';
    return `<section class="badge"><p class="event">${esc(eventName)}</p><h1>${esc(item.name)}</h1><p class="co">${esc(item.company || '')}</p>` +
      `<p class="type">${esc(item.ticket_type)}</p>${image ? `<img alt="QR code for ${esc(item.name)}'s card" src="${image}" width="150" height="150">` : ''}<p class="code">${esc(item.caption || '')}</p></section>`;
  }).join('');
  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(eventName)} badges</title>` +
    `<style>@page{size:A4;margin:10mm}body{margin:0;font:14px Arial,sans-serif;color:#111}main{display:grid;grid-template-columns:1fr 1fr;gap:6mm}` +
    `.badge{border:1px solid #bbb;border-radius:8px;padding:8mm;text-align:center;height:85mm;box-sizing:border-box;break-inside:avoid;display:flex;flex-direction:column;align-items:center;justify-content:space-between}` +
    `.event{margin:0;font-size:11px;letter-spacing:.12em;text-transform:uppercase;color:#555}h1{margin:0;font-size:26px;line-height:1.1;overflow-wrap:anywhere}.co{margin:0;color:#444}` +
    `.type{margin:0;padding:2px 10px;border:1px solid #111;border-radius:99px;font-size:12px;text-transform:uppercase}.code{margin:0;font:12px monospace;color:#555}` +
    `@media screen{body{padding:16px;background:#f3f3f3}.badge{background:#fff}}</style></head><body><main>${badges}</main></body></html>`;
}

export interface ImportRow { name: string; email: string; company: string; ticket_type: string }
export const MAX_IMPORT_ROWS = 2000;

/** Maps an exported attendee list (Eventbrite, Luma, a spreadsheet) onto our fields by header name. */
export function attendeesFromCsv(rows: string[][]): { rows: ImportRow[]; error?: string } {
  if (rows.length < 2) return { rows: [], error: 'The file needs a header row and at least one attendee.' };
  const header = rows[0].map(h => h.trim().toLowerCase().replace(/[^a-z]+/g, ' ').trim());
  const find = (...names: string[]) => header.findIndex(h => names.includes(h));
  const email = find('email', 'e mail', 'email address', 'attendee email');
  const full = find('name', 'full name', 'attendee name', 'attendee');
  const first = find('first name', 'firstname', 'given name');
  const last = find('last name', 'lastname', 'surname', 'family name');
  const company = find('company', 'organization', 'organisation', 'company name', 'employer');
  const type = find('ticket type', 'ticket', 'type', 'ticket name', 'role', 'registration type');
  if (email < 0) return { rows: [], error: 'No email column found. Add a column named Email.' };
  if (full < 0 && first < 0) return { rows: [], error: 'No name column found. Add a column named Name, or First name and Last name.' };
  if (rows.length - 1 > MAX_IMPORT_ROWS) return { rows: [], error: `Import up to ${MAX_IMPORT_ROWS} attendees at a time.` };
  const cell = (r: string[], i: number) => (i >= 0 ? (r[i] ?? '').trim() : '');
  return { rows: rows.slice(1).map(r => ({
    name: full >= 0 && cell(r, full) ? cell(r, full) : [cell(r, first), cell(r, last)].filter(Boolean).join(' '),
    email: cell(r, email), company: cell(r, company), ticket_type: cell(r, type),
  })) };
}
