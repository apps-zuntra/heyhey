import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';

// Runs the real custom-auth schema and the signatures migration in Postgres.
const db = new PGlite();
let ownerToken = '';
let memberToken = '';
let adminToken = '';
let outsiderToken = '';
let workspaceId = '';
let cardId = '';

const q = async (sql: string, params: unknown[] = []) => (await db.query<any>(sql, params)).rows;
const rpc = async <T = any>(name: string, args: unknown[] = []): Promise<T> => {
  const params = args.map((_, index) => `$${index + 1}`).join(',');
  return (await db.query<{ result: T }>(`select ${name}(${params}) as result`, args)).rows[0].result;
};
const getSignature = (token: string, card: string) => rpc('zuntra_get_signature', [token, card]);
const saveSignature = async (token: string, card: string, settings: unknown) => (
  await db.query<{ result: Record<string, unknown> }>('select zuntra_save_signature($1,$2,$3::jsonb) as result', [token, card, JSON.stringify(settings)])
).rows[0].result;

before(async () => {
  const schema = readFileSync('supabase/migrations/20260926_full_setup_custom_auth.sql', 'utf8')
    .replace('CREATE EXTENSION IF NOT EXISTS pgcrypto SCHEMA extensions;', '');
  await db.exec(`create role anon; create role authenticated; create role service_role bypassrls; create schema auth; create table auth.users(id uuid primary key); create schema extensions;
    create function extensions.gen_random_bytes(n int) returns bytea language sql as $$select decode(substr(md5(random()::text)||md5(clock_timestamp()::text),1,n*2),'hex')$$;
    create function extensions.gen_salt(t text,n int) returns text language sql as $$select md5(random()::text)$$;
    create function extensions.crypt(v text,s text) returns text language sql as $$select md5(v)$$;
    create function extensions.digest(v text,algorithm text) returns bytea language sql as $$select decode(md5(v),'hex')$$;`);
  await db.exec(schema);
  await db.exec(readFileSync('supabase/migrations/20261111_signatures.sql', 'utf8'));

  ownerToken = (await rpc('zuntra_register', ['owner@signatures.test', 'very-secure-password', 'Owner', ''])).token;
  memberToken = (await rpc('zuntra_register', ['member@signatures.test', 'very-secure-password', 'Member', ''])).token;
  adminToken = (await rpc('zuntra_register', ['admin@signatures.test', 'very-secure-password', 'Admin', ''])).token;
  outsiderToken = (await rpc('zuntra_register', ['outsider@signatures.test', 'very-secure-password', 'Outsider', ''])).token;
  workspaceId = (await rpc('zuntra_create_workspace', [ownerToken, 'Signature Co', 'signature-co', 'business', '#111111', '#222222', 'ivory'])).id;
  const memberId = (await q("select id from zuntra_user_accounts where email='member@signatures.test'"))[0].id;
  const adminId = (await q("select id from zuntra_user_accounts where email='admin@signatures.test'"))[0].id;
  await db.query("insert into zuntra_workspace_members(workspace_id,user_id,email,role,status) values($1,$2,'member@signatures.test','member','active')", [workspaceId, memberId]);
  await db.query("insert into zuntra_workspace_members(workspace_id,user_id,email,role,status) values($1,$2,'admin@signatures.test','admin','active')", [workspaceId, adminId]);
  await rpc('zuntra_create_card', [ownerToken, workspaceId, { slug: 'signature-card', name: 'Ada', is_active: true }]);
  cardId = (await q("select id from zuntra_cards where slug='signature-card'"))[0].id;
});
after(() => db.close());

const settings = {
  sigStyle: 'executive_banner', signatureSize: 'medium', font: 'Arial', pickedAccent: '#2966cc',
  visibleFields: { phone: true, email: true, website: false, location: true, linkedin: true, instagram: true, whatsapp: false, calendar: true },
  saveLabel: 'Save contact', includePromoBanner: true, promoText: 'Meet the team',
  promoUrl: 'https://example.test/meet', promoBgColor: '#211915',
};

test('card settings survive without browser storage and any workspace member can read or save them', async () => {
  assert.equal(await getSignature(ownerToken, cardId), null);
  await saveSignature(ownerToken, cardId, settings);
  // A fresh request has no browser state: the database is the source of truth.
  assert.deepEqual(await getSignature(memberToken, cardId), settings);
  await saveSignature(memberToken, cardId, { ...settings, saveLabel: 'Add to contacts' });
  assert.equal((await getSignature(ownerToken, cardId)).saveLabel, 'Add to contacts');
  assert.equal((await q('select count(*)::int n from zuntra_signatures where card_id=$1', [cardId]))[0].n, 1);
});

test('an outsider cannot read or replace another workspace card settings', async () => {
  await assert.rejects(getSignature(outsiderToken, cardId), /denied/i);
  await assert.rejects(saveSignature(outsiderToken, cardId, settings), /denied/i);
});

