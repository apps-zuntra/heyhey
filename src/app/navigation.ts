import { useEffect, useState } from 'react';

export const destinations: Record<string, { path: string; label: string }> = {
  overview: { path: 'home', label: 'Home' },
  employees: { path: 'cards', label: 'Cards' },
  leads: { path: 'contacts', label: 'Contacts' },
  campaigns: { path: 'campaigns', label: 'Campaigns' },
  events: { path: 'events', label: 'Events' },
  analytics: { path: 'insights', label: 'Insights' },
  people: { path: 'people', label: 'People' },
  departments: { path: 'departments', label: 'Departments' },
  assets: { path: 'sharing', label: 'Sharing assets' },
  'card-settings': { path: 'settings/design', label: 'Card defaults' },
  'company-settings': { path: 'settings/brand', label: 'Brand & workspace' },
  enterprise: { path: 'settings/access', label: 'Access & governance' },
  integrations: { path: 'settings/integrations', label: 'Integrations' },
  billing: { path: 'settings/billing', label: 'Plan & usage' },
};

export function workspacePath(id: string, tab: string, suffix = '') {
  return `/app/${encodeURIComponent(id)}/${destinations[tab]?.path ?? 'home'}${suffix}`;
}
export function parseWorkspacePath(path: string) {
  const parts = path.split('/').filter(Boolean);
  if (parts[0] === 'admin') return { workspaceId: '', tab: parts[1] && destinations[parts[1]] ? parts[1] : 'overview', resourceId: '', action: '' };
  let workspaceId = '';
  try { workspaceId = decodeURIComponent(parts[1] ?? ''); } catch { return { workspaceId: '', tab: 'not-found', resourceId: '', action: '' }; }
  const rawSection = parts[2] === 'settings' ? parts.slice(2, 4).join('/') : parts[2] ?? 'home';
  const section = rawSection === 'settings/general' ? 'settings/brand' : rawSection;
  const tab = Object.entries(destinations).find(([, value]) => value.path === section)?.[0] ?? 'not-found';
  const resourceSections = ['employees', 'leads', 'events'];
  const tail = parts.slice(parts[2] === 'settings' ? 4 : 3);
  let resourceId = '';
  try { resourceId = decodeURIComponent(tail[0] ?? ''); } catch { return { workspaceId, tab: 'not-found', resourceId: '', action: '' }; }
  const actions = tab === 'employees' ? ['edit', 'share'] : tab === 'events' ? ['attendees'] : [];
  const invalidTail = tail.length > 0 && (!resourceSections.includes(tab) || tail.length > 2 || Boolean(tail[1] && !actions.includes(tail[1])));
  return { workspaceId, tab: invalidTail ? 'not-found' : tab, resourceId, action: tail[1] ?? '' };
}
export function navigate(path: string, replace = false) {
  if (!path.startsWith('/') || path.startsWith('//')) return;
  if (window.location.pathname + window.location.search === path) return;
  window.history[replace ? 'replaceState' : 'pushState']({}, '', path);
  window.dispatchEvent(new PopStateEvent('popstate'));
}
export function useBrowserPath() {
  const [path, setPath] = useState(window.location.pathname);
  useEffect(() => {
    const update = () => setPath(window.location.pathname);
    window.addEventListener('popstate', update);
    return () => window.removeEventListener('popstate', update);
  }, []);
  return path;
}
