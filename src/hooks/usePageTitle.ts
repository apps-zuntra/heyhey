import { useEffect } from 'react';
import { resolveRouteMeta, updatePageSEO } from '../utils/seo';

/** Applies complete metadata for fixed routes that do not manage richer page-specific SEO themselves. */
export function usePageTitle(title: string) {
  useEffect(() => {
    const route = resolveRouteMeta(window.location.pathname);
    updatePageSEO(route ?? {
      title,
      description: 'Use HeyHeyy to manage digital business cards, contacts, events and professional connections.',
      canonicalPath: window.location.pathname,
      noIndex: true,
    });
  }, [title]);
}
