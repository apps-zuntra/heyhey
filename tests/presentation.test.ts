import test from 'node:test';
import assert from 'node:assert/strict';
import { signatureHtml } from '../src/utils/signature';
import { bannerSvg } from '../src/utils/banner';
import { safeWebUrl, safeMailtoUrl, safeTelUrl, safeWhatsappUrl, resolveCardCompanyName, createInitialsAvatar } from '../src/utils/presentation';
import type { Employee, CompanySettings } from '../src/types';
const employee = { full_name: 'Alex <script>alert(1)</script>', job_title: 'Director', email: 'hidden@example.com', phone: '123456', profile_photo_url: 'javascript:alert(1)', channel_visibility: { email: false, phone: false } } as Employee;
const company = { company_name: 'Brand & Co', primary_color: '#355c48' } as CompanySettings;
test('signatures escape user content, reject unsafe images and honor privacy', () => {
    const html = signatureHtml(employee, company, { style: 'executive_banner', cardUrl: 'https://example.com/card/alex', promo: { text: '<img onerror=alert(1)>', url: 'javascript:alert(1)', color: '#355c48' } });
    assert.ok(!html.includes('<script>')); assert.ok(!html.includes('javascript:')); assert.ok(!html.includes('hidden@example.com')); assert.ok(!html.includes('123456')); assert.ok(html.includes('&lt;script&gt;'));
});
test('each signature style produces a different export', () => {
    const html = ['executive_banner', 'modern_compact', 'promo_strip'].map(style => signatureHtml(employee, company, { style: style as any, cardUrl: 'https://example.com', promo: { text: 'Meet us', url: 'https://example.com', color: '#355c48' } }));
    assert.equal(new Set(html).size, 3);
});
test('banner export contains its real QR image and honors the details panel', () => {
    const options = { width: 1584, height: 396, preset: 'slate', heading: 'Alex & Co', lines: ['Director', 'Studio', 'example.com/card/alex', 'extra'], qr: 'data:image/png;base64,abc', showQrCode: true };
    const svg = bannerSvg(options); assert.ok(svg.includes('width="1584"')); assert.ok(svg.includes(options.qr)); assert.ok(svg.includes('Alex &amp; Co')); assert.ok(svg.includes('Director'));
    const hidden = bannerSvg({ ...options, lines: [], showQrCode: false }); assert.ok(!hidden.includes(options.qr)); assert.ok(!hidden.includes('Director'));
});
test('meeting background shows up to four lines, a caption, the chosen side and only safe images', () => {
    const base = { width: 1920, height: 1080, preset: 'studio', heading: 'Alex', lines: ['One', 'Two', 'Three', 'Four', 'Five'], qr: 'data:image/png;base64,abc', showQrCode: true, scanLabel: 'Scan me' };
    const right = bannerSvg({ ...base, side: 'right' }); const left = bannerSvg({ ...base, side: 'left' });
    assert.ok(right.includes('Four') && !right.includes('Five')); assert.ok(right.includes('SCAN ME'));
    const x = (svg: string) => Number(/<rect x="(\d+)" y="\d+" width="480"/.exec(svg)?.[1]);
    assert.ok(x(left) < 960 && x(right) > 960);
    const unsafe = bannerSvg({ ...base, photo: 'https://evil.example/x.png', logo: 'javascript:alert(1)' });
    assert.ok(!unsafe.includes('evil.example') && !unsafe.includes('javascript:'));
    const withPhoto = bannerSvg({ ...base, photo: 'data:image/jpeg;base64,AAAA', logo: 'data:image/png;base64,BBBB' });
    assert.ok(withPhoto.includes('data:image/jpeg;base64,AAAA') && withPhoto.includes('data:image/png;base64,BBBB'));
    const long = bannerSvg({ ...base, heading: 'A very long heading that will never fit inside the details panel at all' }); assert.ok(long.includes('…'));
});
import { generateVCardString } from '../src/utils/vcard';
test('web destinations allow http and https only and normalize schemeless urls', () => {
    assert.equal(safeWebUrl('javascript:alert(1)'), '');
    assert.equal(safeWebUrl('JaVaScRiPt:alert(1)'), '');
    assert.equal(safeWebUrl('   javascript:alert(1)   '), '');
    assert.equal(safeWebUrl('data:text/html,hi'), '');
    assert.equal(safeWebUrl('vbscript:msgbox(1)'), '');
    assert.equal(safeWebUrl('https://example.com'), 'https://example.com/');
    assert.equal(safeWebUrl('http://example.com/page'), 'http://example.com/page');
    assert.equal(safeWebUrl('linkedin.com/in/alex'), 'https://linkedin.com/in/alex');
    assert.equal(safeWebUrl('company.com/team'), 'https://company.com/team');
});
test('channel sanitizers validate email, tel, and whatsapp URLs', () => {
    assert.equal(safeMailtoUrl('test@example.com'), 'mailto:test@example.com');
    assert.equal(safeMailtoUrl('invalid-email'), '');
    assert.equal(safeMailtoUrl('javascript:alert(1)'), '');
    assert.equal(safeTelUrl('+1 (555) 019-2834'), 'tel:+15550192834');
    assert.equal(safeTelUrl('abc-no-digits'), '');
    assert.equal(safeTelUrl('javascript:alert(1)'), '');
    assert.equal(safeWhatsappUrl('+1 (555) 019-2834'), 'https://wa.me/15550192834');
    assert.equal(safeWhatsappUrl('12'), ''); // too short
});
test('vcard generation omits unsanitized URLs and does not fallback to raw values', () => {
    const malicious = { ...employee, website_url: 'javascript:alert(1)', linkedin_url: 'JaVaScRiPt:alert(2)', channel_visibility: { website: true, linkedin: true } };
    const vcard = generateVCardString(malicious, company);
    assert.ok(!vcard.includes('javascript:'));
    assert.ok(!vcard.includes('JaVaScRiPt:'));
    assert.ok(!vcard.includes('URL;type=WORK:'));
    assert.ok(!vcard.includes('X-SOCIALPROFILE;type=linkedin:'));
});
test('vcard generation succeeds without company settings', () => {
    const vcard = generateVCardString(employee, null);
    assert.ok(vcard.includes('BEGIN:VCARD'));
    assert.ok(vcard.includes('FN:Alex'));
    assert.ok(vcard.includes('END:VCARD'));
});

