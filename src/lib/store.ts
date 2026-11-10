import { requireSupabase } from './supabase';
import { createDataStore } from './store-core';
import { DEMO_EVENT, demoRegistration, getDemoCard, isDemoEventId, isDemoEventSlug } from './demo-data';
export { INITIAL_COMPANY_SETTINGS, INITIAL_ANALYTICS, DEFAULT_CARD_POLICY } from './store-core';
export type { CardPolicy } from './store-core';
const liveStore = createDataStore(requireSupabase, {
  getItem: key => localStorage.getItem(key),
  setItem: (key, value) => localStorage.setItem(key, value),
});

// The public marketing demos (sample cards + the Apex Summit event) must open for every visitor, even when
// the database is unreachable or not configured. Live data wins; bundled demo content is only the fallback,
// and demo interactions are never written to the database.
export const dataStore: typeof liveStore = {
  ...liveStore,
  async getPublicCard(slug) {
    // Marketing demo cards are fixed sample content, never a live record.
    if (slug.startsWith('demo-')) return getDemoCard(slug);
    try {
      const live = await liveStore.getPublicCard(slug);
      if (live) return live;
    } catch (error) {
      if (!getDemoCard(slug)) throw error;
    }
    return getDemoCard(slug);
  },
  async getPublicEvent(slug) {
    try {
      const live = await liveStore.getPublicEvent(slug);
      if (live) return live;
    } catch (error) {
      if (!isDemoEventSlug(slug)) throw error;
    }
    return isDemoEventSlug(slug) ? DEMO_EVENT : null;
  },
  async addEventRegistration(data) {
    if (data.event_id && isDemoEventId(data.event_id)) return demoRegistration(data);
    return liveStore.addEventRegistration(data);
  },
  async logEvent(employeeId, type, metadata) {
    if (employeeId.startsWith('demo-')) return;
    return liveStore.logEvent(employeeId, type, metadata);
  },
  async exchangeContact(employeeId, payload) {
    if (employeeId.startsWith('demo-')) return;
    return liveStore.exchangeContact(employeeId, payload);
  },
};
// Startup never resets, overwrites, or removes user data. Legacy records are recovered explicitly.
export async function initStore(): Promise<void> {}
