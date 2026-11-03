import { dataStore } from './store';
import { flushLeadQueue, queuedLeadCount } from '../utils/lead-queue';

let running = false;
/** Sends leads that were saved on this device while offline. Safe to call any time. */
export async function syncQueuedLeads() {
  if (running || typeof localStorage === 'undefined' || queuedLeadCount(localStorage) === 0) return;
  running = true;
  try { await flushLeadQueue(localStorage, (cardId, payload) => dataStore.exchangeContact(cardId, payload)); }
  finally { running = false; }
}
export function startLeadSync() {
  window.addEventListener('online', () => { void syncQueuedLeads(); });
  void syncQueuedLeads();
}
