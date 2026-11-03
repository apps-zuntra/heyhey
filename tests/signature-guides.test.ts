import test from 'node:test';
import assert from 'node:assert/strict';
import { SIGNATURE_INSTALL_GUIDES } from '../src/components/signature/SignatureInstallGuides';

test('install guides cover Gmail, both Outlook clients and Apple Mail with exact actions and quirks', () => {
  assert.deepEqual(Object.keys(SIGNATURE_INSTALL_GUIDES), ['gmail', 'outlook-new', 'outlook-classic', 'apple-mail']);
  for (const guide of Object.values(SIGNATURE_INSTALL_GUIDES)) {
    assert.ok(guide.steps.length >= 6);
    assert.match(guide.steps[0], /Copy formatted signature/);
    assert.match(guide.helpUrl, /^https:\/\//);
    assert.ok(guide.quirk.length > 30);
  }
  assert.match(SIGNATURE_INSTALL_GUIDES.gmail.quirk, /clips/i);
  assert.match(SIGNATURE_INSTALL_GUIDES['outlook-new'].quirk, /CSS/i);
  assert.match(SIGNATURE_INSTALL_GUIDES['outlook-classic'].quirk, /Word rendering engine/i);
  assert.match(SIGNATURE_INSTALL_GUIDES['apple-mail'].quirk, /dark mode/i);
});

