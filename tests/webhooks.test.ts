import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { buildWebhookRequest, isSafeWebhookUrl, sendWebhook, signWebhook } from '../supabase/functions/_shared/webhook';

const URL_CASES: [string, boolean][] = [
  ['https://hooks.zapier.com/hooks/catch/123/abc/', true],
  ['https://example.com', true],
  ['https://example.com:443/path?x=1', true],
  ['https://sub.domain.example.co.uk/a', true],
  ['http://example.com/x', false],
  ['https://localhost/x', false],
  ['https://api.localhost/x', false],
  ['https://127.0.0.1/x', false],
  ['https://10.0.0.5/x', false],
  ['https://169.254.169.254/latest/meta-data', false],
  ['https://[::1]/x', false],
  ['https://printer.local/x', false],
  ['https://db.internal/x', false],
  ['https://example.com:8443/x', false],
  ['https://user:pass@example.com/x', false],
  ['https://example/x', false],
  ['https://exa mple.com/x', false],
  ['ftp://example.com', false],
  ['', false],
];

test('webhook URLs must be public https addresses', () => {
  for (const [url, ok] of URL_CASES) assert.equal(isSafeWebhookUrl(url), ok, url);
  assert.equal(isSafeWebhookUrl(`https://example.com/${'a'.repeat(500)}`), false);
});

test('the signature matches an independent HMAC and covers the timestamp and body', async () => {
  const expected = createHmac('sha256', 'whsec_test').update('1700000000.{"a":1}').digest('hex');
  assert.equal(await signWebhook('whsec_test', '1700000000', '{"a":1}'), expected);
  const request = await buildWebhookRequest({ id: 7, event: 'lead.created', payload: { a: 1 } }, 'whsec_test', 1700000000);
  assert.equal(request.body, '{"a":1}');
  assert.equal(request.headers['x-heyheyy-signature'], `sha256=${expected}`);
  assert.equal(request.headers['x-heyheyy-timestamp'], '1700000000');
  assert.equal(request.headers['x-heyheyy-delivery'], '7');
  assert.equal(request.headers['x-heyheyy-event'], 'lead.created');
  assert.notEqual(await signWebhook('other', '1700000000', '{"a":1}'), expected);
});

test('sending reports success, rejections, network failures and never follows redirects', async () => {
  const request = await buildWebhookRequest({ id: 1, event: 'test', payload: {} }, 's', 1);
  let seen: RequestInit | undefined;
  const ok = await sendWebhook('https://example.com/h', request, (async (_url: unknown, init?: RequestInit) => { seen = init; return new Response(null, { status: 204 }); }) as typeof fetch);
  assert.deepEqual(ok, { ok: true, status: 204, error: '' });
  assert.equal(seen?.redirect, 'manual'); assert.equal(seen?.method, 'POST');
  const rejected = await sendWebhook('https://example.com/h', request, (async () => new Response('no', { status: 500 })) as typeof fetch);
  assert.equal(rejected.ok, false); assert.equal(rejected.status, 500);
  const redirected = await sendWebhook('https://example.com/h', request, (async () => new Response(null, { status: 302 })) as typeof fetch);
  assert.equal(redirected.ok, false);
  const down = await sendWebhook('https://example.com/h', request, (async () => { throw new TypeError('fetch failed'); }) as typeof fetch);
  assert.deepEqual({ ok: down.ok, status: down.status }, { ok: false, status: 0 });
  let called = false;
  const blocked = await sendWebhook('https://127.0.0.1/h', request, (async () => { called = true; return new Response('x'); }) as typeof fetch);
  assert.equal(blocked.ok, false); assert.equal(called, false, 'an unsafe address is never contacted');
});

// ── database ────────────────────────────────────────────────────────────────
const db = new PGlite();
let ownerToken = '';
let memberToken = '';
let outsiderToken = '';
let workspaceId = '';
let otherWorkspaceId = '';
let cardA = '';
let otherCard = '';
let hookId = '';

