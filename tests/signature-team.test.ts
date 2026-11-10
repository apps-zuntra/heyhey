import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_SIGNATURE_SETTINGS, mergeSignatureSettings, sanitizeSignatureSettings, sanitizeTeamSignatureTemplate } from '../src/utils/signature-settings';

const personal = sanitizeSignatureSettings({
  ...DEFAULT_SIGNATURE_SETTINGS,
  sigStyle: 'modern_compact',
  signatureSize: 'small',
  pickedAccent: '#112233',
  saveLabel: 'My card',
  visibleFields: { email: false },
});
const team = sanitizeTeamSignatureTemplate({
  enabled: true,
  settings: { ...DEFAULT_SIGNATURE_SETTINGS, sigStyle: 'promo_strip', signatureSize: 'large', pickedAccent: '#445566', saveLabel: 'Team card' },
  allowedOverrides: ['fields', 'button'],
});

test('a team template supplies layout and brand while allowed card groups override it', () => {
  const effective = mergeSignatureSettings(personal, team);
  assert.equal(effective.sigStyle, 'promo_strip');
  assert.equal(effective.signatureSize, 'large');
  assert.equal(effective.pickedAccent, '#445566');
  assert.equal(effective.saveLabel, 'My card');
  assert.equal(effective.visibleFields.email, false);
});

test('locked personal settings are preserved and return when the team template is disabled', () => {
  const locked = mergeSignatureSettings(personal, { ...team, allowedOverrides: [] });
  assert.equal(locked.saveLabel, 'Team card');
  assert.equal(locked.sigStyle, 'promo_strip');
  const restored = mergeSignatureSettings(personal, { ...team, enabled: false });
  assert.deepEqual(restored, personal);
});

test('team sanitizing drops unknown override groups and unknown nested settings', () => {
  const clean = sanitizeTeamSignatureTemplate({ enabled: true, settings: { ...DEFAULT_SIGNATURE_SETTINGS, unknown: '<script>' }, allowedOverrides: ['layout', 'layout', 'unknown'] });
  assert.deepEqual(clean.allowedOverrides, ['layout']);
  assert.ok(!('unknown' in clean.settings));
});

