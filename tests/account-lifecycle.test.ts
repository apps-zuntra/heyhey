import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';

const db = new PGlite();
let token = '';
let userId = '';
let workspaceId = '';
async function rpc<T>(name:string,args:unknown[]=[]){const values=args.map((_,i)=>`$${i+1}`).join(',');const {rows}=await db.query<{result:T}>(`select ${name}(${values}) as result`,args);return rows[0].result;}

before(async()=>{
  let schema=readFileSync('supabase/migrations/20260926_full_setup_custom_auth.sql','utf8').replace('CREATE EXTENSION IF NOT EXISTS pgcrypto SCHEMA extensions;','');
  await db.exec(`create role anon; create role authenticated; create role service_role bypassrls; create schema auth; create table auth.users(id uuid primary key); create schema extensions;
    create function extensions.gen_random_bytes(n int) returns bytea language sql as $$select decode(substr(md5(random()::text)||md5(clock_timestamp()::text),1,n*2),'hex')$$;
    create function extensions.gen_salt(t text,n int) returns text language sql as $$select md5(random()::text)$$;
    create function extensions.crypt(v text,s text) returns text language sql as $$select md5(v)$$;
    create function extensions.digest(v text,algorithm text) returns bytea language sql as $$select decode(md5(v),'hex')$$;`);
  await db.exec(schema);
  await db.exec(readFileSync('supabase/migrations/20261026_billing_foundation.sql','utf8'));
  await db.exec(readFileSync('supabase/migrations/20261027_account_deletion.sql','utf8'));
  const account=await rpc<any>('zuntra_register',['delete@example.test','very-secure-password','Delete Me','']);
  token=account.token;userId=account.id;
  const workspace=await rpc<any>('zuntra_create_workspace',[token,'Delete Co','delete-co','business','#111111','#222222','ivory']);
  workspaceId=workspace.id;
  await db.exec(`insert into zuntra_subscriptions(workspace_id,stripe_customer_id,stripe_subscription_id,plan,status) values('${workspaceId}','cus_test','sub_test','pro','active') on conflict(workspace_id) do update set stripe_customer_id='cus_test',stripe_subscription_id='sub_test',plan='pro',status='active'`);
});
after(()=>db.close());

test('account deletion rejects a wrong password and an uncancelled subscription',async()=>{
  await assert.rejects(rpc('zuntra_delete_account',[token,'wrong-password']),/password/i);
  await assert.rejects(rpc('zuntra_delete_account',[token,'very-secure-password']),/Cancel the active subscription/i);
  assert.equal((await db.query('select id from zuntra_user_accounts where id=$1',[userId])).rows.length,1);
});

test('account deletion cascades owned workspace data after cancellation',async()=>{
  await db.exec(`update zuntra_subscriptions set cancel_at_period_end=true where workspace_id='${workspaceId}'`);
  await rpc('zuntra_delete_account',[token,'very-secure-password']);
  assert.equal((await db.query('select id from zuntra_user_accounts where id=$1',[userId])).rows.length,0);
  assert.equal((await db.query('select id from zuntra_workspaces where id=$1',[workspaceId])).rows.length,0);
});
