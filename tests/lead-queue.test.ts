import test from 'node:test';
import assert from 'node:assert/strict';
import { flushLeadQueue, isNetworkError, queueLead, queuedLeadCount, LEAD_QUEUE_KEY, type QueueStorage } from '../src/utils/lead-queue';

const memory = (): QueueStorage & { data: Record<string, string> } => { const data: Record<string, string> = {}; return { data, getItem: k => data[k] ?? null, setItem: (k, v) => { data[k] = v; } }; };

test('queued leads are kept and counted', () => {
  const s = memory();
  queueLead(s, 'c1', { name: 'A', email: 'a@x.com' }); queueLead(s, 'c2', { name: 'B', email: 'b@x.com' });
  assert.equal(queuedLeadCount(s), 2);
});
test('flush sends in order and clears what was sent', async () => {
  const s = memory(); queueLead(s, 'c1', { n: 1 }); queueLead(s, 'c2', { n: 2 });
  const seen: string[] = [];
  const result = await flushLeadQueue(s, async (card) => { seen.push(card); });
  assert.deepEqual(seen, ['c1', 'c2']); assert.deepEqual(result, { sent: 2, dropped: 0, remaining: 0 }); assert.equal(queuedLeadCount(s), 0);
});
test('a network failure stops the run and keeps the rest queued', async () => {
  const s = memory(); queueLead(s, 'c1', {}); queueLead(s, 'c2', {}); queueLead(s, 'c3', {});
  let calls = 0;
  const result = await flushLeadQueue(s, async () => { calls += 1; if (calls === 2) throw new Error('Failed to fetch'); });
  assert.deepEqual(result, { sent: 1, dropped: 0, remaining: 2 }); assert.equal(queuedLeadCount(s), 2);
});
test('a rejected lead is dropped, not retried forever', async () => {
  const s = memory(); queueLead(s, 'c1', {}); queueLead(s, 'c2', {});
  const result = await flushLeadQueue(s, async (card) => { if (card === 'c1') throw new Error('Enter a valid email address.'); });
  assert.deepEqual(result, { sent: 1, dropped: 1, remaining: 0 });
});
test('only network errors are treated as offline', () => {
  assert.equal(isNetworkError(new Error('Failed to fetch')), true);
  assert.equal(isNetworkError(new Error('Enter a valid email address.')), false);
});
test('corrupt storage is ignored and the queue is capped', () => {
  const s = memory(); s.data[LEAD_QUEUE_KEY] = '{not json'; assert.equal(queuedLeadCount(s), 0);
  for (let i = 0; i < 230; i += 1) queueLead(s, 'c', { i }); assert.equal(queuedLeadCount(s), 200);
});
