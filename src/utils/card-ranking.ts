import type { CardEvent } from '../types';

export interface CardRank {
  employee_id: string;
  views: number;
  scans: number;
  saves: number;
  exchanges: number;
  /** People who kept or shared their details: contact saves plus contact exchanges. */
  results: number;
  /** results / views, as a whole percentage. */
  rate: number;
}

/**
 * Cards ranked by what visitors did, not just how often they looked: most results first
 * (saves + exchanges), then views. Cards with no activity in the window are left out.
 */
export function rankCards(events: CardEvent[], timeframe = '30d', now = Date.now()): CardRank[] {
  const days = timeframe === 'all' ? Infinity : Number.parseInt(timeframe, 10) || 30;
  const cutoff = now - days * 86400000;
  const rows = new Map<string, CardRank>();
  for (const event of events) {
    const time = Date.parse(event.created_at);
    if (!Number.isFinite(time) || time > now || time < cutoff) continue;
    const row = rows.get(event.employee_id) || { employee_id: event.employee_id, views: 0, scans: 0, saves: 0, exchanges: 0, results: 0, rate: 0 };
    if (event.event_type === 'view') row.views++;
    else if (event.event_type === 'qr_scan') row.scans++;
    else if (event.event_type === 'save_contact') row.saves++;
    else if (event.event_type === 'exchange_contact') row.exchanges++;
    else continue;
    rows.set(event.employee_id, row);
  }
  for (const row of rows.values()) {
    row.results = row.saves + row.exchanges;
    row.rate = row.views ? Math.min(100, Math.round((row.results / row.views) * 100)) : 0;
  }
  return [...rows.values()].sort((a, b) => b.results - a.results || b.views - a.views || a.employee_id.localeCompare(b.employee_id));
}
