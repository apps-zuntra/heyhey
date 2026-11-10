import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_FILTERS, MAX_SAVED_FILTERS, parseSavedFilters, upsertSavedFilter } from '../src/utils/saved-filters';

test('bad or missing storage gives an empty list', () => {
  for (const raw of [null, '', 'nope', '{"a":1}', '[1,"x",{}]']) assert.deepEqual(parseSavedFilters(raw), []);
});
test('unknown values fall back to safe defaults', () => {
  const [item] = parseSavedFilters(JSON.stringify([{ name: ' Hot ', filters: { status: 'qualified', date: 'bogus', sort: 7 } }]));
  assert.equal(item.name, 'Hot'); assert.equal(item.filters.status, 'qualified'); assert.equal(item.filters.date, 'all'); assert.equal(item.filters.sort, 'newest'); assert.equal(item.filters.employee, 'all');
});
test('saving under an existing name replaces it, blank names are ignored, and the list is capped', () => {
  let list = upsertSavedFilter([], 'Hot', DEFAULT_FILTERS);
  list = upsertSavedFilter(list, 'hot', { ...DEFAULT_FILTERS, status: 'won' });
  assert.equal(list.length, 1); assert.equal(list[0].filters.status, 'won');
  assert.equal(upsertSavedFilter(list, '   ', DEFAULT_FILTERS), list);
  for (let i = 0; i < 20; i++) list = upsertSavedFilter(list, `f${i}`, DEFAULT_FILTERS);
  assert.equal(list.length, MAX_SAVED_FILTERS); assert.equal(list.at(-1)?.name, 'f19');
});
