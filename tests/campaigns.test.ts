import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';

// Runs the real migration chain, then the campaigns migration, on an in-process Postgres.
const db = new PGlite();
let ownerToken = '';
let memberToken = '';
let outsiderToken = '';
let workspaceId = '';
let otherWorkspaceId = '';
let cardA = '';
let cardB = '';
let otherCard = '';
let campaignId = '';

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
  for (const file of ['20261026_contact_pipeline', '20261028_lead_assignment_guard', '20261030_harden_anonymous_rpcs', '20261105_campaigns_lead_forms']) {
    await db.exec(readFileSync(`supabase/migrations/${file}.sql`, 'utf8'));
  }
  ownerToken = (await rpc('zuntra_register', ['owner@example.test', 'very-secure-password', 'Owner', ''])).token;
  memberToken = (await rpc('zuntra_register', ['member@example.test', 'very-secure-password', 'Member', ''])).token;
  outsiderToken = (await rpc('zuntra_register', ['outsider@example.test', 'very-secure-password', 'Outsider', ''])).token;
  workspaceId = (await rpc('zuntra_create_workspace', [ownerToken, 'Expo Co', 'expo-co', 'business', '#111111', '#222222', 'ivory'])).id;
  otherWorkspaceId = (await rpc('zuntra_create_workspace', [outsiderToken, 'Other Co', 'other-co', 'business', '#111111', '#222222', 'ivory'])).id;
  const memberId = (await q("select id from zuntra_user_accounts where email='member@example.test'"))[0].id;
  await db.query("insert into zuntra_workspace_members (workspace_id,user_id,email,role,status) values ($1,$2,'member@example.test','member','active')", [workspaceId, memberId]);
  await rpc('zuntra_create_card', [ownerToken, workspaceId, { slug: 'card-a', name: 'Ann', is_active: true }]);
  await rpc('zuntra_create_card', [ownerToken, workspaceId, { slug: 'card-b', name: 'Bo', is_active: true }]);
  await rpc('zuntra_create_card', [outsiderToken, otherWorkspaceId, { slug: 'card-o', name: 'Oz', is_active: true }]);
  cardA = (await q("select id from zuntra_cards where slug='card-a'"))[0].id;
  cardB = (await q("select id from zuntra_cards where slug='card-b'"))[0].id;
  otherCard = (await q("select id from zuntra_cards where slug='card-o'"))[0].id;
});
after(() => db.close());

const campaign = { name: 'Expo 2026', starts_at: '2020-01-01T00:00:00Z', ends_at: null,
  form: { gate: true, fields: [{ label: 'Budget', type: 'choice', options: ['<10k', '10-50k', '50k+'], required: true }, { label: 'Interest', type: 'text' }] },
  hidden_fields: { Source: 'Expo 2026', Region: 'EMEA' } };

test('only owners and admins can create campaigns; invalid forms are rejected', async () => {
  await assert.rejects(rpc('zuntra_save_campaign', [memberToken, workspaceId, campaign]), /permission/i);
  await assert.rejects(rpc('zuntra_save_campaign', [outsiderToken, workspaceId, campaign]), /denied/i);
  await assert.rejects(rpc('zuntra_save_campaign', [ownerToken, workspaceId, { name: 'x', form: { fields: [1, 2, 3, 4].map(i => ({ label: `f${i}` })) } }]), /up to 3/);
  await assert.rejects(rpc('zuntra_save_campaign', [ownerToken, workspaceId, { name: 'x', form: { fields: [{ label: 'A' }, { label: 'a' }] } }]), /different/);
  await assert.rejects(rpc('zuntra_save_campaign', [ownerToken, workspaceId, { name: 'x', form: { fields: [{ label: 'A', type: 'choice', options: ['one'] }] } }]), /2 and 8/);
  await assert.rejects(rpc('zuntra_save_campaign', [ownerToken, workspaceId, { name: 'x', hidden_fields: Object.fromEntries([1, 2, 3, 4, 5, 6].map(i => [`k${i}`, 'v'])) }]), /up to 5/);
  await assert.rejects(rpc('zuntra_save_campaign', [ownerToken, workspaceId, { name: '  ' }]), /name/i);
  campaignId = await rpc('zuntra_save_campaign', [ownerToken, workspaceId, campaign]);
  assert.ok(campaignId);
});

test('the public form shows questions but never hidden fields, and only for the right workspace', async () => {
  const form = await rpc('zuntra_get_card_lead_form', [cardA]);
  assert.equal(form.gate, true); assert.equal(form.fields.length, 2); assert.equal(form.fields[0].id, 'q1');
  assert.ok(!JSON.stringify(form).includes('EMEA'));
  assert.equal(await rpc('zuntra_get_card_lead_form', [otherCard]), null);
});

