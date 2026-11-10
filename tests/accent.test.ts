import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ACCENT_SWATCHES,
  accentFromPixels,
  accentInk,
  accentOnSurface,
  accentShade,
  contrastRatio,
  hexToOklch,
  normalizeAccent,
  toAccentBand,
} from '../src/utils/accent';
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

test('text on an accent colour stays readable', () => {
  assert.equal(accentInk('#abd64d'), '#14221b'); // light lime -> dark ink
  assert.equal(accentInk('#d97706'), '#14221b'); // amber: white is only 3.2:1, dark ink is 5.2:1
  assert.equal(accentInk('#1f2937'), '#ffffff'); // dark ink -> white text
  assert.equal(accentInk('#777777'), '#000000'); // the narrow mid-tone gap gets an AA-safe fallback
  assert.equal(accentInk('not-a-colour'), '#ffffff');
});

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

test('every accent swatch gives readable button text, is visible on white, and the set is one family', () => {
  const hues: number[] = [];
  for (const { name, value } of ACCENT_SWATCHES) {
    assert.ok(contrastRatio(accentInk(value), value) >= 4.5, `${name}: button text ${contrastRatio(accentInk(value), value).toFixed(1)}:1`);
    assert.ok(contrastRatio('#ffffff', value) >= 1.6 || contrastRatio(value, '#ffffff') >= 1.6, `${name} visible on white`);
    const [L, C, H] = hexToOklch(value);
    if (name !== 'Ink' && name !== 'Lime') {
      assert.ok(contrastRatio('#ffffff', value) >= 4.5, `${name}: deep swatches take white text`);
      assert.ok(Math.abs(L - 0.53) < 0.03, `${name}: lightness ${L.toFixed(2)} stays in the band`);
      assert.ok(C > 0.08, `${name} is not washed out (chroma ${C.toFixed(2)})`);
      hues.push(H);
    }
  }
  const sorted = [...hues].sort((a, b) => a - b);
  for (let i = 1; i < sorted.length; i++) assert.ok(sorted[i] - sorted[i - 1] >= 18, `hues are spread out: ${sorted.map(Math.round)}`);
  assert.equal(new Set(ACCENT_SWATCHES.map(s => s.value)).size, ACCENT_SWATCHES.length);
});

test('accent roles stay readable on light and dark card surfaces without changing hue', () => {
  const colours = [...ACCENT_SWATCHES.map(swatch => swatch.value), '#ffffff', '#000000', '#facc15', '#fb7185', '#777777'];
  for (const colour of colours) {
    assert.ok(contrastRatio(accentInk(colour), colour) >= 4.5, `${colour}: readable on-accent ink`);
    assert.ok(contrastRatio(accentOnSurface(colour, '#ffffff'), '#ffffff') >= 4.5, `${colour}: readable on light card`);
    assert.ok(contrastRatio(accentOnSurface(colour, '#181715'), '#181715') >= 4.5, `${colour}: readable on dark card`);
    assert.ok(contrastRatio(accentInk(colour), accentShade(colour)) >= 4.5, `${colour}: readable gradient stop`);
  }

  for (const colour of ['#b83255', '#abd64d', '#facc15', '#2966cc', '#fb7185']) {
    const originalHue = hexToOklch(colour)[2];
    for (const variant of [accentOnSurface(colour, '#ffffff'), accentOnSurface(colour, '#181715'), accentShade(colour)]) {
      const variantHue = hexToOklch(variant)[2];
      const delta = Math.min(Math.abs(originalHue - variantHue), 360 - Math.abs(originalHue - variantHue));
      assert.ok(delta < 5, `${colour} -> ${variant}: hue shift ${delta.toFixed(1)}°`);
    }
  }
});

test('a colour taken from a photo lands in the same lightness band with readable text', () => {
  for (const photo of ['#d97706', '#facc15', '#4ade80', '#1e3a8a', '#fb7185', '#a3a3a3']) {
    const tuned = toAccentBand(photo);
    assert.ok(contrastRatio('#ffffff', tuned) >= 4.5, `${photo} -> ${tuned}`);
  }
  assert.match(accentFromPixels(new Uint8ClampedArray([40, 120, 60, 255, 40, 120, 60, 255])), /^#[0-9a-f]{6}$/);
});