async function rpc<T = any>(name: string, args: unknown[] = []): Promise<T> {
  const values = args.map((_, index) => `$${index + 1}`).join(',');
  const { rows } = await db.query<{ result: T }>(`select ${name}(${values}) as result`, args);
  return rows[0].result;
}
const q = async (sql: string, params: unknown[] = []) => (await db.query<any>(sql, params)).rows;

before(async () => {
  const schema = readFileSync('supabase/migrations/20260926_full_setup_custom_auth.sql', 'utf8').replace('CREATE EXTENSION IF NOT EXISTS pgcrypto SCHEMA extensions;', '');
  await db.exec(`create role anon; create role authenticated; create role service_role bypassrls; create schema auth; create table auth.users(id uuid primary key); create schema extensions;
    create function extensions.gen_random_bytes(n int) returns bytea language sql as $$select decode(substr(md5(random()::text)||md5(clock_timestamp()::text),1,n*2),'hex')$$;
    create function extensions.gen_salt(t text,n int) returns text language sql as $$select md5(random()::text)$$;
    create function extensions.crypt(v text,s text) returns text language sql as $$select md5(v)$$;
    create function extensions.digest(v text,algorithm text) returns bytea language sql as $$select decode(md5(v),'hex')$$;`);
  await db.exec(schema);
  for (const file of ['20261026_contact_pipeline', '20261028_lead_assignment_guard', '20261030_harden_anonymous_rpcs', '20261105_campaigns_lead_forms', '20261106_webhooks']) {
    await db.exec(readFileSync(`supabase/migrations/${file}.sql`, 'utf8'));
  }
  ownerToken = (await rpc('zuntra_register', ['owner@example.test', 'very-secure-password', 'Owner', ''])).token;
  memberToken = (await rpc('zuntra_register', ['member@example.test', 'very-secure-password', 'Member', ''])).token;
  outsiderToken = (await rpc('zuntra_register', ['outsider@example.test', 'very-secure-password', 'Outsider', ''])).token;
  workspaceId = (await rpc('zuntra_create_workspace', [ownerToken, 'Hook Co', 'hook-co', 'business', '#111111', '#222222', 'ivory'])).id;
  otherWorkspaceId = (await rpc('zuntra_create_workspace', [outsiderToken, 'Other Co', 'other-co', 'business', '#111111', '#222222', 'ivory'])).id;
  const memberId = (await q("select id from zuntra_user_accounts where email='member@example.test'"))[0].id;
  await db.query("insert into zuntra_workspace_members (workspace_id,user_id,email,role,status) values ($1,$2,'member@example.test','member','active')", [workspaceId, memberId]);
  await rpc('zuntra_create_card', [ownerToken, workspaceId, { slug: 'card-a', name: 'Ann', is_active: true }]);
  await rpc('zuntra_create_card', [outsiderToken, otherWorkspaceId, { slug: 'card-o', name: 'Oz', is_active: true }]);
  cardA = (await q("select id from zuntra_cards where slug='card-a'"))[0].id;
  otherCard = (await q("select id from zuntra_cards where slug='card-o'"))[0].id;
});
after(() => db.close());

test('the database applies the same URL rule as the sender', async () => {
  for (const [url, ok] of URL_CASES) assert.equal((await q('select zuntra_valid_webhook_url($1) as v', [url]))[0].v, ok, url);
});

