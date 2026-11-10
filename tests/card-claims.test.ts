import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';

// The whole claim flow on the real migration chain: mint link, mail code, verify, sign in, hand over the card.
const db = new PGlite();
let owner = '', eve = '', ada = '', workspaceId = '', eventId = '', claimId = '', cardId = '', slug = '';
const RAW = 'tok_' + 'a'.repeat(43);
const rpc = async (name: string, args: unknown[]) => (await db.query<{ r: any }>(`select ${name}(${args.map((_, i) => `$${i + 1}`).join(',')}) as r`, args)).rows[0].r;
const q = async (sql: string, params: unknown[] = []) => (await db.query<any>(sql, params)).rows;

before(async () => {
  const schema = readFileSync('supabase/migrations/20260926_full_setup_custom_auth.sql', 'utf8').replace('CREATE EXTENSION IF NOT EXISTS pgcrypto SCHEMA extensions;', '');
  await db.exec(`create role anon; create role authenticated; create role service_role bypassrls; create schema auth; create table auth.users(id uuid primary key); create schema extensions;
    create function extensions.gen_random_bytes(n int) returns bytea language sql as $$select decode(substr(md5(random()::text)||md5(clock_timestamp()::text),1,n*2),'hex')$$;
    create function extensions.gen_salt(t text,n int) returns text language sql as $$select md5(random()::text)$$;
    create function extensions.crypt(v text,s text) returns text language sql as $$select md5(v)$$;
    create function extensions.digest(v text,algorithm text) returns bytea language sql as $$select decode(md5(v),'hex')$$;`);
  await db.exec(schema);
  for (const file of ['20261030_harden_anonymous_rpcs', '20261107_event_checkin_feedback', '20261108_import_registrations', '20261109_event_attendee_cards', '20261110_card_claims']) {
    await db.exec(readFileSync(`supabase/migrations/${file}.sql`, 'utf8'));
  }
  owner = (await rpc('zuntra_register', ['o@example.test', 'very-secure-password', 'Owner', ''])).token;
  eve = (await rpc('zuntra_register', ['eve@example.test', 'very-secure-password', 'Eve', ''])).token;
  ada = (await rpc('zuntra_register', ['ada@example.test', 'very-secure-password', 'Ada Lovelace', ''])).token;
  workspaceId = (await rpc('zuntra_create_workspace', [owner, 'Expo Co', 'expo-co', 'business', '#111111', '#222222', 'ivory'])).id;
  eventId = await rpc('zuntra_create_event', [owner, workspaceId, { title: 'Expo', slug: 'expo-claims', is_public: true }]);
  await db.query("select zuntra_register_event($1,'Ada Lovelace','ada@example.test','Analytical','general')", [eventId]);
  await rpc('zuntra_create_event_cards', [owner, eventId]);
  cardId = (await q('select card_id from zuntra_registrations where event_id=$1', [eventId]))[0].card_id;
  slug = (await q('select slug from zuntra_cards where id=$1', [cardId]))[0].slug;
});
after(() => db.close());

test('only an admin can prepare claims, and nothing secret comes back', async () => {
  await assert.rejects(db.query('select * from zuntra_prepare_card_claims($1,$2)', [eve, eventId]), /denied|permission/i);
  const rows = (await db.query<any>('select * from zuntra_prepare_card_claims($1,$2)', [owner, eventId])).rows;
  assert.equal(rows.length, 1);
  assert.deepEqual(Object.keys(rows[0]).sort(), ['claim_id', 'email', 'event_title', 'name']);
  claimId = rows[0].claim_id;
  await rpc('zuntra_set_claim_token', [claimId, RAW]);
  assert.equal((await db.query<any>('select * from zuntra_prepare_card_claims($1,$2)', [owner, eventId])).rows.length, 1, 'a token alone does not count as sent');
  await rpc('zuntra_mark_claim_sent', [claimId]);
  assert.equal((await db.query<any>('select * from zuntra_prepare_card_claims($1,$2)', [owner, eventId])).rows.length, 0, 'sent ones are not returned again');
  const stored = (await q('select token_hash from zuntra_card_claims'))[0].token_hash;
  assert.notEqual(stored, RAW, 'only a hash is stored');
  assert.deepEqual(await rpc('zuntra_card_claim_status', [owner, eventId]), { with_card: 1, unsent: 0, sent: 1, claimed: 0 });
});

test('the preview works for the real link only and hides the email', async () => {
  const preview = await rpc('zuntra_claim_preview', [RAW]);
  assert.equal(preview.name, 'Ada Lovelace'); assert.equal(preview.event, 'Expo'); assert.equal(preview.email_hint, 'a***@example.test');
  assert.ok(!JSON.stringify(preview).includes('ada@example.test'));
  for (const bad of ['', 'short', 'tok_' + 'b'.repeat(43)]) await assert.rejects(rpc('zuntra_claim_preview', [bad]), /no longer valid/);
});

