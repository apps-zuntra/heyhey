import test from 'node:test';
import assert from 'node:assert/strict';
import { generateKeyPairSync, createVerify } from 'node:crypto';
import { buildPass, hexColor, parseServiceAccount, publicImageUrl, signSaveJwt, walletObjectId } from '../supabase/functions/_shared/google-wallet';

const options = { issuerId: '3388000000012345', siteUrl: 'https://heyheyy.com/' };

test('pass carries card details, QR to the public card and safe colours', () => {
  const { genericObject, cardUrl } = buildPass({
    id: 'abc-123', slug: 'ada-lovelace', full_name: 'Ada Lovelace', job_title: 'Engineer', company_name: 'Analytical',
    email: 'ada@example.com', phone: '+44 20 7946 0000', website: 'ada.dev', accent_color: '#0f766e',
    avatar_url: 'http://insecure.example/a.png',
  }, options);
  assert.equal(cardUrl, 'https://heyheyy.com/card/ada-lovelace');
  assert.equal(genericObject.barcode.value, cardUrl);
  assert.equal(genericObject.header.defaultValue.value, 'Ada Lovelace');
  assert.equal(genericObject.hexBackgroundColor, '#0f766e');
  assert.equal(genericObject.logo.sourceUri.uri, 'https://heyheyy.com/icons/heyheyy-512.png', 'http avatars are replaced');
  const uris = genericObject.linksModuleData.uris.map(u => u.uri);
  assert.ok(uris.includes('https://ada.dev/') && uris.includes('mailto:ada@example.com') && uris.includes('tel:+442079460000'));
});

test('empty and unsafe values are dropped, ids are wallet-safe', () => {
  assert.equal(hexColor('red'), '#2563eb');
  assert.equal(publicImageUrl('data:image/png;base64,AAAA'), '');
  assert.equal(walletObjectId('1', { slug: 'a b/c' }), '1.card_a_b_c');
  const { genericObject } = buildPass({ slug: 'x', website: 'javascript:alert(1)' }, options);
  assert.deepEqual(genericObject.linksModuleData.uris.map(u => u.id), ['card']);
  assert.deepEqual(genericObject.textModulesData, []);
});

test('save JWT is a valid RS256 token with the class and object inside', async () => {
  const { privateKey, publicKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
  const pem = privateKey.export({ type: 'pkcs8', format: 'pem' }).toString();
  const account = parseServiceAccount(JSON.stringify({ client_email: 'wallet@proj.iam.gserviceaccount.com', private_key: pem.replace(/\n/g, '\\n') }));
  const jwt = await signSaveJwt(buildPass({ slug: 'ada', full_name: 'Ada' }, options), account, ['https://heyheyy.com'], 1700000000);
  const [h, p, s] = jwt.split('.');
  const claims = JSON.parse(Buffer.from(p, 'base64url').toString());
  assert.equal(claims.aud, 'google');
  assert.equal(claims.typ, 'savetowallet');
  assert.equal(claims.payload.genericObjects[0].classId, claims.payload.genericClasses[0].id);
  const verifier = createVerify('RSA-SHA256').update(`${h}.${p}`);
  assert.ok(verifier.verify(publicKey, Buffer.from(s, 'base64url')));
});
