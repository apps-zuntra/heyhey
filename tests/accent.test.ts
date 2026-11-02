import test from 'node:test';
import assert from 'node:assert/strict';
import { ACCENT_SWATCHES, normalizeAccent } from '../src/utils/accent';
import { employeeFromRecord, employeeToRecord } from '../src/lib/card-record';

test('accent colours accept only 6-digit hex values', () => {
  assert.equal(normalizeAccent('#2563EB'), '#2563eb');
  assert.equal(normalizeAccent(' #0f766e '), '#0f766e');
  for (const bad of ['', undefined, null, 'red', '#fff', '#12345g', 'url(javascript:alert(1))', '#2563ebff']) {
    assert.equal(normalizeAccent(bad as string | undefined), '', String(bad));
  }
});

test('every preset swatch is a valid accent colour', () => {
  for (const swatch of ACCENT_SWATCHES) assert.equal(normalizeAccent(swatch.value), swatch.value);
});

test('a card accent colour survives saving and loading without a schema change', () => {
  const record = employeeToRecord({ full_name: 'Alex', accent_color: '#be185d' });
  assert.equal((record.meta as Record<string, unknown>).accent_color, '#be185d');
  assert.equal(employeeFromRecord({ ...record, id: 'c1' }).accent_color, '#be185d');
});

test('text on an accent colour stays readable', async () => {
  const { accentInk } = await import('../src/utils/accent');
  assert.equal(accentInk('#a3c928'), '#14221b'); // light lime -> dark ink
  assert.equal(accentInk('#1f2937'), '#ffffff'); // dark ink -> white text
  assert.equal(accentInk('not-a-colour'), '#ffffff');
});
