import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';

const db = new PGlite();
let ownerToken = '';
let outsiderToken = '';
let outsiderId = '';
let ownerId = '';
let workspaceId = '';
let leadId = '';

async function rpc<T>(name: string, args: unknown[] = []) {
  const values = args.map((_, index) => `$${index + 1}`).join(',');
  const { rows } = await db.query<{ result: T }>(`select ${name}(${values}) as result`, args);
  return rows[0].result;
}

before(async () => {
  const schema = readFileSync('supabase/migrations/20260926_full_setup_custom_auth.sql', 'utf8').replace('CREATE EXTENSION IF NOT EXISTS pgcrypto SCHEMA extensions;', '');
  await db.exec(`create role anon; create role authenticated; create role service_role bypassrls; create schema auth; create table auth.users(id uuid primary key); create schema extensions;
    create function extensions.gen_random_bytes(n int) returns bytea language sql as $$select decode(substr(md5(random()::text)||md5(clock_timestamp()::text),1,n*2),'hex')$$;
    create function extensions.gen_salt(t text,n int) returns text language sql as $$select md5(random()::text)$$;
    create function extensions.crypt(v text,s text) returns text language sql as $$select md5(v)$$;
    create function extensions.digest(v text,algorithm text) returns bytea language sql as $$select decode(md5(v),'hex')$$;`);
  await db.exec(schema);
  await db.exec(readFileSync('supabase/migrations/20261026_contact_pipeline.sql', 'utf8'));
  await db.exec(readFileSync('supabase/migrations/20261028_lead_assignment_guard.sql', 'utf8'));
  const owner = await rpc<any>('zuntra_register', ['owner@example.test', 'very-secure-password', 'Owner', '']);
  const outsider = await rpc<any>('zuntra_register', ['outsider@example.test', 'very-secure-password', 'Outsider', '']);
  ownerToken = owner.token;
  outsiderToken = outsider.token;
  outsiderId = (await db.query<any>("select id from zuntra_user_accounts where email='outsider@example.test'")).rows[0].id;
  ownerId = (await db.query<any>("select id from zuntra_user_accounts where email='owner@example.test'")).rows[0].id;
  const workspace = await rpc<any>('zuntra_create_workspace', [ownerToken, 'Pipeline Co', 'pipeline-co', 'business', '#111111', '#222222', 'ivory']);
  workspaceId = workspace.id;
  await rpc('zuntra_create_card', [ownerToken, workspaceId, { slug: 'owner-card', name: 'Owner', is_active: true }]);
  const card = (await db.query<any>("select id from zuntra_cards where slug='owner-card'" )).rows[0];
  await rpc('zuntra_exchange_contact', [card.id, 'Lead One', 'lead@example.test', '', '', 'Initial note']);
  leadId = String((await db.query<any>('select id from zuntra_leads limit 1')).rows[0].id);
});

after(() => db.close());

test('contact pipeline updates status and records activity', async () => {
  await rpc('zuntra_update_lead', [ownerToken, workspaceId, leadId, { status: 'qualified', next_follow_up_at: '2026-12-01T10:00:00Z' }]);
  const lead = (await db.query<any>('select status,next_follow_up_at from zuntra_leads where id=$1', [leadId])).rows[0];
  assert.equal(lead.status, 'qualified');
  const actions = (await db.query<any>('select action from zuntra_list_lead_activities($1,$2,$3)', [ownerToken, workspaceId, leadId])).rows.map(item => item.action);
  assert.ok(actions.includes('status_changed'));
  assert.ok(actions.includes('follow_up_set'));
});

test('contact trash supports restore for the owner and rejects outsiders', async () => {
  await assert.rejects(rpc('zuntra_archive_lead', [outsiderToken, workspaceId, leadId]), /access denied/i);
  await rpc('zuntra_archive_lead', [ownerToken, workspaceId, leadId]);
  assert.ok((await db.query<any>('select deleted_at from zuntra_leads where id=$1', [leadId])).rows[0].deleted_at);
  await rpc('zuntra_restore_lead', [ownerToken, workspaceId, leadId]);
  assert.equal((await db.query<any>('select deleted_at from zuntra_leads where id=$1', [leadId])).rows[0].deleted_at, null);
});

test('contacts can only be assigned to active members of the workspace', async () => {
  await assert.rejects(rpc('zuntra_update_lead', [ownerToken, workspaceId, leadId, { assigned_user_id: outsiderId }]), /active members/i);
  await rpc('zuntra_update_lead', [ownerToken, workspaceId, leadId, { assigned_user_id: ownerId }]);
  assert.equal((await db.query<any>('select assigned_user_id from zuntra_leads where id=$1', [leadId])).rows[0].assigned_user_id, ownerId);
  await rpc('zuntra_update_lead', [ownerToken, workspaceId, leadId, { assigned_user_id: '' }]);
  assert.equal((await db.query<any>('select assigned_user_id from zuntra_leads where id=$1', [leadId])).rows[0].assigned_user_id, null);
});
