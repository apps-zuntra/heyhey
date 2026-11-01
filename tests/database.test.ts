import { before, after, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';

let db: PGlite;
const alice = '11111111-1111-4111-8111-111111111111';
const bob = '22222222-2222-4222-8222-222222222222';
async function asUser<T>(role: 'anon' | 'authenticated', uid: string | null, action: () => Promise<T>) {
  await db.exec(`set role ${role};`);
  await db.query("select set_config('request.jwt.claim.sub', $1, false)", [uid || '']);
  try { return await action(); } finally { await db.exec('reset role'); }
}
async function rpc(name: string, args: unknown[] = []) {
  const { rows } = await db.query<{ result: any }>(`select public.${name}(${args.map((_, i) => '$' + (i + 1)).join(',')}) as result`, args);
  return rows[0]?.result;
}
describe.skip('historical Supabase Auth cutover migration (superseded by custom-token auth)', () => {
before(async () => {
  db = new PGlite();
  await db.waitReady;
  await db.exec(`create role anon; create role authenticated; create role service_role bypassrls;
    create schema auth; create table auth.users(id uuid primary key);
    create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
    grant usage on schema public,auth to anon,authenticated; grant execute on function auth.uid() to anon,authenticated;
    insert into auth.users values('${alice}'),('${bob}');
    create table public.user_accounts(id text,password_hash text); insert into public.user_accounts values('legacy','untouched'); grant all on public.user_accounts to anon,authenticated;`);
  const migration = readdirSync('supabase/migrations').find(name=>name.endsWith('_cloud_persistence_and_access.sql'))!;
  const sql = readFileSync(`supabase/migrations/${migration}`, 'utf8').replace("notify pgrst,'reload schema';", '');
  await db.exec(sql);
  await asUser('authenticated',alice,()=>db.exec(`insert into public.zuntra_workspaces(id,owner_id,name,slug) values('alice-ws','${alice}','Alice','alice');
    insert into public.zuntra_cards(id,organization_id,full_name,slug,email,phone,channel_visibility) values('alice-card','alice-ws','Alice','alice-card','private@example.test','123','{"email":false}');
    insert into public.zuntra_cards(id,organization_id,full_name,slug,is_active) values('inactive-card','alice-ws','Hidden','hidden',false);
    insert into public.zuntra_events(id,organization_id,name,slug,date,ticket_types) values('event-a','alice-ws','Event','event-a','2026-12-01','[{"id":"general","name":"General"}]');`));
  await asUser('authenticated',bob,()=>db.exec(`insert into public.zuntra_workspaces(id,owner_id,name,slug) values('bob-ws','${bob}','Bob','bob');`));
});
after(()=>db?.close());
test('migration preserves legacy data and closes public credential access',async()=>{
  assert.equal((await db.query('select * from public.user_accounts')).rows.length,1);
  await assert.rejects(asUser('anon',null,()=>db.query('select * from public.user_accounts')),/permission denied/);
});
test('a separate authenticated device sees persisted workspace and card',async()=>{
  const first=await asUser('authenticated',alice,()=>db.query('select id from public.zuntra_cards order by id'));
  const second=await asUser('authenticated',alice,()=>db.query('select id from public.zuntra_cards order by id'));
  assert.deepEqual(first.rows,second.rows); assert.equal(second.rows.length,2);
});
test('another account cannot read or modify someone else’s cards',async()=>{
  await asUser('authenticated',bob,async()=>{
    assert.equal((await db.query('select * from public.zuntra_cards')).rows.length,0);
    const result=await db.query("update public.zuntra_cards set full_name='stolen' where id='alice-card' returning id");
    assert.equal(result.rows.length,0);
    await assert.rejects(db.exec("insert into public.zuntra_cards(organization_id,full_name,slug) values('alice-ws','Bad','bad')"),/row-level security/);
  });
});
test('anonymous exact-slug access works without a session and strips hidden channels',async()=>{
  await asUser('anon',null,async()=>{
    const card=await rpc('zuntra_public_card',['alice-card']);
    assert.equal(card.employee.full_name,'Alice'); assert.equal(card.employee.email,''); assert.equal(card.company.company_name,'Alice'); assert.equal(card.company.owner_id,undefined);
    assert.equal(await rpc('zuntra_public_card',['missing']),null); assert.equal(await rpc('zuntra_public_card',['hidden']),null);
    await assert.rejects(db.exec('select * from public.zuntra_cards'),/permission denied/);
    await assert.rejects(db.exec('select * from public.zuntra_registrations'),/permission denied/);
  });
});
test('workspace ownership and subscription cannot be changed by the client',async()=>{
  await asUser('authenticated',alice,async()=>{
    await assert.rejects(db.exec(`update public.zuntra_workspaces set owner_id='${bob}' where id='alice-ws'`),/permission denied/);
    await assert.rejects(db.exec("update public.zuntra_workspaces set plan_tier='enterprise' where id='alice-ws'"),/permission denied/);
  });
});
let pass: any;
test('public event registration persists once and returns a server ticket',async()=>{
  await asUser('anon',null,async()=>{
    pass=await rpc('zuntra_register_event',['event-a','Guest','guest@example.test','','General']);
    assert.match(pass.ticket_code,/^PASS-[A-F0-9]{32}$/); assert.equal(pass.checked_in,false);
    await assert.rejects(rpc('zuntra_register_event',['event-a','Guest','GUEST@example.test','','General']),/already registered/);
    await assert.rejects(rpc('zuntra_register_event',['event-a','Guest','other@example.test','','Invalid']),/valid ticket/);
  });
});
test('check-in requires event ownership and cannot approve the same ticket twice',async()=>{
  await assert.rejects(asUser('anon',null,()=>rpc('zuntra_check_in',['event-a',pass.ticket_code])),/permission denied/);
  await assert.rejects(asUser('authenticated',bob,()=>rpc('zuntra_check_in',['event-a',pass.ticket_code])),/access denied/);
  await asUser('authenticated',alice,async()=>{
    const first=await rpc('zuntra_check_in',['event-a',pass.ticket_code]); assert.equal(first.success,true); assert.ok(first.reg.checked_in_at);
    const second=await rpc('zuntra_check_in',['event-a',pass.ticket_code]); assert.equal(second.success,false);
    await rpc('zuntra_toggle_check_in',[pass.id]);
    const rows=await db.query<any>('select * from public.zuntra_registrations where id=$1',[pass.id]); assert.equal(rows.rows[0].checked_in,false);assert.equal(rows.rows[0].checked_in_at,null);
  });
});
test('contact exchange is persisted privately and inactive cards reject submissions',async()=>{
  await asUser('anon',null,async()=>{
    await rpc('zuntra_exchange_contact',['alice-card','Lead','lead@example.test','','','Hello']);
    await assert.rejects(rpc('zuntra_exchange_contact',['inactive-card','Lead','lead@example.test','','','Hello']),/no longer available/);
  });
  await asUser('authenticated',alice,async()=>assert.equal((await db.query('select * from public.zuntra_leads')).rows.length,1));
  await asUser('authenticated',bob,async()=>assert.equal((await db.query('select * from public.zuntra_leads')).rows.length,0));
});
test('legacy recovery is atomic, repeatable, and cannot overwrite newer edits',async()=>{
  const backup={departments:[{id:'old-dept',name:'Design'}],employees:[{id:'old-card',employee_id:'old-emp',department_id:'old-dept',full_name:'Recovered',slug:'recovered'}]};
  await asUser('authenticated',alice,async()=>{
    await rpc('zuntra_import_legacy',['alice-ws',backup]);
    await db.exec("update public.zuntra_cards set full_name='Newer edit' where slug='recovered'");
    await rpc('zuntra_import_legacy',['alice-ws',backup]);
    assert.equal((await db.query<any>("select full_name from public.zuntra_cards where slug='recovered'")).rows[0].full_name,'Newer edit');
    await assert.rejects(rpc('zuntra_import_legacy',['alice-ws',{departments:[{id:'rollback',name:'Rollback'}],employees:[{id:'bad',full_name:'Bad',slug:'alice-card'}]}]),/duplicate key/);
    assert.equal((await db.query("select * from public.zuntra_departments where name='Rollback'")).rows.length,0);
  });
  await assert.rejects(asUser('authenticated',bob,()=>rpc('zuntra_import_legacy',['alice-ws',backup])),/access denied/);
});
});
