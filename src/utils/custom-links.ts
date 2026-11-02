import { safeWebUrl } from './presentation';

export interface CustomLink { label: string; url: string }
export const MAX_CUSTOM_LINKS = 5;

/** Keeps only links with a label and a safe http(s) URL, trimmed, capped at five. Used on save and on render. */
export function cleanCustomLinks(value: unknown): CustomLink[] {
  if (!Array.isArray(value)) return [];
  const result: CustomLink[] = [];
  for (const item of value) {
    if (!item || typeof item !== 'object') continue;
    const label = String((item as CustomLink).label ?? '').replace(/\s+/g, ' ').trim().slice(0, 60);
    const raw = String((item as CustomLink).url ?? '').trim();
    const url = safeWebUrl(/^[a-z][a-z0-9+.-]*:/i.test(raw) ? raw : raw ? `https://${raw}` : '');
    if (label && url) result.push({ label, url });
    if (result.length === MAX_CUSTOM_LINKS) break;
  }
  return result;
}
