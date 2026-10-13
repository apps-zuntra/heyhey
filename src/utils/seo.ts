import { publicCardUrl } from './presentation';
import { Employee, CompanySettings } from '../types';

/**
 * Updates dynamic meta tags and page title for SEO and social link previews
 */
export function updateCardSEO(employee: Employee | null, company: CompanySettings): void {
  if (!employee) {
    document.title = `${company.company_name} — Digital Employee Business Cards`;
    return;
  }

  const title = `${employee.full_name} — ${employee.job_title} | ${company.company_name}`;
  const description = employee.bio || `${employee.full_name} (${employee.job_title}) at ${company.company_name}. Connect via digital business card.`;
  const canonicalUrl = publicCardUrl(employee.slug);
  const image = employee.profile_photo_url || company.logo_url;

  // Title
  document.title = title;

  // Meta helper
  const setMeta = (name: string, content: string, isProperty = false) => {
    const attr = isProperty ? 'property' : 'name';
    let el = document.querySelector(`meta[${attr}="${name}"]`) as HTMLMetaElement | null;
    if (!el) {
      el = document.createElement('meta');
      el.setAttribute(attr, name);
      document.head.appendChild(el);
    }
    el.content = content;
  };

  setMeta('robots', company.card_settings?.indexable === false ? 'noindex, nofollow' : 'index, follow');
  setMeta('description', description);
  setMeta('og:title', title, true);
  setMeta('og:description', description, true);
  setMeta('og:image', image, true);
  setMeta('og:url', canonicalUrl, true);
  setMeta('og:type', 'profile', true);
  setMeta('twitter:card', 'summary_large_image');
  setMeta('twitter:title', title);
  setMeta('twitter:description', description);
  setMeta('twitter:image', image);
}

/**
 * Updates page title, meta description, open-graph tags and canonical link for marketing routes
 */
export function updatePageSEO({
  title,
  description,
  canonicalPath = window.location.pathname,
  ogType = 'website',
}: {
  title: string;
  description: string;
  canonicalPath?: string;
  ogType?: string;
}): void {
  document.title = title;

  const setMeta = (name: string, content: string, isProperty = false) => {
    const attr = isProperty ? 'property' : 'name';
    let el = document.querySelector(`meta[${attr}="${name}"]`) as HTMLMetaElement | null;
    if (!el) {
      el = document.createElement('meta');
      el.setAttribute(attr, name);
      document.head.appendChild(el);
    }
    el.content = content;
  };

  setMeta('description', description);
  setMeta('og:title', title, true);
  setMeta('og:description', description, true);
  setMeta('og:url', `https://zuntra.cards${canonicalPath}`, true);
  setMeta('og:type', ogType, true);
  setMeta('twitter:card', 'summary_large_image');
  setMeta('twitter:title', title);
  setMeta('twitter:description', description);

  let canonical = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
  if (!canonical) {
    canonical = document.createElement('link');
    canonical.rel = 'canonical';
    document.head.appendChild(canonical);
  }
  canonical.href = `https://zuntra.cards${canonicalPath}`;
}
