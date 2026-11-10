import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SCENE_IDS, SCENES, brandPalette, contrast, safeZones, sceneSvg, type Palette } from '../src/utils/banner-scenes';
import { bannerSvg } from '../src/utils/banner';

const palette: Palette = ['#152d27', '#24483b', '#d8f3a8'];
const SIZES: [number, number][] = [[1920, 1080], [1584, 396], [1500, 500]];

/** Every opening tag has a closing tag (or is self-closing), in the right order: a cheap well-formedness check. */
function wellFormed(markup: string) {
  const stack: string[] = [];
  for (const [whole, closing, name] of markup.matchAll(/<(\/?)([a-zA-Z][\w:-]*)[^>]*?>/g)) {
    if (whole.endsWith('/>')) continue;
    if (closing) { if (stack.pop() !== name) return false; } else stack.push(name);
  }
  return stack.length === 0;
}

test('every scene is well formed, finite, script free and uses real colours at every size', () => {
  assert.equal(SCENES.length, SCENE_IDS.length); assert.ok(SCENE_IDS.length >= 10);
  for (const id of SCENE_IDS) for (const [w, h] of SIZES) {
    const svg = sceneSvg(id, w, h, palette);
    assert.ok(svg.length > 50, `${id} draws something`);
    assert.ok(wellFormed(svg), `${id} ${w}x${h} is well formed`);
    assert.ok(!/NaN|undefined|Infinity/.test(svg), `${id} has no bad numbers`);
    assert.ok(!/<script|javascript:|onload=|<image|<foreignObject/i.test(svg), `${id} is inert`);
    for (const [, value] of svg.matchAll(/(?:fill|stroke|stop-color)="([^"]+)"/g)) assert.match(value, /^(#[0-9a-f]{6}|none|url\(#[\w-]+\))$/i, `${id} colour ${value}`);
    const ids = [...svg.matchAll(/ id="([^"]+)"/g)].map(m => m[1]);
    assert.equal(new Set(ids).size, ids.length, `${id} ids are unique`);
  }
});

test('scenes are deterministic and the classic scene is exactly the old look', () => {
  for (const id of SCENE_IDS) assert.equal(sceneSvg(id, 1920, 1080, palette), sceneSvg(id, 1920, 1080, palette));
  const [bg, secondary, accent] = palette;
  assert.equal(sceneSvg('circles', 1920, 1080, palette, 'right'),
    `<rect width="100%" height="100%" fill="${bg}"/><circle cx="${1920 * .1}" cy="${1080 * .9}" r="${1080 * .85}" fill="${secondary}"/><circle cx="${1920 * .1}" cy="${1080 * .9}" r="${1080 * .62}" fill="none" stroke="${accent}" stroke-opacity=".16" stroke-width="2"/><rect y="${1080 - 14}" width="1920" height="14" fill="${accent}"/>`);
  assert.equal(sceneSvg('nope', 400, 200, palette), sceneSvg('circles', 400, 200, palette), 'unknown ids fall back');
});

test('the middle of a meeting background stays calm (nothing opaque and busy where you sit)', () => {
  for (const id of ['bookshelf', 'office', 'skyline']) {
    const svg = sceneSvg(id, 1920, 1080, palette);
    // shapes with a numeric x inside the central 30%..70% band must be few
    const central = [...svg.matchAll(/<rect x="([\d.]+)" y="[\d.]+" width="([\d.]+)"/g)].filter(m => +m[1] > 1920 * .3 && +m[1] + +m[2] < 1920 * .7);
    assert.ok(central.length < 40, `${id} keeps the centre light (${central.length})`);
  }
  const books = sceneSvg('bookshelf', 1920, 1080, palette);
  assert.ok(![...books.matchAll(/<rect x="([\d.]+)"/g)].some(m => +m[1] > 1920 * .22 && +m[1] < 1920 * .78 && /opacity="\.[4-7]/.test(m.input!.slice(m.index!, m.index! + 160))), 'no books in the middle');
});

test('brand palettes are dark and readable for any colour, and invalid input still works', () => {
  for (let h = 0; h < 360; h += 15) {
    const color = '#' + [0, 8, 4].map(n => { const k = (n + h / 30) % 12; const v = .5 - .5 * Math.max(-1, Math.min(k - 3, Math.min(9 - k, 1))); return Math.round(v * 255).toString(16).padStart(2, '0'); }).join('');
    const [bg, secondary, accent] = brandPalette(color);
    assert.ok(contrast('#ffffff', bg) >= 4.5, `white on ${bg} for hue ${h}`);
    assert.ok(contrast(accent, bg) >= 4.5, `accent ${accent} on ${bg} for hue ${h}`);
    assert.match(secondary, /^#[0-9a-f]{6}$/);
  }
  for (const bad of ['', 'red', '#12', 'javascript:1', '#GGGGGG']) assert.match(brandPalette(bad)[0], /^#[0-9a-f]{6}$/);
  assert.deepEqual(brandPalette('#336699'), brandPalette('#336699'));
});

test('banners with any scene keep their text, QR and escaping; a photo replaces the scene', () => {
  const base = { preset: 'slate', heading: 'Ada <b>Lovelace</b>', lines: ['Engineer', 'Analytical'], qr: 'data:image/png;base64,AAAA', showQrCode: true };
  for (const scene of SCENE_IDS) for (const [width, height] of SIZES) {
    const svg = bannerSvg({ ...base, width, height, scene });
    assert.ok(wellFormed(svg), `${scene} ${width}x${height}`);
    assert.ok(svg.includes('Ada &lt;b&gt;Lovelace') && svg.includes('data:image/png;base64,AAAA'));
    assert.ok(!svg.includes('<b>'));
  }
  const withPhoto = bannerSvg({ ...base, width: 1920, height: 1080, scene: 'stage', photo: 'data:image/jpeg;base64,AAAA' });
  assert.ok(!withPhoto.includes('sc-cone'), 'the photo wins over the scene');
  const brand = bannerSvg({ ...base, width: 1920, height: 1080, preset: 'brand', brandColor: '#cc3366' });
  assert.ok(brand.includes(brandPalette('#cc3366')[0]));
  assert.equal(bannerSvg({ ...base, width: 1920, height: 1080 }), bannerSvg({ ...base, width: 1920, height: 1080, scene: 'circles' }), 'default stays the classic scene');
});

test('safe zones stay inside the frame', () => {
  for (const kind of ['meeting', 'linkedin', 'twitter'] as const) for (const side of ['left', 'right'] as const) {
    const zones = safeZones(kind, side); assert.ok(zones.length >= 1);
    for (const z of zones) { assert.ok(z.x >= 0 && z.y >= 0 && z.x + z.w <= 1.0001 && z.y + z.h <= 1.0001 && z.label); }
  }
  const [right] = safeZones('meeting', 'right'), [left] = safeZones('meeting', 'left');
  assert.ok(right.x < left.x, 'the person sits further left when the panel is on the right');
});
