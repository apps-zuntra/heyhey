import { publicCardUrl } from './presentation';
import { Employee, CompanySettings } from '../types';

export const SITE_ORIGIN =
  (typeof window !== 'undefined' && import.meta.env?.VITE_PUBLIC_SITE_URL)
    ? String(import.meta.env.VITE_PUBLIC_SITE_URL).replace(/\/$/, '')
    : 'https://www.heyheyy.me';

const DEFAULT_SHARE_IMAGE = `${SITE_ORIGIN}/marketing/screenshots/desktop-digital-card.png`;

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
  const description =
    employee.bio ||
    `${employee.full_name} (${employee.job_title})${company.company_name ? ` at ${company.company_name}` : ''}. Connect and save contact details via recipient-first digital business card.`;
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
  setMetaTag('og:url', canonicalUrl, true);
  setMetaTag('og:type', 'profile', true);
  setMetaTag('twitter:card', 'summary_large_image');
  setMetaTag('twitter:title', title);
  setMetaTag('twitter:description', description);
  setMetaTag('twitter:image', image);

  setCanonicalUrl(canonicalUrl);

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
  }
}

export interface PageSEOOptions {
  title: string;
  description: string;
  canonicalPath?: string;
  ogType?: 'website' | 'article' | 'product';
  image?: string;
  keywords?: string[];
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
  structuredData,
  noIndex = false,
}: PageSEOOptions): void {
  if (typeof document === 'undefined') return;

  document.title = title;

  const normalizedPath = canonicalPath.startsWith('/') ? canonicalPath : `/${canonicalPath}`;
  const canonicalUrl = `${SITE_ORIGIN}${normalizedPath}`;

  setMetaTag('robots', noIndex ? 'noindex, nofollow' : 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1');
  setMetaTag('description', description);
  if (keywords && keywords.length > 0) {
    setMetaTag('keywords', keywords.join(', '));
  }
  setMetaTag('og:site_name', 'HeyHeyy', true);
  setMetaTag('og:title', title, true);
  setMetaTag('og:description', description, true);
  setMetaTag('og:url', canonicalUrl, true);
  setMetaTag('og:type', ogType, true);
  setMetaTag('og:image', image, true);
  setMetaTag('twitter:card', 'summary_large_image');
  setMetaTag('twitter:title', title);
  setMetaTag('twitter:description', description);
  setMetaTag('twitter:image', image);

  setCanonicalUrl(canonicalUrl);

  if (structuredData) {
    setJsonLd('page-json-ld', structuredData);
  }
}
