import test from 'node:test';
import assert from 'node:assert/strict';
import { signatureQualityChecks } from '../src/utils/signature-quality';

const byKey = (html: string, over: Partial<Parameters<typeof signatureQualityChecks>[0]> = {}) => Object.fromEntries(
  signatureQualityChecks({ html, hasContactMethod: true, ...over }).map((check) => [check.key, check]),
);

test('signature preflight passes ordinary safe HTML', () => {
  const checks = byKey('<div style="font-size:12px"><img src="https://cdn.example/a.png" alt="Portrait"></div>', { logoWidth: 600 });
  assert.ok(Object.values(checks).every((check) => check.passed));
});

test('signature preflight reports every production risk with a fix hint', () => {
  const checks = byKey(`<div style="font-size:10px"><img src="http://cdn.example/a.png"></div>${'x'.repeat(103_000)}`, {
    logoWidth: 601,
    hasContactMethod: false,
  });
  assert.deepEqual(Object.values(checks).filter((check) => !check.passed).map((check) => check.key), [
    'html-size', 'logo-width', 'alt-text', 'https-images', 'contact-method', 'text-size',
  ]);
  assert.ok(Object.values(checks).every((check) => check.hint.length > 10));
});

