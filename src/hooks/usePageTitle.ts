import { useEffect } from 'react';

/** Sets the browser tab title for pages that don't manage their own SEO metadata. */
export function usePageTitle(title: string) {
  useEffect(() => {
    document.title = title;
  }, [title]);
}