test('only admins manage webhooks; the secret is shown once and never listed', async () => {
  const hook = { name: 'Zapier', url: 'https://hooks.zapier.com/hooks/catch/1/abc/' };
  await assert.rejects(rpc('zuntra_save_webhook', [memberToken, workspaceId, hook]), /permission/i);
  await assert.rejects(rpc('zuntra_save_webhook', [outsiderToken, workspaceId, hook]), /denied/i);
  await assert.rejects(rpc('zuntra_save_webhook', [ownerToken, workspaceId, { ...hook, url: 'http://hooks.zapier.com/x' }]), /https/);
  await assert.rejects(rpc('zuntra_save_webhook', [ownerToken, workspaceId, { ...hook, url: 'https://10.0.0.1/x' }]), /https/);
  await assert.rejects(rpc('zuntra_save_webhook', [ownerToken, workspaceId, { ...hook, name: ' ' }]), /name/i);
  const created = await rpc('zuntra_save_webhook', [ownerToken, workspaceId, hook]);
  hookId = created.id;
  assert.match(created.secret, /^whsec_[0-9a-f]{64}$/);
  const list = await q('select * from zuntra_list_webhooks($1,$2)', [ownerToken, workspaceId]);
  assert.equal(list.length, 1); assert.ok(!JSON.stringify(list).includes(created.secret)); assert.equal(list[0].secret_hint, `...${created.secret.slice(-4)}`);
  await assert.rejects(q('select * from zuntra_list_webhooks($1,$2)', [memberToken, workspaceId]), /permission/i);
  const edited = await rpc('zuntra_save_webhook', [ownerToken, workspaceId, { id: hookId, ...hook, name: 'Zapier prod' }]);
  assert.equal(edited.secret, null);
  const rotated = await rpc('zuntra_save_webhook', [ownerToken, workspaceId, { id: hookId, ...hook, rotate_secret: true }]);
  assert.match(rotated.secret, /^whsec_/); assert.notEqual(rotated.secret, created.secret);
});

test('a workspace can have at most five webhooks', async () => {
  for (let i = 2; i <= 5; i += 1) await rpc('zuntra_save_webhook', [ownerToken, workspaceId, { name: `Hook ${i}`, url: `https://example.com/h${i}` }]);
  await assert.rejects(rpc('zuntra_save_webhook', [ownerToken, workspaceId, { name: 'Sixth', url: 'https://example.com/h6' }]), /up to 5/);
  const extra = (await q('select id from zuntra_webhooks where org_id=$1 order by created_at desc limit 4', [workspaceId])).map(r => r.id);
  for (const id of extra) await rpc('zuntra_delete_webhook', [ownerToken, workspaceId, id]);
  assert.equal((await q('select count(*)::int n from zuntra_webhooks where org_id=$1', [workspaceId]))[0].n, 1);
});

test('a captured contact is queued only for active webhooks of the same workspace', async () => {
  await db.query("select zuntra_exchange_contact($1,'Cal','cal@example.test','+351 9','Acme','hello','{}'::jsonb)", [cardA]);
  await db.query("select zuntra_exchange_contact($1,'Zed','zed@example.test')", [otherCard]);
  const rows = await q('select webhook_id, event, status, payload from zuntra_webhook_deliveries');
  assert.equal(rows.length, 1); assert.equal(rows[0].webhook_id, hookId); assert.equal(rows[0].event, 'lead.created');
  assert.equal(rows[0].payload.contact.email, 'cal@example.test'); assert.equal(rows[0].payload.card.slug, 'card-a'); assert.equal(rows[0].payload.campaign, null);
  await rpc('zuntra_save_webhook', [ownerToken, workspaceId, { id: hookId, name: 'Zapier prod', url: 'https://hooks.zapier.com/hooks/catch/1/abc/', is_active: false }]);
  await db.query("select zuntra_exchange_contact($1,'Dee','dee@example.test')", [cardA]);
  assert.equal((await q('select count(*)::int n from zuntra_webhook_deliveries'))[0].n, 1, 'a paused webhook receives nothing');
  await rpc('zuntra_save_webhook', [ownerToken, workspaceId, { id: hookId, name: 'Zapier prod', url: 'https://hooks.zapier.com/hooks/catch/1/abc/', is_active: true }]);
});

test('the payload carries campaign details, answers and hidden fields', async () => {
  const campaign = await rpc('zuntra_save_campaign', [ownerToken, workspaceId, { name: 'Expo', starts_at: '2020-01-01T00:00:00Z', form: { fields: [{ label: 'Budget', type: 'text' }] }, hidden_fields: { Source: 'Expo' } }]);
  await db.query("select zuntra_exchange_contact($1,'Eve','eve@example.test','','','',$2::jsonb)", [cardA, JSON.stringify({ q1: '50k' })]);
  const payload = (await q("select payload from zuntra_webhook_deliveries where payload->'contact'->>'email'='eve@example.test'"))[0].payload;
  assert.deepEqual(payload.campaign, { id: campaign, name: 'Expo' }); assert.deepEqual(payload.answers, { Budget: '50k' }); assert.deepEqual(payload.hidden, { Source: 'Expo' });
});

