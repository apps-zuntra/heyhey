import { requireSupabase } from './supabase';
import { createDataStore } from './store-core';
export { INITIAL_COMPANY_SETTINGS, INITIAL_ANALYTICS, DEFAULT_CARD_POLICY } from './store-core';
export type { CardPolicy } from './store-core';
export const dataStore = createDataStore(requireSupabase, {
  getItem: key => localStorage.getItem(key),
  setItem: (key, value) => localStorage.setItem(key, value),
});
// Startup never resets, overwrites, or removes user data. Legacy records are recovered explicitly.
export async function initStore(): Promise<void> {}
