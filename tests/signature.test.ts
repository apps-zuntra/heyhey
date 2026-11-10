import test from 'node:test';
import assert from 'node:assert/strict';
import { isSignatureCampaignActive, signatureHtml, type SignatureOptions } from '../src/utils/signature';
import type { CompanySettings, Employee } from '../src/types';

const person = (over: Partial<Employee> = {}): Employee => ({
  id: '1', employee_id: 'E1', full_name: 'Ada Lovelace', slug: 'ada', job_title: 'Engineer', email: 'ada@example.com', phone: '+44 20 7946 0000',
  website_url: 'https://ada.dev', linkedin_url: 'https://linkedin.com/in/ada', whatsapp_number: '', calendar_url: 'https://cal.com/ada',
  profile_photo_url: 'https://cdn.example.com/ada.jpg', is_active: true, created_at: '', updated_at: '', ...over,
} as Employee);
const options = (over: Partial<SignatureOptions> = {}): SignatureOptions => ({ style: 'executive_banner', cardUrl: 'https://heyheyy.com/card/ada', assetBase: 'https://heyheyy.com', ...over });
const company = { id: 'c1', company_name: 'Analytical Co', logo_url: '', website: '', primary_color: '#2966cc', secondary_color: '#38bdf8', default_bio: '', default_theme: 'ivory' } as CompanySettings;

