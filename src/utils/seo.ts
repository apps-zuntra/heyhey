import { publicCardUrl } from './presentation';
import { Employee, CompanySettings } from '../types';
import routeMetaData from '../seo/route-meta.json';

export const SITE_ORIGIN =
  (typeof window !== 'undefined' && import.meta.env?.VITE_PUBLIC_SITE_URL)
    ? String(import.meta.env.VITE_PUBLIC_SITE_URL).replace(/\/$/, '')
    : 'https://www.heyheyy.me';

// 1200x630 PNG: the size Facebook, LinkedIn, Slack and WhatsApp expect for large link previews.
const DEFAULT_SHARE_IMAGE = `${SITE_ORIGIN}/marketing/og-default.png`;

export interface RouteMeta { title: string; description: string; noIndex?: boolean }

interface RouteEntry { path: string; title: string; description: string; noindex?: boolean }
interface RouteRedirect { from: string; to: string }

export interface ResolvedRouteMeta extends RouteMeta { canonicalPath: string }

function normalizeRoutePath(path: string): string {
  const pathname = path.split(/[?#]/, 1)[0] || '/';
  return pathname.length > 1 ? pathname.replace(/\/+$/, '') || '/' : pathname;
}

/** Metadata for a route from src/seo/route-meta.json, or undefined when the route has no entry. */
export function findRouteMeta(path: string): RouteMeta | undefined {
  const normalized = normalizeRoutePath(path);
  const entry = (routeMetaData.routes as RouteEntry[]).find(route => route.path === normalized);
  return entry ? { title: entry.title, description: entry.description, noIndex: entry.noindex } : undefined;
}

/** Resolves legacy/alias URLs to the metadata and canonical URL of the page they represent. */
export function resolveRouteMeta(path: string): ResolvedRouteMeta | undefined {
  const normalized = normalizeRoutePath(path);
  const redirect = (routeMetaData.redirects as RouteRedirect[]).find(item => item.from === normalized);
  const canonicalPath = redirect?.to ?? normalized;
  const meta = findRouteMeta(canonicalPath);
  return meta ? { ...meta, canonicalPath } : undefined;
}

/**
 * Title and description for a marketing route, from the same table used to build the static HTML and the
 * sitemap, so the page a visitor sees and the page a crawler reads never disagree.
 */
export function routeMeta(path: string): RouteMeta {
  const entry = findRouteMeta(path);
  if (!entry) throw new Error(`No SEO metadata for route ${path}. Add it to src/seo/route-meta.json.`);
  return entry;
}

function setMetaTag(name: string, content: string, isProperty = false): void {
  if (typeof document === 'undefined') return;
  const attr = isProperty ? 'property' : 'name';
  let el = document.querySelector(`meta[${attr}="${name}"]`) as HTMLMetaElement | null;
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, name);
    document.head.appendChild(el);
  }
  el.content = content;
}

function removeMetaTag(name: string, isProperty = false): void {
  if (typeof document === 'undefined') return;
  const attr = isProperty ? 'property' : 'name';
  document.querySelector(`meta[${attr}="${name}"]`)?.remove();
}

function setCanonicalUrl(url: string): void {
  if (typeof document === 'undefined') return;
  let canonical = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
  if (!canonical) {
    canonical = document.createElement('link');
    canonical.rel = 'canonical';
    document.head.appendChild(canonical);
  }
  canonical.href = url;
}

function setJsonLd(id: string, data: Record<string, unknown> | Array<Record<string, unknown>>): void {
  if (typeof document === 'undefined') return;
  let script = document.getElementById(id) as HTMLScriptElement | null;
  if (!script) {
    script = document.createElement('script');
    script.id = id;
    script.type = 'application/ld+json';
    document.head.appendChild(script);
  }
  script.textContent = JSON.stringify(data);
}

function removeJsonLd(id: string): void {
  if (typeof document === 'undefined') return;
  document.getElementById(id)?.remove();
}

