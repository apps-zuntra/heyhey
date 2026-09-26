/** Shared, safe presentation helpers for previews and downloadable assets. */
export const escapeHtml = (value: string = '') => value.replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!));
export function safeWebUrl(value: string = '') {
  try { const url = new URL(value); return ['https:', 'http:'].includes(url.protocol) ? url.href : ''; } catch { return ''; }
}
export function publicCardUrl(slug: string) {
  const configured = import.meta.env?.VITE_PUBLIC_SITE_URL;
  const origin = safeWebUrl(configured || '') || window.location.origin;
  return `${origin.replace(/\/$/, '')}/card/${encodeURIComponent(slug)}`;
}
export function downloadText(content: string, filename: string, type: string) {
  const url = URL.createObjectURL(new Blob([content], {type}));
  const link = document.createElement('a'); link.href = url; link.download = filename; link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
