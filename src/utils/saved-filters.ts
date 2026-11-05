export interface ContactFilters {
  search: string;
  employee: string;
  date: 'all' | '7d' | '30d' | '90d';
  sort: 'newest' | 'oldest' | 'name' | 'company';
  status: string;
  campaign: string;
}
export interface SavedFilter { name: string; filters: ContactFilters }

export const SAVED_FILTERS_KEY = 'heyheyy.contacts.savedFilters';
export const MAX_SAVED_FILTERS = 12;
export const DEFAULT_FILTERS: ContactFilters = { search: '', employee: 'all', date: 'all', sort: 'newest', status: 'all', campaign: 'all' };

const DATES = ['all', '7d', '30d', '90d'];
const SORTS = ['newest', 'oldest', 'name', 'company'];

/** Reads whatever is stored, keeping only well-formed entries so a bad value can never break the list. */
export function parseSavedFilters(raw: string | null): SavedFilter[] {
  try {
    const list = JSON.parse(raw || '[]');
    if (!Array.isArray(list)) return [];
    return list.flatMap((item) => {
      const name = typeof item?.name === 'string' ? item.name.trim().slice(0, 40) : '';
      const f = item?.filters;
      if (!name || !f || typeof f !== 'object') return [];
      const text = (value: unknown, fallback: string) => (typeof value === 'string' ? value : fallback);
      return [{ name, filters: {
        search: text(f.search, '').slice(0, 200), employee: text(f.employee, 'all'), status: text(f.status, 'all'), campaign: text(f.campaign, 'all'),
        date: (DATES.includes(f.date) ? f.date : 'all') as ContactFilters['date'], sort: (SORTS.includes(f.sort) ? f.sort : 'newest') as ContactFilters['sort'],
      } }];
    }).slice(0, MAX_SAVED_FILTERS);
  } catch { return []; }
}

/** Adds a filter, or replaces the one with the same name (ignoring case). */
export function upsertSavedFilter(list: SavedFilter[], name: string, filters: ContactFilters): SavedFilter[] {
  const clean = name.trim().slice(0, 40);
  if (!clean) return list;
  const rest = list.filter((item) => item.name.toLowerCase() !== clean.toLowerCase());
  return [...rest, { name: clean, filters }].slice(-MAX_SAVED_FILTERS);
}