test('signature contains the card details as links, and real image icons instead of unicode glyphs', () => {
  const html = signatureHtml(person(), company, options());
  for (const part of ['Ada Lovelace', 'mailto:ada@example.com', 'tel:', 'https://ada.dev', 'https://cal.com/ada', 'https://heyheyy.com/card/ada']) assert.ok(html.includes(part), part);
  assert.ok(html.includes('https://heyheyy.com/email-icons/phone.png'), 'phone icon is an image on the live site');
  assert.ok(!/&#9742;|&#9993;|&#8599;/.test(html), 'no unicode symbol icons');
});

test('every table is borderless so site styles cannot draw boxes around it', () => {
  const html = signatureHtml(person(), company, options());
  const tables = html.match(/<table[^>]*>/g) || [];
  assert.ok(tables.length >= 2);
  for (const table of tables) assert.match(table, /border="0"/);
  assert.match(html, /border-collapse:collapse/);
});

test('user text is escaped and unsafe links are dropped', () => {
  const html = signatureHtml(person({
    full_name: '<img src=x onerror=alert(1)>', job_title: '"><script>alert(1)</script>', website_url: 'javascript:alert(1)',
    instagram_url: 'data:text/html,hi', custom_links: [{ label: '<b>Book</b>', url: 'https://cal.com/ada' }, { label: 'Bad', url: 'javascript:alert(1)' }],
  }), company, options());
  assert.ok(!html.includes('<script'), 'script tag escaped');
  assert.ok(!html.includes('<img src=x'), 'name escaped');
  assert.ok(!/href="javascript:/i.test(html) && !/href="data:/i.test(html), 'no javascript: or data: links');
  assert.ok(html.includes('&lt;b&gt;Book&lt;/b&gt;'), 'custom link label escaped');
  assert.ok(!html.includes('>Bad<'), 'unsafe custom link removed');
});

test('exported images and web links are HTTPS only', () => {
  const html = signatureHtml(person({
    profile_photo_url: 'http://cdn.example.com/ada.jpg',
    website_url: 'http://ada.dev',
    linkedin_url: 'http://linkedin.com/in/ada',
    custom_links: [{ label: 'Unsafe transport', url: 'http://example.com' }],
  }), { ...company, logo_url: 'http://cdn.example.com/logo.png' }, options({
    cardUrl: 'http://heyheyy.test/card/ada',
    promo: { text: 'Offer', url: 'http://example.com/offer', color: '#111111' },
  }));
  assert.ok(!/\b(?:src|href)="http:\/\//i.test(html), 'HTTP resources are omitted from exported HTML');
  assert.ok(!html.includes('Unsafe transport'));
});

test('hidden fields and privacy settings are respected', () => {
  const hidden = signatureHtml(person({ channel_visibility: { email: false, phone: false } } as Partial<Employee>), company, options());
  assert.ok(!hidden.includes('mailto:') && !hidden.includes('tel:'), 'private channels are not published');
  const off = signatureHtml(person(), company, options({ visibleFields: { website: false, location: false, linkedin: false } }));
  assert.ok(!off.includes('ada.dev') && !off.includes('linkedin.com'), 'toggled-off fields are removed');
});

test('accent: card accent is used by default, and light accents fall back to a dark circle so white glyphs stay visible', () => {
  assert.ok(signatureHtml(person({ accent_color: '#b83255' }), company, options()).includes('background-color:#b83255'));
  assert.ok(signatureHtml(person(), company, options({ accent: '#abd64d' })).includes('background-color:#1f2937'), 'lime -> ink circle');
  assert.ok(signatureHtml(person(), company, options({ accent: '#2966cc' })).includes('background-color:#2966cc'));
});

test('custom links become buttons, capped at three, and instagram shows as an icon', () => {
  const links = Array.from({ length: 5 }, (_, i) => ({ label: `Link ${i}`, url: `https://e.com/${i}` }));
  const html = signatureHtml(person({ custom_links: links, instagram_url: 'https://instagram.com/ada' }), company, options());
  assert.equal((html.match(/>Link \d</g) || []).length, 3);
  assert.ok(html.includes('email-icons/instagram.png') && html.includes('https://instagram.com/ada'));
  assert.ok(!signatureHtml(person({ custom_links: links }), company, options({ showCustomLinks: false })).includes('Link 0'));
});

test('compact and campaign layouts also render, with a promo banner when asked', () => {
  const compact = signatureHtml(person(), company, options({ style: 'modern_compact' }));
  assert.match(compact, /border-left:3px solid/);
  const promo = signatureHtml(person(), company, options({ style: 'promo_strip', promo: { text: 'Join us', url: 'https://heyheyy.com', color: '#111111' } }));
  assert.ok(promo.includes('Join us'));
});

test('campaign image is date-gated, linked with HTTPS only, and escapes every user value', () => {
  const campaign = {
    imageUrl: 'https://cdn.example.com/banner.png?offer=1&source=email',
    linkUrl: 'https://example.com/event?name=<launch>',
    altText: 'Join <Launch> & meet us',
    startDate: '2026-11-01',
    endDate: '2026-11-30',
  };
  const active = signatureHtml(person(), company, options({ campaign, now: '2026-11-15' }));
  assert.ok(active.includes('cdn.example.com/banner.png?offer=1&amp;source=email'));
  assert.ok(active.includes('example.com/event?name=%3Claunch%3E'));
  assert.ok(active.includes('alt="Join &lt;Launch&gt; &amp; meet us"'));
  assert.ok(!active.includes('<Launch>'));
  assert.ok(!signatureHtml(person(), company, options({ campaign, now: '2026-10-31' })).includes('banner.png'));
  assert.ok(!signatureHtml(person(), company, options({ campaign, now: '2026-12-01' })).includes('banner.png'));
  assert.equal(isSignatureCampaignActive(campaign, '2026-11-01'), true, 'start is inclusive');
  assert.equal(isSignatureCampaignActive(campaign, '2026-11-30'), true, 'end is inclusive');
});

test('campaign image and link reject non-HTTPS destinations', () => {
  const html = signatureHtml(person(), company, options({ campaign: { imageUrl: 'http://cdn.example.com/banner.png', linkUrl: 'javascript:alert(1)', altText: 'Unsafe' }, now: '2026-11-15' }));
  assert.ok(!html.includes('banner.png') && !html.includes('javascript:'));
});
