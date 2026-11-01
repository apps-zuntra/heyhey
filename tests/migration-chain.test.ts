import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { PGlite } from '@electric-sql/pglite';

const db = new PGlite();

before(async () => {
  await db.exec(`
    create role anon; create role authenticated; create role service_role bypassrls; create schema auth; create table auth.users(id uuid primary key); create schema extensions;
    create function extensions.gen_random_bytes(n int) returns bytea language sql as $$select decode(substr(md5(random()::text)||md5(clock_timestamp()::text),1,n*2),'hex')$$;
    create function extensions.gen_salt(t text,n int) returns text language sql as $$select md5(random()::text)$$;
    create function extensions.crypt(v text,s text) returns text language sql as $$select md5(v)$$;
    create function extensions.digest(v text,algorithm text) returns bytea language sql as $$select decode(md5(v),'hex')$$;
  `);
});

after(() => db.close());

test('empty database is brought to current schema by running migrations in order', async () => {
  const migrationsDir = 'supabase/migrations';
  const files = readdirSync(migrationsDir)
    .filter((f) => f.endsWith('.sql') && !f.startsWith('.'))
    .sort();

  assert.ok(files.length > 5, 'expected migration files in directory');

  for (const file of files) {
    let sql = readFileSync(join(migrationsDir, file), 'utf8');
    // Normalize environment-specific extension creation and PostgREST reload notification
    sql = sql.replace(/CREATE EXTENSION IF NOT EXISTS pgcrypto( SCHEMA extensions)?;?/gi, '');
    sql = sql.replace(/notify pgrst,'reload schema';?/gi, '');

    await db.exec(sql);
  }

  // Verify core tables exist and are structured properly
  const tables = (
    await db.query<{ tablename: string }>(
      "SELECT tablename FROM pg_catalog.pg_tables WHERE schemaname = 'public'"
    )
  ).rows.map((r) => r.tablename);

  assert.ok(tables.includes('zuntra_user_accounts'), 'zuntra_user_accounts must exist');
  assert.ok(tables.includes('zuntra_user_sessions'), 'zuntra_user_sessions must exist');
  assert.ok(tables.includes('zuntra_workspaces'), 'zuntra_workspaces must exist');
  assert.ok(tables.includes('zuntra_cards'), 'zuntra_cards must exist');
  assert.ok(tables.includes('zuntra_leads'), 'zuntra_leads must exist');
  assert.ok(tables.includes('zuntra_contact_requests'), 'zuntra_contact_requests must exist');

  // Verify additive column from latest migrations
  const leadCols = (
    await db.query<{ column_name: string }>(
      "SELECT column_name FROM information_schema.columns WHERE table_name = 'zuntra_leads'"
    )
  ).rows.map((r) => r.column_name);

  assert.ok(leadCols.includes('source_ip'), 'zuntra_leads must have source_ip column');
  assert.ok(leadCols.includes('assigned_user_id'), 'zuntra_leads must have assigned_user_id column');
});
