import test from 'node:test';
import assert from 'node:assert/strict';
import { approximateSignatureClient } from '../src/utils/signature-client-preview';

const html = '<div style="position:absolute;float:left;border-radius:12px;object-fit:cover;letter-spacing:1px;max-width:600px;background:#fffdf9;color:#211915;filter:blur(1px)">Safe</div>';

test('Gmail approximation strips fragile positioning without changing safe content', () => {
  const rendered = approximateSignatureClient(html, 'gmail');
  assert.ok(!rendered.includes('position:') && !rendered.includes('float:') && !rendered.includes('filter:'));
  assert.ok(rendered.includes('border-radius:12px') && rendered.includes('Safe'));
});

test('Outlook approximation removes CSS its Word renderer commonly ignores', () => {
  const rendered = approximateSignatureClient(html, 'outlook');
  for (const property of ['border-radius:', 'object-fit:', 'letter-spacing:', 'max-width:', 'filter:']) assert.ok(!rendered.includes(property), property);
  assert.ok(rendered.includes('Safe'));
});

test('dark-mode approximation inverts the signature surface and text', () => {
  const rendered = approximateSignatureClient(html, 'dark');
  assert.ok(rendered.includes('background:#202124'));
  assert.ok(rendered.includes('color:#f1f3f4'));
  assert.equal(approximateSignatureClient(html, 'live'), html);
});