import { NEW_CARD_TEMPLATES } from '../src/utils/card-templates';
import { widgetHtml } from '../src/utils/widget';
test('widget exports are self-contained and escape profile content', () => {
    const html = widgetHtml(employee, { url: 'https://example.com/card/alex', style: 'floating_badge', theme: 'light', position: 'bottom-right', brand: '#355c48', qr: '' });
    assert.ok(!html.includes('<script')); assert.ok(!html.includes('widget.js')); assert.ok(html.includes('&lt;script&gt;')); assert.ok(html.includes('position:fixed'));
    const embed = widgetHtml(employee, { url: 'https://example.com/card/alex', style: 'full_frame', theme: 'light', position: 'bottom-right', brand: '#355c48', qr: '' }); assert.ok(embed.startsWith('<iframe')); assert.ok(!embed.includes('title="Alex <script>'));
});
test('new template catalog has fourteen unique usable template IDs', () => {
    assert.equal(NEW_CARD_TEMPLATES.length, 14); assert.equal(new Set(NEW_CARD_TEMPLATES.map(t => t.id)).size, 14);
    assert.ok(NEW_CARD_TEMPLATES.every(t => t.name && t.tagline && t.features.length));
});
test('resolveCardCompanyName filters out raw workspace containers and respects overrides', () => {
    assert.equal(resolveCardCompanyName({ company_name: 'Zuntra Digital' }, { company_name: "Praneethsivala's Workspace" }), 'Zuntra Digital');
    assert.equal(resolveCardCompanyName({}, { company_name: "Praneethsivala's Workspace" }), '');
    assert.equal(resolveCardCompanyName({}, { company_name: "Praneeth's Workspace" }), '');
    assert.equal(resolveCardCompanyName({}, { company_name: "SIVA's personal space" }), '');
    assert.equal(resolveCardCompanyName({}, { company_name: 'Form & Field' }), 'Form & Field');
});
test('createInitialsAvatar generates self-contained data URL without external requests', () => {
    const avatar = createInitialsAvatar('Alex Morgan');
    assert.ok(avatar.startsWith('data:image/svg+xml;utf8,'));
    assert.ok(avatar.includes('AM'));
    assert.ok(!avatar.includes('dicebear'));

    const single = createInitialsAvatar('Cher');
    assert.ok(single.includes('CH'));

    const empty = createInitialsAvatar('');
    assert.ok(empty.startsWith('data:image/svg+xml;utf8,'));

    const escaped = createInitialsAvatar('<script>alert(1)</script>');
    assert.ok(!escaped.includes('<script>'));
});

