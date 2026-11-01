import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';

const db = new PGlite();

async function rpc<T>(name: string, args: unknown[] = []): Promise<T> {
  const values = args.map((_, i) => `$${i + 1}`).join(',');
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
  await db.exec(readFileSync('supabase/migrations/20261031_auth_hardening.sql', 'utf8'));

  await rpc('zuntra_register', ['user@example.test', 'correct-password-123', 'User Test', '']);
});

after(() => db.close());

test('login error is identical for nonexistent account and wrong password', async () => {
  const nonexistent = await rpc<{ error?: string }>('zuntra_login', ['nonexistent@example.test', 'some-password']);
  const wrongPass = await rpc<{ error?: string }>('zuntra_login', ['user@example.test', 'wrong-password']);

  assert.equal(nonexistent.error, 'Incorrect email or password.');
  assert.equal(wrongPass.error, 'Incorrect email or password.');
  assert.equal(nonexistent.error, wrongPass.error);
});

test('recover error is identical for nonexistent account and wrong recovery code', async () => {
  const nonexistent = await rpc<{ error?: string }>('zuntra_recover_account', [
    'nonexistent@example.test',
    'DEADBEEF12345678',
    'new-password-123',
  ]);
  const wrongCode = await rpc<{ error?: string }>('zuntra_recover_account', [
    'user@example.test',
    'WRONGCODE1234567',
    'new-password-123',
  ]);

  assert.equal(nonexistent.error, 'The email or recovery code is incorrect.');
  assert.equal(wrongCode.error, 'The email or recovery code is incorrect.');
  assert.equal(nonexistent.error, wrongCode.error);
});

test('five failed recovery attempts locks the account', async () => {
  await rpc('zuntra_register', ['lockme@example.test', 'my-secret-password-1', 'Lock Me', '']);

  for (let i = 0; i < 4; i++) {
    const res = await rpc<{ error?: string }>('zuntra_recover_account', ['lockme@example.test', 'BADCODE' + i, 'new-password-123']);
    assert.equal(res.error, 'The email or recovery code is incorrect.');
  }

  const fifth = await rpc<{ error?: string }>('zuntra_recover_account', ['lockme@example.test', 'BADCODE5', 'new-password-123']);
  assert.match(fifth.error || '', /Account locked/i);

  const { rows } = await db.query<{ locked: boolean }>(
    "select locked_until > now() as locked from zuntra_user_accounts where email = 'lockme@example.test'"
  );
  assert.equal(rows[0].locked, true);
});
