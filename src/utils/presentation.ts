/** Shared, safe presentation helpers for previews and downloadable assets. */
export const escapeHtml = (value: string = '') => value.replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!));
export function safeWebUrl(value: string = '') {
  if (!value || typeof value !== 'string') return '';
  const trimmed = value.replace(/[\x00-\x1f\x7f-\x9f]/g, '').trim();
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

export function safeMailtoUrl(email: string = '') {
  if (!email || typeof email !== 'string') return '';
  const trimmed = email.replace(/[\x00-\x1f\x7f-\x9f]/g, '').trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) return '';
  return `mailto:${trimmed}`;
}

export function safeTelUrl(phone: string = '') {
  if (!phone || typeof phone !== 'string') return '';
  const trimmed = phone.replace(/[\x00-\x1f\x7f-\x9f]/g, '').trim();
  const digits = trimmed.replace(/[^\d+]/g, '');
  if (!digits || !/^\+?\d{3,15}$/.test(digits)) return '';
  return `tel:${digits}`;
}

export function safeWhatsappUrl(phone: string = '') {
  if (!phone || typeof phone !== 'string') return '';
  const trimmed = phone.replace(/[\x00-\x1f\x7f-\x9f]/g, '').trim();
  const digits = trimmed.replace(/\D/g, '');
  if (!digits || digits.length < 5 || digits.length > 15) return '';
  return `https://wa.me/${digits}`;
}

export function publicPageUrl(kind: 'card' | 'event' | 'checkin', slug: string) {
  const configured = import.meta.env?.VITE_PUBLIC_SITE_URL;
  const browserOrigin = typeof window !== 'undefined' ? window.location.origin : 'https://www.heyheyy.me';
  const origin = safeWebUrl(configured || '') || browserOrigin;
  return `${origin.replace(/\/$/, '')}/${kind}/${encodeURIComponent(slug)}`;
}
export function publicCardUrl(slug: string) { return publicPageUrl('card', slug); }
export function downloadText(content: string, filename: string, type: string) {
  const url = URL.createObjectURL(new Blob([content], {type}));
  const link = document.createElement('a'); link.href = url; link.download = filename; link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function isWorkspaceContainerName(name?: string | null): boolean {
  if (!name || !name.trim()) return false;
  return /['’]s\s+(?:workspace|personal\s+space)$/i.test(name.trim()) || /(?:personal\s+space)$/i.test(name.trim());
}

/** Resolves public-facing company name, ignoring raw user workspace containers like "Praneeth's Workspace" or "SIVA's personal space". */
export function resolveCardCompanyName(employee?: { company_name?: string } | null, company?: { company_name?: string } | null): string {
  if (employee?.company_name?.trim() && !isWorkspaceContainerName(employee.company_name)) return employee.company_name.trim();
  const cName = company?.company_name?.trim() || '';
  if (isWorkspaceContainerName(cName)) return '';
  return cName;
}

export function generateSlug(fullName: string = '') {
  return fullName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'page';
}

export function resolveRoleLabel(isOwner: boolean, memberRole?: string) {
  return isOwner || memberRole === 'owner' ? 'Owner' : memberRole === 'admin' ? 'Admin' : 'Member';
}

export function createInitialsAvatar(name: string = ''): string {
  const trimmed = name.trim();
  const parts = trimmed.split(/\s+/).filter(Boolean);
  const initials = parts.length > 1
    ? (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
    : (trimmed.slice(0, 2) || '?').toUpperCase();
  const safeInitials = escapeHtml(initials);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128" width="128" height="128"><rect width="128" height="128" rx="64" fill="#141413"/><text x="50%" y="54%" text-anchor="middle" dominant-baseline="middle" fill="#FAF9F5" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,Roboto,sans-serif" font-size="48" font-weight="600">${safeInitials}</text></svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}


