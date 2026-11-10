import test from 'node:test';
import assert from 'node:assert/strict';
import { findDuplicateContacts } from '../src/utils/duplicates';

const c = (id: string, email = '', phone = '', deleted_at?: string) => ({ id, email, phone, deleted_at });

test('same email in a different case is a duplicate', () => {
  const d = findDuplicateContacts([c('a', 'Sam@X.com'), c('b', ' sam@x.com '), c('c', 'other@x.com')]);
  assert.deepEqual(d.get('a'), ['b']); assert.deepEqual(d.get('b'), ['a']); assert.equal(d.has('c'), false);
});
test('same phone with different formatting is a duplicate', () => {
  const d = findDuplicateContacts([c('a', '', '+1 (415) 555-0182'), c('b', '', '415.555.0182')]);
  assert.deepEqual(d.get('a'), ['b']);
});
test('short or empty values and deleted contacts never match', () => {
  const d = findDuplicateContacts([c('a', '', '123'), c('b', '', '123'), c('c', '', ''), c('d', '', ''), c('e', 'x@y.z'), c('f', 'x@y.z', '', '2026-01-01')]);
  assert.equal(d.size, 0);
});
