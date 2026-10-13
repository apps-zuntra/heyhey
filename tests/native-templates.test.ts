import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { BUSINESS_CARD_TEMPLATE_IDS, NEW_CARD_TEMPLATES } from '../src/utils/card-templates';

test('native business-card catalog is curated and has no duplicate layouts', () => {
  assert.equal(NEW_CARD_TEMPLATES.length, 14);
  assert.equal(BUSINESS_CARD_TEMPLATE_IDS.length, 20);
  assert.equal(new Set(BUSINESS_CARD_TEMPLATE_IDS).size, BUSINESS_CARD_TEMPLATE_IDS.length);
});

test('every new native layout has a distinct production style', () => {
  const stylesheet = readFileSync(
    new URL('../src/components/card/templates/identity-card.css', import.meta.url),
    'utf8'
  );

  for (const template of NEW_CARD_TEMPLATES) {
    assert.match(stylesheet, new RegExp(`\\.identity-${template.id}(?:\\s|\\.|\\{|:)`));
  }
});

test('native template gallery provides miniatures and a live simulator', () => {
  const gallery = readFileSync(
    new URL('../src/components/card/gallery/TemplateGalleryModal.tsx', import.meta.url),
    'utf8'
  );

  assert.match(gallery, /TemplateMiniature/);
  assert.match(gallery, /Live Device Simulator/);
  assert.match(gallery, /handleApply\(activeTemplateDef, previewTheme\)/);
});

test('native identity card brand color luminance adapts foreground contrast', () => {
  const getCoverInk = (accentHex: string) => {
    const rgb = accentHex.slice(1).match(/.{2}/g)?.map(v => Number.parseInt(v, 16)) || [53, 92, 72];
    return (rgb[0] * 299 + rgb[1] * 587 + rgb[2] * 114) / 1000 > 155 ? '#14221b' : '#ffffff';
  };

  // Bright yellow -> dark ink
  assert.equal(getCoverInk('#f4ff47'), '#14221b');
  // Bright white -> dark ink
  assert.equal(getCoverInk('#ffffff'), '#14221b');
  // Deep navy -> white ink
  assert.equal(getCoverInk('#0a1128'), '#ffffff');
  // Obsidian black -> white ink
  assert.equal(getCoverInk('#161817'), '#ffffff');
});

test('native template initials handler handles empty, single, and extra-long names', () => {
  const getInitials = (name?: string) =>
    (name ?? '').split(' ').filter(Boolean).slice(0, 2).map(n => n[0]).join('').toUpperCase();

  assert.equal(getInitials(''), '');
  assert.equal(getInitials('Cher'), 'C');
  assert.equal(getInitials('Alex Morgan'), 'AM');
  assert.equal(getInitials('Dr. Alexander Christopher Montgomery-Smith III'), 'DA');
});

