import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';

const db = new PGlite();
let aliceToken = '';
let bobToken = '';
let bobRecovery = '';
let workspaceId = '';
async function rpc<T>(name:string,args:unknown[]=[]){const values=args.map((_,i)=>`$${i+1}`).join(',');const {rows}=await db.query<{result:T}>(`select ${name}(${values}) as result`,args);return rows[0].result;}

before(async()=>{
  let schema=readFileSync('supabase/migrations/20260926_full_setup_custom_auth.sql','utf8').replace('CREATE EXTENSION IF NOT EXISTS pgcrypto SCHEMA extensions;','');
  await db.exec(`create role anon; create role authenticated; create role service_role bypassrls; create schema auth; create table auth.users(id uuid primary key); create schema extensions;
    create function extensions.gen_random_bytes(n int) returns bytea language sql as $$select decode(substr(md5(random()::text)||md5(clock_timestamp()::text),1,n*2),'hex')$$;
    create function extensions.gen_salt(t text,n int) returns text language sql as $$select md5(random()::text)$$;
    create function extensions.crypt(v text,s text) returns text language sql as $$select md5(v)$$;`);
  await db.exec(`create function extensions.digest(v text,algorithm text) returns bytea language sql as $$select decode(md5(v),'hex')$$;`);
  await db.exec(schema);
  const alice=await rpc<any>('zuntra_register',['alice@example.test','very-secure-password','Alice','']);
  const bob=await rpc<any>('zuntra_register',['bob@example.test','very-secure-password','Bob','']);
  aliceToken=alice.token;bobToken=bob.token;bobRecovery=bob.recovery_code;
  const workspace=await rpc<any>('zuntra_create_workspace',[aliceToken,'Alice Studio','alice-studio','business','#111','#222','ivory']);
  workspaceId=workspace.id;
});
after(()=>db.close());

test('failed custom logins persist attempts and lock the account',async()=>{
  for(let i=0;i<5;i++){const result=await rpc<any>('zuntra_login',['alice@example.test','wrong-password']);assert.ok(result.error);}
  const {rows}=await db.query<{failed_attempts:number;locked:boolean}>(`select failed_attempts,locked_until>now() as locked from zuntra_user_accounts where email='alice@example.test'`);
  assert.equal(rows[0].failed_attempts,5);assert.equal(rows[0].locked,true);
});

test('organization invitations activate existing custom accounts and enforce roles',async()=>{
  await rpc('zuntra_invite_member',[aliceToken,workspaceId,'bob@example.test','member']);
  const workspaces=await db.query<any>('select * from zuntra_get_workspaces($1)',[bobToken]);
  assert.equal(workspaces.rows[0].id,workspaceId);
  await assert.rejects(rpc('zuntra_invite_member',[bobToken,workspaceId,'eve@example.test','member']),/permission/);
  const members=await db.query<any>('select * from zuntra_list_members($1,$2)',[aliceToken,workspaceId]);
  assert.equal(members.rows.find(member=>member.user_email==='bob@example.test')?.status,'active');
});

test('custom recovery rotates the recovery code and revokes prior sessions',async()=>{
  const recovered=await rpc<any>('zuntra_recover_account',['bob@example.test',bobRecovery,'another-secure-password']);
  assert.notEqual(recovered.recovery_code,bobRecovery);
  assert.equal(await rpc('zuntra_validate_session',[bobToken]),null);
  const oldCode=await rpc<any>('zuntra_recover_account',['bob@example.test',bobRecovery,'third-secure-password']);
  assert.ok(oldCode.error);
});
