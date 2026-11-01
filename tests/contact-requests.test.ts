import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';

const db = new PGlite();

async function rpc<T>(name: string, args: unknown[] = []): Promise<T> {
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
  await db.exec(readFileSync('supabase/migrations/20261029_contact_requests.sql', 'utf8'));
});

after(() => db.close());

test('valid contact request creates a row and returns success', async () => {
  const res = await rpc<{ success: boolean }>('zuntra_submit_contact_request', [
    'Elena Brooks',
    'elena@meridian.com',
    'Meridian Capital',
    'Enterprise Demo',
    'We are interested in provisioning 50 digital cards for our sales team.',
  ]);
  assert.equal(res.success, true);

  const row = (await db.query<any>(
    "select * from zuntra_contact_requests where email = 'elena@meridian.com'"
  )).rows[0];
  assert.ok(row);
  assert.equal(row.name, 'Elena Brooks');
  assert.equal(row.company, 'Meridian Capital');
  assert.equal(row.subject, 'Enterprise Demo');
  assert.equal(row.message, 'We are interested in provisioning 50 digital cards for our sales team.');
});

test('invalid email is rejected', async () => {
  await assert.rejects(
    rpc('zuntra_submit_contact_request', [
      'John Doe',
      'invalid-email',
      '',
      '',
      'Hello there, this is a test message.',
    ]),
    /valid email/i
  );
});

test('name exceeding 120 characters is rejected', async () => {
  const longName = 'A'.repeat(121);
  await assert.rejects(
    rpc('zuntra_submit_contact_request', [
      longName,
      'test@example.com',
      '',
      '',
      'Hello there, this is a test message.',
    ]),
    /Name must be between 1 and 120 characters/i
  );
});

test('message shorter than 10 characters is rejected', async () => {
  await assert.rejects(
    rpc('zuntra_submit_contact_request', [
      'Valid Name',
      'test@example.com',
      '',
      '',
      'Too short',
    ]),
    /at least 10 characters/i
  );
});

test('rate limit triggers after 5 requests from the same email fallback', async () => {
  const email = 'spammer@example.test';
  for (let i = 0; i < 5; i++) {
    const res = await rpc<{ success: boolean }>('zuntra_submit_contact_request', [
      `Spammer ${i}`,
      email,
      'Spam Corp',
      'Inquiry',
      `This is spam message number ${i} which is long enough.`,
    ]);
    assert.equal(res.success, true);
  }

  await assert.rejects(
    rpc('zuntra_submit_contact_request', [
      'Spammer 6',
      email,
      'Spam Corp',
      'Inquiry',
      'This should trigger the rate limit error.',
    ]),
    /Too many contact requests/i
  );
});
