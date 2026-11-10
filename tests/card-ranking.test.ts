import test from 'node:test';
import assert from 'node:assert/strict';
import { rankCards } from '../src/utils/card-ranking';
import type { CardEvent } from '../src/types';

const NOW = Date.parse('2026-11-05T12:00:00Z');
const ev = (employee_id: string, event_type: string, daysAgo = 1): CardEvent => ({ id: Math.random().toString(), employee_id, event_type: event_type as CardEvent['event_type'], created_at: new Date(NOW - daysAgo * 86400000).toISOString() });
const many = (n: number, id: string, type: string, d = 1) => Array.from({ length: n }, () => ev(id, type, d));

test('results beat raw views', () => {
  const r = rankCards([...many(100, 'a', 'view'), ...many(1, 'a', 'save_contact'), ...many(10, 'b', 'view'), ...many(3, 'b', 'save_contact'), ...many(1, 'b', 'exchange_contact')], '30d', NOW);
  assert.deepEqual(r.map((x) => x.employee_id), ['b', 'a']);
  assert.equal(r[0].results, 4); assert.equal(r[0].rate, 40); assert.equal(r[1].rate, 1);
});
test('events outside the window and unrelated event types are ignored', () => {
  const r = rankCards([...many(5, 'a', 'view', 40), ...many(2, 'b', 'view', 2), ...many(3, 'b', 'share', 2)], '7d', NOW);
  assert.deepEqual(r.map((x) => x.employee_id), ['b']); assert.equal(r[0].views, 2);
});
test('ties fall back to views, and a card with saves but no views has a 0% rate', () => {
  const r = rankCards([...many(1, 'a', 'save_contact'), ...many(1, 'b', 'save_contact'), ...many(9, 'b', 'view')], '30d', NOW);
  assert.equal(r[0].employee_id, 'b'); assert.equal(r[1].rate, 0);
});
test('all time includes old events', () => {
  assert.equal(rankCards(many(1, 'a', 'view', 900), 'all', NOW).length, 1);
});