function absoluteUrl(value: string): string {
  if (/^https?:\/\//i.test(value)) return value;
  return `${SITE_ORIGIN}${value.startsWith('/') ? value : `/${value}`}`;
}

function metadataDescription(value: string): string {
  const clean = value.replace(/\s+/g, ' ').trim();
  if (clean.length <= 160) return clean;
  const shortened = clean.slice(0, 157).replace(/\s+\S*$/, '');
  return `${shortened}…`;
}

/**
 * Updates dynamic meta tags and page title for SEO and social link previews for a public business card.
 */
export function updateCardSEO(employee: Employee | null, company: CompanySettings): void {
  if (typeof document === 'undefined') return;

  if (!employee) {
    document.title = `${company.company_name || 'HeyHeyy'} — Digital Business Cards`;
    return;
  }

  const title = `${employee.full_name} — ${employee.job_title}${company.company_name ? ` | ${company.company_name}` : ''}`;
  const description = metadataDescription(
    employee.bio ||
    `${employee.full_name} (${employee.job_title})${company.company_name ? ` at ${company.company_name}` : ''}. Connect and save contact details via recipient-first digital business card.`,
  );
  const canonicalUrl = publicCardUrl(employee.slug);
  const image = employee.profile_photo_url || company.logo_url || DEFAULT_SHARE_IMAGE;

  document.title = title;

  const isIndexable = company.card_settings?.indexable !== false;
  setMetaTag('robots', isIndexable ? 'index, follow' : 'noindex, nofollow');
  setMetaTag('description', description);
  setMetaTag('og:site_name', company.company_name || 'HeyHeyy', true);
  setMetaTag('og:title', title, true);
  setMetaTag('og:description', description, true);
  setMetaTag('og:image', image, true);
  setMetaTag('og:image:alt', `${employee.full_name}'s digital business card`, true);
  if (image === DEFAULT_SHARE_IMAGE) {
    setMetaTag('og:image:width', '1200', true);
    setMetaTag('og:image:height', '630', true);
  } else {
    removeMetaTag('og:image:width', true);
    removeMetaTag('og:image:height', true);
  }
  setMetaTag('og:url', canonicalUrl, true);
  setMetaTag('og:type', 'profile', true);
  setMetaTag('twitter:card', 'summary_large_image');
  setMetaTag('twitter:url', canonicalUrl);
  setMetaTag('twitter:title', title);
  setMetaTag('twitter:description', description);
  setMetaTag('twitter:image', image);
  setMetaTag('twitter:image:alt', `${employee.full_name}'s digital business card`);

  setCanonicalUrl(canonicalUrl);
  removeMetaTag('keywords');
  removeJsonLd('page-json-ld');

  if (isIndexable) {
    setJsonLd('card-json-ld', {
      '@context': 'https://schema.org',
      '@type': 'Person',
      name: employee.full_name,
      jobTitle: employee.job_title,
      worksFor: company.company_name ? { '@type': 'Organization', name: company.company_name } : undefined,
      url: canonicalUrl,
      image: employee.profile_photo_url || undefined,
      email: employee.email || undefined,
      telephone: employee.phone || undefined,
    });
  } else {
    removeJsonLd('card-json-ld');
  }
}

export interface PageSEOOptions {
  title: string;
  description: string;
  canonicalPath?: string;
  ogType?: 'website' | 'article' | 'product';
  image?: string;
  keywords?: string[];
  imageAlt?: string;
  structuredData?: Record<string, unknown> | Array<Record<string, unknown>>;
  noIndex?: boolean;
}

/**
 * Updates page title, meta description, open-graph tags, canonical link, and JSON-LD schema for marketing routes.
 */
export function updatePageSEO({
  title,
  description,
  canonicalPath = typeof window !== 'undefined' ? window.location.pathname : '/',
  ogType = 'website',
  image = DEFAULT_SHARE_IMAGE,
  keywords,
  imageAlt = 'HeyHeyy digital business cards and smart identity platform',
  structuredData,
  noIndex = false,
}: PageSEOOptions): void {
  if (typeof document === 'undefined') return;

  document.title = title;

  const normalizedPath = canonicalPath.startsWith('/') ? canonicalPath : `/${canonicalPath}`;
  const canonicalUrl = `${SITE_ORIGIN}${normalizedPath}`;
  const shareImageUrl = image.trim() ? absoluteUrl(image) : DEFAULT_SHARE_IMAGE;
  const cleanDescription = metadataDescription(description);

  setMetaTag('robots', noIndex ? 'noindex, nofollow' : 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1');
  setMetaTag('description', cleanDescription);
  if (keywords && keywords.length > 0) {
    setMetaTag('keywords', keywords.join(', '));
  } else {
    removeMetaTag('keywords');
  }
  setMetaTag('og:locale', 'en_US', true);
  setMetaTag('og:site_name', 'HeyHeyy', true);
  setMetaTag('og:title', title, true);
  setMetaTag('og:description', cleanDescription, true);
  setMetaTag('og:url', canonicalUrl, true);
  setMetaTag('og:type', ogType, true);
  setMetaTag('og:image', shareImageUrl, true);
  setMetaTag('og:image:alt', imageAlt, true);
  if (shareImageUrl === DEFAULT_SHARE_IMAGE) {
    setMetaTag('og:image:width', '1200', true);
    setMetaTag('og:image:height', '630', true);
  } else {
    removeMetaTag('og:image:width', true);
    removeMetaTag('og:image:height', true);
  }
  setMetaTag('twitter:card', 'summary_large_image');
  setMetaTag('twitter:url', canonicalUrl);
  setMetaTag('twitter:title', title);
  setMetaTag('twitter:description', cleanDescription);
  setMetaTag('twitter:image', shareImageUrl);
  setMetaTag('twitter:image:alt', imageAlt);

  setCanonicalUrl(canonicalUrl);
  removeJsonLd('card-json-ld');

  if (structuredData) {
    setJsonLd('page-json-ld', structuredData);
  } else {
    removeJsonLd('page-json-ld');
  }
}