test('codes: throttled, five tries, expire, and a wrong try does not unlock anything', async () => {
  const first = await rpc('zuntra_claim_issue_otp', [RAW]);
  assert.equal(first.email, 'ada@example.test'); assert.match(first.otp, /^\d{6}$/);
  await assert.rejects(rpc('zuntra_claim_issue_otp', [RAW]), /wait a minute/);
  const wrong = first.otp === '000000' ? '111111' : '000000';
  const miss = await rpc('zuntra_claim_verify_otp', [RAW, wrong]);
  assert.equal(miss.ok, false); assert.equal(miss.attempts_left, 4); assert.ok(!miss.grant);
  for (let i = 0; i < 4; i++) await rpc('zuntra_claim_verify_otp', [RAW, wrong]);
  const locked = await rpc('zuntra_claim_verify_otp', [RAW, first.otp]);
  assert.equal(locked.ok, false, 'after five wrong tries even the right code is refused'); assert.match(locked.message, /Too many/);
  // a new code after a minute starts clean; an old one no longer works
  await db.query("update zuntra_card_claims set last_otp_at = now() - interval '2 minutes'");
  const second = await rpc('zuntra_claim_issue_otp', [RAW]);
  if (second.otp !== first.otp) assert.equal((await rpc('zuntra_claim_verify_otp', [RAW, first.otp])).ok, false);
  await db.query("update zuntra_card_claims set otp_expires_at = now() - interval '1 minute'");
  assert.match((await rpc('zuntra_claim_verify_otp', [RAW, second.otp])).message, /expired/);
  // five codes a day at most
  for (let i = 0; i < 5; i++) { await db.query("update zuntra_card_claims set last_otp_at = now() - interval '2 minutes'"); try { await rpc('zuntra_claim_issue_otp', [RAW]); } catch { break; } }
  await db.query("update zuntra_card_claims set last_otp_at = now() - interval '2 minutes'");
  await assert.rejects(rpc('zuntra_claim_issue_otp', [RAW]), /Too many codes/);
  await db.query("update zuntra_card_claims set otp_window_start = now() - interval '25 hours', last_otp_at = now() - interval '2 minutes'");
});

test('finishing needs the code, then the right account; then the card is theirs and the link is dead', async () => {
  const { otp } = await rpc('zuntra_claim_issue_otp', [RAW]);
  await assert.rejects(rpc('zuntra_claim_complete', [RAW, 'f'.repeat(32), ada]), /Confirm your email/);
  const verified = await rpc('zuntra_claim_verify_otp', [RAW, otp]);
  assert.equal(verified.ok, true); assert.match(verified.grant, /^[0-9a-f]{32}$/);
  await assert.rejects(rpc('zuntra_claim_complete', [RAW, 'f'.repeat(32), ada]), /Confirm your email/, 'a guessed grant is refused');
  await assert.rejects(rpc('zuntra_claim_complete', [RAW, verified.grant, eve]), /email address this card was sent to/, 'someone else\'s account cannot take it');
  await assert.rejects(rpc('zuntra_claim_complete', [RAW, verified.grant, 'not-a-session-token-xxxxxxxxxxxxxxxx']), /./);
  assert.equal((await q('select org_id from zuntra_cards where id=$1', [cardId]))[0].org_id, workspaceId, 'nothing moved yet');
  const done = await rpc('zuntra_claim_complete', [RAW, verified.grant, ada]);
  assert.equal(done.slug, slug);
  const owned = await q('select w.id from zuntra_workspaces w join zuntra_workspace_members m on m.workspace_id=w.id join zuntra_user_accounts u on u.id=m.user_id where u.email=$1 and m.role=$2', ['ada@example.test', 'owner']);
  assert.equal(owned.length, 1); assert.equal(done.workspace_id, owned[0].id);
  assert.equal((await q('select org_id from zuntra_cards where id=$1', [cardId]))[0].org_id, done.workspace_id);
  await assert.rejects(rpc('zuntra_claim_preview', [RAW]), /no longer valid/);
  await assert.rejects(rpc('zuntra_claim_complete', [RAW, verified.grant, ada]), /no longer valid/);
  assert.deepEqual(await rpc('zuntra_card_claim_status', [owner, eventId]), { with_card: 1, unsent: 0, sent: 0, claimed: 1 });
});

test('after the hand-over the badge QR still checks the person in at the door', async () => {
  const res = await rpc('zuntra_check_in', [owner, eventId, `card:${slug}`]);
  assert.equal(res.email, 'ada@example.test');
});

test('expired links die, and the secret-minting functions are not callable from a browser', async () => {
  await db.query("update zuntra_card_claims set status='pending', token_hash=encode(extensions.digest($1,'sha256'),'hex'), expires_at=now()-interval '1 day'", [RAW]);
  await assert.rejects(rpc('zuntra_claim_preview', [RAW]), /no longer valid/);
  const priv = async (fn: string, role: string) => (await db.query<any>(`select has_function_privilege('${role}','${fn}','execute') as ok`)).rows[0].ok;
  for (const fn of ['zuntra_claim_issue_otp(text)', 'zuntra_set_claim_token(uuid,text)', 'zuntra_find_claim(text)', 'zuntra_mark_claim_sent(uuid)']) {
    assert.equal(await priv(fn, 'anon'), false, `${fn} not for anon`);
    assert.equal(await priv(fn, 'authenticated'), false, `${fn} not for signed-in users`);
  }
  assert.equal(await priv('zuntra_claim_issue_otp(text)', 'service_role'), true);
});