test('leads are validated against the running campaign and stamped with it', async () => {
  const call = (answers: unknown) => db.query('select zuntra_exchange_contact($1,$2,$3,$4,$5,$6,$7::jsonb)', [cardA, 'Cal', 'cal@example.test', '', 'Acme', 'hi', JSON.stringify(answers)]);
  await assert.rejects(call({}), /Budget/);
  await assert.rejects(call({ q1: 'free' }), /listed options/);
  await call({ q1: '10-50k', q2: 'NFC' });
  const lead = (await q("select campaign_id, custom_answers, hidden_data from zuntra_leads where contact_email='cal@example.test'"))[0];
  assert.equal(lead.campaign_id, campaignId);
  assert.deepEqual(lead.custom_answers, { Budget: '10-50k', Interest: 'NFC' });
  assert.deepEqual(lead.hidden_data, { Source: 'Expo 2026', Region: 'EMEA' });
  await call({ q1: '<10k' });
  assert.equal((await q("select count(*)::int n from zuntra_leads where contact_email='cal@example.test'"))[0].n, 1, 'duplicate within 24h is ignored');
  await assert.rejects(db.query("select zuntra_exchange_contact($1,'Cal','nope')", [cardA]), /valid email/);
});

test('the old call shape still works and other workspaces are untouched', async () => {
  await db.query("select zuntra_exchange_contact(card_id=>$1, contact_name=>'Zed', contact_email=>'zed@example.test')", [otherCard]);
  assert.equal((await q("select campaign_id from zuntra_leads where contact_email='zed@example.test'"))[0].campaign_id, null);
});

test('contacts can be added to a campaign after the fact, inside the workspace only', async () => {
  await db.query("insert into zuntra_leads (card_id, contact_name, contact_email) values ($1,'Old','old@example.test')", [cardB]);
  const oldId = (await q("select id from zuntra_leads where contact_email='old@example.test'"))[0].id;
  const zedId = (await q("select id from zuntra_leads where contact_email='zed@example.test'"))[0].id;
  assert.equal(await rpc('zuntra_assign_leads_campaign', [memberToken, workspaceId, [oldId, zedId], campaignId]), 1);
  assert.equal((await q('select hidden_data from zuntra_leads where id=$1', [oldId]))[0].hidden_data.Source, 'Expo 2026');
  assert.equal((await q('select campaign_id from zuntra_leads where id=$1', [zedId]))[0].campaign_id, null);
  await assert.rejects(rpc('zuntra_assign_leads_campaign', [outsiderToken, workspaceId, [oldId], campaignId]), /denied/i);
});

test('editing hidden fields re-syncs captured contacts', async () => {
  await rpc('zuntra_save_campaign', [ownerToken, workspaceId, { ...campaign, id: campaignId, hidden_fields: { Source: 'Expo 2026', Region: 'APAC' } }]);
  const regions = (await q('select hidden_data from zuntra_leads where campaign_id=$1', [campaignId])).map(r => r.hidden_data.Region);
  assert.ok(regions.length >= 2 && regions.every(r => r === 'APAC'));
});

test('insights and the list count only this workspace, and archiving stops tagging', async () => {
  await db.query("insert into zuntra_card_events (card_id,event_type) values ($1,'view'),($1,'view'),($2,'qr_scan'),($3,'view')", [cardA, cardB, otherCard]);
  const insights = await rpc('zuntra_campaign_insights', [memberToken, workspaceId, campaignId]);
  assert.equal(insights.leads, 2); assert.equal(insights.card_views, 2); assert.equal(insights.qr_scans, 1); assert.equal(insights.by_card.length, 2);
  await assert.rejects(rpc('zuntra_campaign_insights', [outsiderToken, workspaceId, campaignId]), /denied/i);
  const list = await q('select * from zuntra_list_campaigns($1,$2)', [memberToken, workspaceId]);
  assert.equal(list.length, 1); assert.equal(Number(list[0].lead_count), 2);
  await rpc('zuntra_archive_campaign', [ownerToken, workspaceId, campaignId, true]);
  assert.equal(await rpc('zuntra_get_card_lead_form', [cardA]), null);
});

test('campaign helpers are not callable by PUBLIC and the migration can run twice', async () => {
  const { rows } = await db.query<any>("select has_function_privilege('public','zuntra_card_active_campaign(text)','execute') as ok");
  assert.equal(rows[0].ok, false);
  await db.exec(readFileSync('supabase/migrations/20261105_campaigns_lead_forms.sql', 'utf8'));
});
