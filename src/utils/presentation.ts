/** Shared, safe presentation helpers for previews and downloadable assets. */
export const escapeHtml = (value: string = '') => value.replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!));
export function safeWebUrl(value: string = '') {
  if (!value || typeof value !== 'string') return '';
  const trimmed = value.trim();
  if (!trimmed) return '';
  if (/^(javascript|data|vbscript|file):/i.test(trimmed)) return '';
  const target = /^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const url = new URL(target);
    return ['https:', 'http:'].includes(url.protocol) ? url.href : '';
  } catch {
    return '';
  }
}
export function publicPageUrl(kind: 'card' | 'event' | 'checkin', slug: string) {
  const configured = import.meta.env?.VITE_PUBLIC_SITE_URL;
  const browserOrigin = typeof window !== 'undefined' ? window.location.origin : 'https://zuntra.com';
  const origin = safeWebUrl(configured || '') || browserOrigin;
  return `${origin.replace(/\/$/, '')}/${kind}/${encodeURIComponent(slug)}`;
}
export function publicCardUrl(slug: string) { return publicPageUrl('card', slug); }
export function downloadText(content: string, filename: string, type: string) {
  const url = URL.createObjectURL(new Blob([content], {type}));
  const link = document.createElement('a'); link.href = url; link.download = filename; link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Resolves public-facing company name, ignoring raw user workspace containers like "Praneeth's Workspace". */
export function resolveCardCompanyName(employee?: { company_name?: string } | null, company?: { company_name?: string } | null): string {
  if (employee?.company_name?.trim()) return employee.company_name.trim();
  const cName = company?.company_name?.trim() || '';
  if (/['’]s\s+workspace$/i.test(cName)) return '';
  return cName;
}

export function generateSlug(fullName: string = '') {
  return fullName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'page';
}

export function resolveRoleLabel(isOwner: boolean, memberRole?: string) {
  return isOwner || memberRole === 'owner' ? 'Owner' : memberRole === 'admin' ? 'Admin' : 'Member';
}

