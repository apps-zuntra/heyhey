import { before, after, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
const db = new PGlite();
const alice='11111111-1111-4111-8111-111111111111', bob='22222222-2222-4222-8222-222222222222';
before(async()=>{
  const source=readFileSync('supabase/migrations/20260926_full_setup_custom_auth.sql','utf8');
  await db.exec('create table zuntra_user_accounts(id uuid primary key);');
  for(const name of ['zuntra_workspaces','zuntra_departments','zuntra_cards','zuntra_card_events','zuntra_events','zuntra_registrations','zuntra_leads']) {
    const sql=source.match(new RegExp('CREATE TABLE '+name+' \\([\\s\\S]*?\\n\\);'))?.[0];
    assert.ok(sql, name); await db.exec(sql);
  }
  // Only token validation is stubbed. Actual repair functions execute in PostgreSQL.
  await db.exec(`create function zuntra_require_user(p_token text) returns uuid language sql as $$ select p_token::uuid $$;
    insert into zuntra_user_accounts values('${alice}'),('${bob}');
    insert into zuntra_workspaces(id,zuntra_owner_id,name,slug) values('a','${alice}','Alice','a'),('b','${bob}','Bob','b');
    insert into zuntra_departments(id,org_id,name) values('sales','a','Sales');
    insert into zuntra_cards(id,org_id,slug,name,meta) values('card','a','alex','Alex','{"department_id":"sales"}');
    insert into zuntra_events(id,org_id,slug,title) values('event','a','summit','Summit');
    insert into zuntra_registrations(id,event_id,ticket_code,name,email) values('reg','event','CODE','Alex','alex@example.test');`);
  await db.exec(readFileSync('supabase/repairs/custom_auth_ownership.sql','utf8'));
});
after(()=>db.close());
for (const name of ['zuntra_list_cards','zuntra_list_departments','zuntra_list_events','zuntra_list_registrations','zuntra_list_card_events','zuntra_list_leads']) {
  test(`${name} rejects another company owner`,async()=>{
    await assert.rejects(db.query(`select * from ${name}($1,'a')`,[bob]),/access denied/);
    await db.query(`select * from ${name}($1,'a')`,[alice]);
  });
}
test('card mutations require ownership and owner can update slug',async()=>{
  await assert.rejects(db.query("select zuntra_update_card($1,'card','a','{\"name\":\"Stolen\"}')",[bob]),/access denied/);
  await assert.rejects(db.query("select zuntra_delete_card($1,'card','a')",[bob]),/access denied/);
  await db.query("select zuntra_update_card($1,'card','a','{\"slug\":\"alex-new\"}')",[alice]);
  assert.equal((await db.query<{slug:string}>("select slug from zuntra_cards where id='card'")).rows[0].slug,'alex-new');
});
test('department writes deny cross-company access and unlink cards on owner deletion',async()=>{
  await assert.rejects(db.query("select zuntra_create_department($1,'a','Bad')",[bob]),/access denied/);
  await assert.rejects(db.query("select zuntra_delete_department($1,'sales','a')",[bob]),/access denied/);
  await db.query("select zuntra_delete_department($1,'sales','a')",[alice]);
  assert.equal((await db.query<{dept:string}>("select meta->>'department_id' as dept from zuntra_cards where id='card'")).rows[0].dept,'');
});
test('event lookup and check-in toggle require event ownership',async()=>{
  await assert.rejects(db.query("select zuntra_get_event($1,'event')",[bob]),/access denied/);
  await assert.rejects(db.query("select zuntra_toggle_check_in($1,'reg')",[bob]),/access denied/);
  await db.query("select zuntra_toggle_check_in($1,'reg')",[alice]);
  assert.equal((await db.query<{checked_in:boolean}>("select checked_in from zuntra_registrations where id='reg'")).rows[0].checked_in,true);
});
test('event upsert cannot overwrite another company by guessing its id',async()=>{
  await assert.rejects(db.query("select zuntra_create_event($1,'b','{\"id\":\"event\",\"slug\":\"new-slug\",\"title\":\"Stolen\"}')",[bob]),/another company/);
  assert.equal((await db.query<{title:string}>("select title from zuntra_events where id='event'")).rows[0].title,'Summit');
});