test('team templates are readable by members, writable by admins only, and validate override groups', async () => {
  const template = { enabled: true, settings: { ...settings, sigStyle: 'modern_compact', pickedAccent: '#334455' }, allowedOverrides: ['fields', 'button'] };
  assert.equal(await rpc('zuntra_get_team_signature', [memberToken, workspaceId]), null);
  await assert.rejects(db.query('select zuntra_save_team_signature($1,$2,$3::jsonb)', [memberToken, workspaceId, JSON.stringify(template)]), /permission/i);
  const saved = (await db.query<any>('select zuntra_save_team_signature($1,$2,$3::jsonb) as result', [adminToken, workspaceId, JSON.stringify(template)])).rows[0].result;
  assert.deepEqual(saved, template);
  assert.deepEqual(await rpc('zuntra_get_team_signature', [memberToken, workspaceId]), template);
  await assert.rejects(rpc('zuntra_get_team_signature', [outsiderToken, workspaceId]), /denied/i);
  await assert.rejects(db.query('select zuntra_save_team_signature($1,$2,$3::jsonb)', [ownerToken, workspaceId, JSON.stringify({ ...template, allowedOverrides: ['layout', 'everything'] })]), /Unknown signature override group/);
  await assert.rejects(db.query('select zuntra_save_team_signature($1,$2,$3::jsonb)', [ownerToken, workspaceId, JSON.stringify({ ...template, extra: true })]), /Unknown team signature setting/);
});

test('settings reject unknown keys, large payloads, unsafe URLs, bad colours and bad field shapes', async () => {
  await assert.rejects(saveSignature(ownerToken, cardId, { ...settings, surprise: true }), /Unknown signature setting/);
  await assert.rejects(saveSignature(ownerToken, cardId, { ...settings, promoText: 'x'.repeat(8_200) }), /smaller than 8 KB/);
  await assert.rejects(saveSignature(ownerToken, cardId, { ...settings, promoUrl: 'http://example.test' }), /https/);
  await assert.rejects(saveSignature(ownerToken, cardId, { ...settings, pickedAccent: '#xyzxyz' }), /hex colour/);
  await assert.rejects(saveSignature(ownerToken, cardId, { ...settings, visibleFields: { email: 'yes' } }), /true or false/);
  await assert.rejects(saveSignature(ownerToken, cardId, { ...settings, visibleFields: { fax: true } }), /Unknown signature field/);
  await assert.rejects(saveSignature(ownerToken, cardId, { ...settings, campaignImageUrl: 'http://cdn.example.test/banner.png' }), /https/);
  await assert.rejects(saveSignature(ownerToken, cardId, { ...settings, campaignLinkUrl: 'javascript:alert(1)' }), /https/);
  await assert.rejects(saveSignature(ownerToken, cardId, { ...settings, campaignStartDate: '2026-02-30' }), /YYYY-MM-DD/);
  await assert.rejects(saveSignature(ownerToken, cardId, { ...settings, campaignStartDate: '2026-12-01', campaignEndDate: '2026-11-01' }), /on or after/);
  await assert.rejects(saveSignature(ownerToken, cardId, { ...settings, campaignAltText: 'x'.repeat(161) }), /description is too long/);
});

test('tables have no browser grants, RPC grants are explicit, and the migration is idempotent', async () => {
  const privileges = (await q(`select
    has_table_privilege('anon','public.zuntra_signatures','select') as table_read,
    has_table_privilege('authenticated','public.zuntra_signatures','update') as table_write,
    has_table_privilege('anon','public.zuntra_team_signatures','select') as team_table_read,
    has_function_privilege('public','public.zuntra_get_signature(text,text)','execute') as public_get,
    has_function_privilege('anon','public.zuntra_get_signature(text,text)','execute') as anon_get,
    has_function_privilege('authenticated','public.zuntra_save_signature(text,text,jsonb)','execute') as auth_save,
    has_function_privilege('anon','public.zuntra_get_team_signature(text,text)','execute') as anon_team_get,
    has_function_privilege('authenticated','public.zuntra_save_team_signature(text,text,jsonb)','execute') as auth_team_save,
    has_function_privilege('anon','public.zuntra_validate_signature_settings(jsonb)','execute') as helper,
    has_function_privilege('anon','public.zuntra_validate_team_signature(jsonb)','execute') as team_helper`))[0];
  assert.deepEqual(privileges, { table_read: false, table_write: false, team_table_read: false, public_get: false, anon_get: true, auth_save: true, anon_team_get: true, auth_team_save: true, helper: false, team_helper: false });
  await db.exec(readFileSync('supabase/migrations/20261111_signatures.sql', 'utf8'));
  assert.equal((await getSignature(ownerToken, cardId)).saveLabel, 'Add to contacts');
});
