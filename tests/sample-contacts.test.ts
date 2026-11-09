import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { PGlite } from '@electric-sql/pglite';

const db = new PGlite();
let owner = ''; let outsider = ''; let org = ''; let orgNoCard = '';

async function rpc<T>(name: string, args: unknown[] = []) {
  const values = args.map((_, i) => `$${i + 1}`).join(',');
  return (await db.query<{ result: T }>(`select ${name}(${values}) as result`, args)).rows[0].result;
}
const count = async (where = 'true') => Number((await db.query<any>(`select count(*)::int n from zuntra_leads where ${where}`)).rows[0].n);

before(async () => {
  await db.exec(`create role anon; create role authenticated; create role service_role bypassrls; create schema auth; create table auth.users(id uuid primary key); create schema extensions;
    create function extensions.gen_random_bytes(n int) returns bytea language sql as $$select decode(substr(md5(random()::text)||md5(clock_timestamp()::text),1,n*2),'hex')$$;
    create function extensions.gen_salt(t text,n int) returns text language sql as $$select md5(random()::text)$$;
    create function extensions.crypt(v text,s text) returns text language sql as $$select md5(v)$$;
    create function extensions.digest(v text,algorithm text) returns bytea language sql as $$select decode(md5(v),'hex')$$;`);
  for (const f of readdirSync('supabase/migrations').filter(f => f.endsWith('.sql') && !f.startsWith('.')).sort()) {
    let sql = readFileSync(join('supabase/migrations', f), 'utf8');
    sql = sql.replace(/CREATE EXTENSION IF NOT EXISTS pgcrypto( SCHEMA extensions)?;?/gi, '').replace(/notify pgrst,'reload schema';?/gi, '');
    await db.exec(sql);
  }
  owner = (await rpc<any>('zuntra_register', ['o@example.test', 'very-secure-password', 'Owner', ''])).token;
  outsider = (await rpc<any>('zuntra_register', ['x@example.test', 'very-secure-password', 'Outsider', ''])).token;
  org = (await rpc<any>('zuntra_create_workspace', [owner, 'Sample Co', 'sample-co', 'business', '#111111', '#222222', 'ivory'])).id;
  orgNoCard = (await rpc<any>('zuntra_create_workspace', [owner, 'Empty Co', 'empty-co', 'business', '#111111', '#222222', 'ivory'])).id;
  await rpc('zuntra_create_card', [owner, org, { slug: 'sample-card', name: 'Owner', is_active: true }]);
});
after(() => db.close());

test('sample contacts cannot be added before a card exists, or by an outsider', async () => {
  await assert.rejects(rpc('zuntra_load_sample_contacts', [owner, orgNoCard]), /create a card first/i);
  await assert.rejects(rpc('zuntra_load_sample_contacts', [outsider, org]), /access denied|not a member|permission/i);
  assert.equal(await count(), 0);
});

test('loading adds marked samples once; clearing removes only the samples', async () => {
  const card = (await db.query<any>("select id from zuntra_cards where slug='sample-card'")).rows[0].id;
  await rpc('zuntra_exchange_contact', [card, 'Real Person', 'real@example.test', '', '', 'A real contact']);

  assert.equal(await rpc('zuntra_load_sample_contacts', [owner, org]), 6);
  assert.equal(await rpc('zuntra_load_sample_contacts', [owner, org]), 0, 'a second load adds nothing');
  assert.equal(await count(), 7);
  assert.equal(await count(`tags @> '["Sample"]'::jsonb`), 6);
  assert.equal(await count(`contact_email = 'real@example.test' and not (hidden_data ? 'sample')`), 1);

  await assert.rejects(rpc('zuntra_clear_sample_contacts', [outsider, org]), /access denied|not a member|permission/i);
  assert.equal(await count(), 7);

  assert.equal(await rpc('zuntra_clear_sample_contacts', [owner, org]), 6);
  assert.equal(await count(), 1);
  assert.equal(await count(`contact_email = 'real@example.test'`), 1, 'the real contact is untouched');
  assert.equal(await rpc('zuntra_clear_sample_contacts', [owner, org]), 0);
});

test('merging two contacts keeps one, fills blanks, joins notes and trashes the other', async () => {
  const card = (await db.query<any>("select id from zuntra_cards where slug='sample-card'")).rows[0].id;
  await db.exec(`insert into zuntra_leads(card_id,contact_name,contact_email,contact_phone,contact_note,tags) values
    ('${card}','Ann A','ann@example.test','','first note','["a"]'),
    ('${card}','Ann B','ann@example.test','555 0100','second note','["b"]')`);
  const ids = (await db.query<any>("select id from zuntra_leads where contact_email='ann@example.test' order by id")).rows.map(r => r.id);
  await assert.rejects(rpc('zuntra_merge_leads', [outsider, org, ids[0], ids[1]]), /access denied|not a member|permission/i);
  await rpc('zuntra_merge_leads', [owner, org, ids[0], ids[1]]);
  const kept = (await db.query<any>('select * from zuntra_leads where id=$1', [ids[0]])).rows[0];
  const gone = (await db.query<any>('select deleted_at from zuntra_leads where id=$1', [ids[1]])).rows[0];
  assert.equal(kept.contact_phone, '555 0100');
  assert.match(kept.contact_note, /first note[\s\S]*second note/);
  assert.deepEqual([...kept.tags].sort(), ['a', 'b']);
  assert.ok(gone.deleted_at, 'the other copy is in the trash');
  await assert.rejects(rpc('zuntra_merge_leads', [owner, org, ids[0], ids[0]]), /two different/i);
});
