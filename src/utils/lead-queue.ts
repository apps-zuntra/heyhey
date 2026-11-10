/**
 * Offline lead queue. At an event the wifi is poor: a lead that cannot be sent is kept on this device and
 * sent automatically when the connection returns. Only network failures are queued, never rejected input.
 */
export interface QueuedLead {
  id: string;
  cardId: string;
  payload: Record<string, unknown>;
  queuedAt: number;
}
export interface QueueStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export const LEAD_QUEUE_KEY = 'heyheyy.lead-queue.v1';
const MAX_QUEUED = 200;

function read(storage: QueueStorage): QueuedLead[] {
  try {
    const parsed = JSON.parse(storage.getItem(LEAD_QUEUE_KEY) || '[]');
    return Array.isArray(parsed) ? parsed.filter((item) => item && typeof item.cardId === 'string' && item.payload && typeof item.payload === 'object') : [];
  } catch { return []; }
}
function write(storage: QueueStorage, items: QueuedLead[]) {
  try { storage.setItem(LEAD_QUEUE_KEY, JSON.stringify(items.slice(-MAX_QUEUED))); } catch { /* storage full or blocked */ }
}

export function queuedLeadCount(storage: QueueStorage): number {
  return read(storage).length;
}

export function queueLead(storage: QueueStorage, cardId: string, payload: Record<string, unknown>, now = Date.now()): QueuedLead {
  const item: QueuedLead = { id: `${now}-${Math.random().toString(36).slice(2, 8)}`, cardId, payload, queuedAt: now };
  write(storage, [...read(storage), item]);
  return item;
}

/** True for failures that mean "could not reach the server", as opposed to the server rejecting the input. */
export function isNetworkError(error: unknown): boolean {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return true;
  const message = error instanceof Error ? error.message : String(error ?? '');
  return /failed to fetch|networkerror|network request failed|load failed|fetch failed|timeout|timed out/i.test(message);
}

/**
 * Sends every queued lead. Sent ones are removed. Rejected ones (bad input, closed card) are dropped, because
 * retrying them can never succeed. Network failures stop the run and stay queued for the next attempt.
 */
export async function flushLeadQueue(
  storage: QueueStorage,
  send: (cardId: string, payload: Record<string, unknown>) => Promise<void>,
): Promise<{ sent: number; dropped: number; remaining: number }> {
  const items = read(storage);
  let sent = 0;
  let dropped = 0;
  const remaining: QueuedLead[] = [];
  for (let i = 0; i < items.length; i += 1) {
    try {
      await send(items[i].cardId, items[i].payload);
      sent += 1;
    } catch (error) {
      if (isNetworkError(error)) { remaining.push(...items.slice(i)); break; }
      dropped += 1;
    }
  }
  write(storage, remaining);
  return { sent, dropped, remaining: remaining.length };
}
