/**
 * Resolves application URLs (admin dashboard, login, signup, studio) from the marketing site.
 * Defaults to port 5181 in local dev if running separate dev servers, or relative paths in production.
 */
export function getAppUrl(path: string): string {
  const customBase = import.meta.env.VITE_APP_URL;
  if (customBase) {
    const cleanBase = customBase.replace(/\/$/, '');
    const cleanPath = path.startsWith('/') ? path : `/${path}`;
    return `${cleanBase}${cleanPath}`;
  }

  return path.startsWith('/') ? path : `/${path}`;
}

