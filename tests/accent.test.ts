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

import { accentFromPixels } from '../src/utils/accent';
import { cleanCustomLinks } from '../src/utils/custom-links';

test('accent is taken from the most prominent colourful hue, ignoring greys and white', () => {
  const pixels = new Uint8ClampedArray(40 * 4);
  for (let i = 0; i < 40; i++) {
    const colourful = i < 24; // mostly forest green, some white and grey
    pixels.set(colourful ? [40, 120, 60, 255] : i < 32 ? [255, 255, 255, 255] : [128, 128, 128, 255], i * 4);
  }
  const hex = accentFromPixels(pixels);
  assert.match(hex, /^#[0-9a-f]{6}$/);
  const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
  assert.ok(g > r && g > b, `green stays dominant: ${hex}`);
  assert.equal(accentFromPixels(new Uint8ClampedArray([200, 200, 200, 255, 255, 255, 255, 255])), '', 'greys give no accent');
});

test('custom links keep only labelled safe https links, capped at five', () => {
  const cleaned = cleanCustomLinks([
    { label: '  Book an appointment ', url: 'cal.com/ada' },
    { label: 'Bad', url: 'javascript:alert(1)' },
    { label: '', url: 'https://example.com' },
    { label: 'Order', url: 'https://shop.example.com/x' },
    ...Array.from({ length: 8 }, (_, i) => ({ label: `L${i}`, url: `https://e.com/${i}` })),
  ]);
  assert.equal(cleaned.length, 5);
  assert.deepEqual(cleaned[0], { label: 'Book an appointment', url: 'https://cal.com/ada' });
  assert.ok(cleaned.every(l => l.url.startsWith('http') && !l.label.startsWith(' ')));
  assert.deepEqual(cleanCustomLinks('nope'), []);
});

test('custom links survive the card record round trip', () => {
  const links = [{ label: 'Book an appointment', url: 'https://cal.com/ada' }];
  const record = employeeToRecord({ full_name: 'Ada', slug: 'ada', custom_links: links } as never);
  assert.deepEqual((record.meta as Record<string, unknown>).custom_links, links);
  assert.deepEqual(employeeFromRecord({ ...record, id: '1', full_name: 'Ada', slug: 'ada' }).custom_links, links);
});
