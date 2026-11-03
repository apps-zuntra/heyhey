import { test } from 'node:test';
import assert from 'node:assert/strict';
import { claimEmail, claimLink, newClaimToken, otpEmail, sendMail } from '../supabase/functions/_shared/mail';

test('claim email escapes names and only links to our own /claim page', () => {
  const link = claimLink('https://heyheyy.com/', 'abc_DEF-123');
  assert.equal(link, 'https://heyheyy.com/claim/abc_DEF-123');
  const mail = claimEmail({ to: 'a@x.test', name: '<script>alert(1)</script>', event: 'Expo "26" & Co', link });
  assert.ok(!mail.html.includes('<script>'));
  assert.ok(mail.html.includes('&lt;script&gt;') && mail.html.includes('Expo &quot;26&quot; &amp; Co'));
  assert.ok(mail.html.includes(link) && mail.text.includes(link));
  assert.match(mail.html, /ignore this email/);
});

test('the code email carries the code and a never-share warning, escaped', () => {
  const mail = otpEmail({ to: 'a@x.test', name: 'Ada <b>', code: '042 913' });
  assert.ok(mail.subject.includes('042 913') && mail.text.includes('Never share it'));
  assert.ok(!mail.html.includes('Ada <b>'));
});

test('claim tokens are long, URL-safe and different every time', () => {
  const tokens = new Set(Array.from({ length: 50 }, () => newClaimToken()));
  assert.equal(tokens.size, 50);
  for (const token of tokens) assert.match(token, /^[A-Za-z0-9_-]{43}$/);
});

test('sending uses the provider API, hides nothing in the URL, and surfaces a refusal without leaking the key', async () => {
  const calls: { url: string; init: RequestInit }[] = [];
  const ok = async (url: string | URL | Request, init?: RequestInit) => { calls.push({ url: String(url), init: init! }); return new Response('{}', { status: 200 }); };
  await sendMail({ to: 'a@x.test', subject: 's', html: '<p>h</p>', text: 't' }, { apiKey: 'key_secret', from: 'HeyHeyy <c@x.test>' }, ok as typeof fetch);
  assert.equal(calls[0].url, 'https://api.resend.com/emails');
  assert.equal((calls[0].init.headers as Record<string, string>).authorization, 'Bearer key_secret');
  assert.deepEqual(JSON.parse(calls[0].init.body as string).to, ['a@x.test']);
  const refuse = async () => new Response('{"message":"domain not verified key_secret"}', { status: 403 });
  await assert.rejects(sendMail({ to: 'a@x.test', subject: 's', html: '', text: '' }, { apiKey: 'key_secret', from: 'f' }, refuse as typeof fetch), (e: Error) => /403/.test(e.message) && !e.message.includes('key_secret'));
});

import { emailMatchesHint } from '../src/utils/claim';
test('a typed email is checked against the hint before an account is created', () => {
  assert.equal(emailMatchesHint('Ada@Example.test', 'a***@example.test'), true);
  assert.equal(emailMatchesHint('bob@example.test', 'a***@example.test'), false);
  assert.equal(emailMatchesHint('ada@other.test', 'a***@example.test'), false);
  assert.equal(emailMatchesHint('nonsense', 'a***@example.test'), false);
});