test('the dispatcher claims due deliveries once, leases them, and backs off on failure', async () => {
  const claimed = await q('select * from zuntra_claim_webhook_deliveries(10)');
  assert.ok(claimed.length >= 2); assert.ok(claimed.every(r => r.attempts === 1 && r.url.startsWith('https://') && r.secret.startsWith('whsec_')));
  assert.equal((await q('select * from zuntra_claim_webhook_deliveries(10)')).length, 0, 'leased deliveries are not claimed twice');
  const [first, second] = claimed;
  await db.query('select zuntra_finish_webhook_delivery($1,true,200,null)', [first.id]);
  assert.equal((await q('select status, response_status from zuntra_webhook_deliveries where id=$1', [first.id]))[0].status, 'sent');
  await db.query("select zuntra_finish_webhook_delivery($1,false,500,'The receiver answered 500.')", [second.id]);
  let row = (await q('select status, attempts, next_attempt_at, last_error from zuntra_webhook_deliveries where id=$1', [second.id]))[0];
  assert.equal(row.status, 'pending'); assert.equal(row.last_error, 'The receiver answered 500.');
  const wait = (new Date(row.next_attempt_at).getTime() - Date.now()) / 1000;
  assert.ok(wait > 30 && wait < 90, `first retry in about a minute, got ${wait}s`);
  assert.equal((await q('select last_status from zuntra_webhooks where id=$1', [hookId]))[0].last_status, 500);
  await db.query("update zuntra_webhook_deliveries set attempts = 5 where id=$1", [second.id]);
  await db.query("select zuntra_finish_webhook_delivery($1,false,0,'The receiver could not be reached.')", [second.id]);
  row = (await q('select status from zuntra_webhook_deliveries where id=$1', [second.id]))[0];
  assert.equal(row.status, 'failed', 'gives up after the fifth attempt');
});

test('test deliveries, delivery history and deletion are scoped to the workspace', async () => {
  await rpc('zuntra_send_test_webhook', [ownerToken, workspaceId, hookId]);
  assert.equal((await q("select count(*)::int n from zuntra_webhook_deliveries where event='test'"))[0].n, 1);
  await assert.rejects(rpc('zuntra_send_test_webhook', [outsiderToken, workspaceId, hookId]), /denied/i);
  const history = await q('select * from zuntra_list_webhook_deliveries($1,$2,$3)', [ownerToken, workspaceId, hookId]);
  assert.ok(history.length >= 3);
  await assert.rejects(q('select * from zuntra_list_webhook_deliveries($1,$2,$3)', [memberToken, workspaceId, hookId]), /permission/i);
  await assert.rejects(rpc('zuntra_delete_webhook', [outsiderToken, otherWorkspaceId, hookId]), /denied|not found/i);
  await rpc('zuntra_delete_webhook', [ownerToken, workspaceId, hookId]);
  assert.equal((await q('select count(*)::int n from zuntra_webhook_deliveries where webhook_id=$1', [hookId]))[0].n, 0, 'deliveries go with the webhook');
});

test('only the service role can claim deliveries or read secrets, and the migration can run twice', async () => {
  const can = async (role: string, fn: string) => (await q('select has_function_privilege($1,$2,$3) as ok', [role, fn, 'execute']))[0].ok;
  for (const role of ['anon', 'authenticated', 'public']) {
    assert.equal(await can(role, 'zuntra_claim_webhook_deliveries(int)'), false, `${role} claim`);
    assert.equal(await can(role, 'zuntra_finish_webhook_delivery(bigint,boolean,int,text)'), false, `${role} finish`);
  }
  assert.equal(await can('service_role', 'zuntra_claim_webhook_deliveries(int)'), true);
  assert.equal(await can('anon', 'zuntra_save_webhook(text,text,jsonb)'), true, 'admin RPCs are reachable and check the session token themselves');
  await db.exec(readFileSync('supabase/migrations/20261106_webhooks.sql', 'utf8'));
});
