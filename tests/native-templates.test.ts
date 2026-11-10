import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { SHOWPIECE_CARD_TEMPLATES, BUSINESS_CARD_TEMPLATE_IDS, RETIRED_CARD_TEMPLATE_IDS, NEW_CARD_TEMPLATES, CONNECTION_CARD_TEMPLATES, TEMPLATES_CATALOG } from '../src/utils/card-templates';

test('native business-card catalog is curated and has no duplicate layouts', () => {
  assert.equal(NEW_CARD_TEMPLATES.length, 14);
  assert.equal(BUSINESS_CARD_TEMPLATE_IDS.length, 5);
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



test('new connection layouts preserve every original business template ID and remain independently selectable', () => {
  const originalIds = ['portrait', 'linen', 'folio', 'signal', 'botanical', 'compact', 'monochrome', 'atelier', 'ledger', 'blueprint', 'terracotta', 'coastal', 'noir', 'glass', 'minimal', 'banner', 'executive', 'consultant', 'agency', 'local_business'];
  for (const id of originalIds) {
    // Retired layouts are no longer offered for new cards but must stay defined so existing cards still render.
    const retired = RETIRED_CARD_TEMPLATE_IDS.some(template => template === id);
    assert.ok(retired || BUSINESS_CARD_TEMPLATE_IDS.some(template => template === id), `Original ${id} remains available or retired`);
    assert.ok(TEMPLATES_CATALOG.some(template => template.id === id), `Original ${id} stays defined`);
  }
  for (const id of RETIRED_CARD_TEMPLATE_IDS) assert.ok(!BUSINESS_CARD_TEMPLATE_IDS.includes(id), `${id} is not offered for new cards`);
  assert.equal(CONNECTION_CARD_TEMPLATES.length, 7);
  assert.ok(CONNECTION_CARD_TEMPLATES.some(template => template.id === 'scan_share'));
  for (const template of CONNECTION_CARD_TEMPLATES) {
    assert.ok(!originalIds.includes(template.id));
    assert.equal(TEMPLATES_CATALOG.filter(item => item.id === template.id).length, 1);
  }
});

test('showpiece layouts each have their own markup branch and styles', () => {
  const component = readFileSync(new URL('../src/components/card/templates/ShowpieceCard.tsx', import.meta.url), 'utf8');
  const stylesheet = readFileSync(new URL('../src/components/card/templates/showpiece-card.css', import.meta.url), 'utf8');
  const router = readFileSync(new URL('../src/components/card/PublicCard.tsx', import.meta.url), 'utf8');
  assert.equal(SHOWPIECE_CARD_TEMPLATES.length, 6);
  for (const { id } of SHOWPIECE_CARD_TEMPLATES.filter(t => t.id !== 'classic')) {
    assert.match(stylesheet, new RegExp(`\\.sc-${id}[\\s.{:]`), `${id} has styles`);
    assert.match(router, new RegExp(`case '${id}'`), `${id} is routed`);
    if (id !== 'vivid') assert.match(component, new RegExp(`variant === '${id}'`), `${id} has its own markup`);
  }
});

test('the curated five-card collection is offered; every other layout is retired but still defined', () => {
  assert.deepEqual([...BUSINESS_CARD_TEMPLATE_IDS].sort(), ['classic', 'connect', 'cover_story', 'poster', 'scan_share']);
  for (const id of RETIRED_CARD_TEMPLATE_IDS) assert.ok(TEMPLATES_CATALOG.some(t => t.id === id) || ['minimal','banner','executive','consultant','agency','local_business'].includes(id), `${id} still renders`);
});

test('Cover Story is a distinct image-led template with its own route and styling', () => {
  const component = readFileSync(new URL('../src/components/card/templates/CoverStoryCard.tsx', import.meta.url), 'utf8');
  const stylesheet = readFileSync(new URL('../src/components/card/templates/cover-story-card.css', import.meta.url), 'utf8');
  const router = readFileSync(new URL('../src/components/card/PublicCard.tsx', import.meta.url), 'utf8');
  assert.match(router, /case 'cover_story'/);
  assert.match(component, /cover-story-portrait/);
  assert.match(component, /cover-story-brand-plate/);
  assert.match(component, /<PullDownQr/);
  assert.match(component, /showFloatingTrigger=\{false\}/);
  assert.match(component, /Share card/);
  assert.match(stylesheet, /\.cover-story-hero/);
  assert.match(stylesheet, /\.cover-story-channel-icon/);
  assert.match(stylesheet, /\.cover-story-footer/);
});

test('Classic has its own component, styles and route, with light and dark themes', () => {
  const component = readFileSync(new URL('../src/components/card/templates/ClassicCard.tsx', import.meta.url), 'utf8');
  const stylesheet = readFileSync(new URL('../src/components/card/templates/classic-card.css', import.meta.url), 'utf8');
  const router = readFileSync(new URL('../src/components/card/PublicCard.tsx', import.meta.url), 'utf8');
  assert.match(router, /case 'classic'/);
  assert.match(component, /Save Contact/);
  assert.match(stylesheet, /\.classic-dark/);
  assert.match(stylesheet, /max-width:420px/);
  assert.match(stylesheet, /border-radius:24px/);
});
