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

import { CARD_PALETTES, cleanPalette, contrastRatio, paletteFromAccent, isDarkColour } from '../src/utils/palettes';
import { accentInk } from '../src/utils/accent';

test('every preset palette is readable: text on background, and button text on the accent', () => {
  assert.ok(CARD_PALETTES.length >= 10);
  assert.equal(new Set(CARD_PALETTES.map(p => p.id)).size, CARD_PALETTES.length);
  for (const p of CARD_PALETTES) {
    assert.ok(contrastRatio(p.ink, p.background) >= 7, `${p.name}: body text contrast ${contrastRatio(p.ink, p.background).toFixed(1)}`);
    assert.ok(contrastRatio(accentInk(p.accent), p.accent) >= 4.5, `${p.name}: button text contrast ${contrastRatio(accentInk(p.accent), p.accent).toFixed(1)}`);
    assert.ok(contrastRatio(p.accent, p.background) >= 3, `${p.name}: icon/accent against background ${contrastRatio(p.accent, p.background).toFixed(1)}`);
  }
  assert.ok(CARD_PALETTES.some(p => isDarkColour(p.background)) && CARD_PALETTES.some(p => !isDarkColour(p.background)), 'has light and dark palettes');
});

test('palettes validate input and can be built from any colour', () => {
  assert.equal(cleanPalette({ accent: '#fff', background: '#000000', ink: '#ffffff' }), null);
  assert.equal(cleanPalette('x'), null);
  assert.deepEqual(cleanPalette({ accent: '#2563EB', background: '#EEF5FB', ink: '#10243A' }), { accent: '#2563eb', background: '#eef5fb', ink: '#10243a' });
  for (const colour of ['#2563eb', '#facc15', '#be185d', '#0f766e']) {
    const p = paletteFromAccent(colour)!;
    assert.ok(contrastRatio(p.ink, p.background) >= 7, `${colour}: generated text contrast`);
  }
  assert.equal(paletteFromAccent('nope'), null);
});

test('a palette survives the card record round trip', () => {
  const palette = { accent: '#6d4fd6', background: '#f4f1fd', ink: '#231a45' };
  const record = employeeToRecord({ full_name: 'Ada', slug: 'ada', card_palette: palette } as never);
  assert.deepEqual(employeeFromRecord({ ...record, id: '1', full_name: 'Ada', slug: 'ada' }).card_palette, palette);
});
