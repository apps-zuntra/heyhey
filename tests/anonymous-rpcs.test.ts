import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';

const db = new PGlite();

let ownerToken = '';
let workspaceId = '';
let cardId = '';
let eventId = '';
let eventSlug = 'security-summit-2026';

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
  await db.exec(readFileSync('supabase/migrations/20261026_contact_pipeline.sql', 'utf8'));
  await db.exec(readFileSync('supabase/migrations/20261028_lead_assignment_guard.sql', 'utf8'));
  await db.exec(readFileSync('supabase/migrations/20261030_harden_anonymous_rpcs.sql', 'utf8'));

  const owner = await rpc<any>('zuntra_register', ['security_admin@example.test', 'super-secret-password-123', 'SecAdmin', '']);
  ownerToken = owner.token;
  const ws = await rpc<any>('zuntra_create_workspace', [ownerToken, 'Security Org', 'sec-org', 'business', '#000000', '#ffffff', 'obsidian']);
  workspaceId = ws.id;

  await rpc('zuntra_create_card', [ownerToken, workspaceId, { slug: 'sec-card', name: 'Security Specialist', is_active: true }]);
  const cardRow = (await db.query<any>("select id from zuntra_cards where slug='sec-card'")).rows[0];
  cardId = cardRow.id;

  await rpc('zuntra_create_event', [
    ownerToken,
    workspaceId,
    {
      slug: eventSlug,
      title: 'Global Security Summit',
      description: 'Annual gathering of cyber security researchers.',
      venue: 'Metropolitan Convention Hall',
      is_public: true,
      meta: {
        capacity: 2,
        ticket_types: [
          { id: 'general', name: 'General Admission' },
          { id: 'vip', name: 'VIP Pass' },
        ],
      },
    },
  ]);
  const eventRow = (await db.query<any>(`select id from zuntra_events where slug='${eventSlug}'`)).rows[0];
  eventId = eventRow.id;
});

after(() => db.close());

// ── 1. zuntra_exchange_contact ────────────────────────────────────────────────
test('zuntra_exchange_contact accepts valid contact and records lead', async () => {
  await rpc('zuntra_exchange_contact', [cardId, 'Elena Rostova', 'elena@rostova.test', '+1234567890', 'Rostova Capital', 'Looking for enterprise deployment']);
  const lead = (await db.query<any>("select * from zuntra_leads where contact_email='elena@rostova.test'")).rows[0];
  assert.ok(lead);
  assert.equal(lead.contact_name, 'Elena Rostova');
  assert.equal(lead.contact_company, 'Rostova Capital');
});

test('zuntra_exchange_contact rejects invalid names', async () => {
  await assert.rejects(
    rpc('zuntra_exchange_contact', [cardId, '', 'test@example.test']),
    /Name must be between 1 and 120 characters/i
  );
  await assert.rejects(
    rpc('zuntra_exchange_contact', [cardId, 'A'.repeat(121), 'test@example.test']),
    /Name must be between 1 and 120 characters/i
  );
});

test('zuntra_exchange_contact rejects invalid email formats', async () => {
  await assert.rejects(
    rpc('zuntra_exchange_contact', [cardId, 'John Doe', 'not-an-email']),
    /Enter a valid email address/i
  );
});

test('zuntra_exchange_contact rejects oversized phone, company, and note', async () => {
  await assert.rejects(
    rpc('zuntra_exchange_contact', [cardId, 'John Doe', 'john@example.test', '1'.repeat(51)]),
    /Phone number must not exceed 50 characters/i
  );
  await assert.rejects(
    rpc('zuntra_exchange_contact', [cardId, 'John Doe', 'john@example.test', '', 'C'.repeat(121)]),
    /Company name must not exceed 120 characters/i
  );
  await assert.rejects(
    rpc('zuntra_exchange_contact', [cardId, 'John Doe', 'john@example.test', '', '', 'N'.repeat(2001)]),
    /Note must not exceed 2000 characters/i
  );
});

test('zuntra_exchange_contact ignores duplicate submissions within 24 hours', async () => {
  const email = 'duplicate_lead@example.test';
  await rpc('zuntra_exchange_contact', [cardId, 'Duplicate User', email]);
  // Second submission with same card and email
  await rpc('zuntra_exchange_contact', [cardId, 'Duplicate User', email]);

  const count = (await db.query<any>("select count(*) as c from zuntra_leads where contact_email=$1", [email])).rows[0].c;
  assert.equal(Number(count), 1);
});

// ── 2. zuntra_log_card_event ──────────────────────────────────────────────────
test('zuntra_log_card_event accepts allowed event types and stores metadata', async () => {
  await rpc('zuntra_log_card_event', [cardId, 'view', { referrer: 'https://google.com' }]);
  await rpc('zuntra_log_card_event', [cardId, 'qr_scan', { mode: 'camera' }]);
  await rpc('zuntra_log_card_event', [cardId, 'linkedin_click', {}]);

  const events = (await db.query<any>('select * from zuntra_card_events where card_id=$1', [cardId])).rows;
  assert.ok(events.length >= 3);
});

test('zuntra_log_card_event rejects unlisted event types', async () => {
  await assert.rejects(
    rpc('zuntra_log_card_event', [cardId, 'arbitrary_injection', {}]),
    /Invalid card event type/i
  );
});

test('zuntra_log_card_event rejects metadata over 2 KB', async () => {
  const hugeMeta = { payload: 'X'.repeat(2500) };
  await assert.rejects(
    rpc('zuntra_log_card_event', [cardId, 'view', hugeMeta]),
    /Event metadata exceeds the 2 KB limit/i
  );
});

// ── 3. zuntra_register_event ──────────────────────────────────────────────────
test('zuntra_register_event registers attendee and returns credential', async () => {
  const reg = await rpc<any>('zuntra_register_event', [eventId, 'Alice Att', 'alice@summit.test', 'Summit Co', 'vip']);
  assert.ok(reg.id);
  assert.equal(reg.name, 'Alice Att');
  assert.equal(reg.ticket_type, 'vip');
  assert.ok(reg.ticket_code);
});

test('zuntra_register_event rejects invalid ticket types', async () => {
  await assert.rejects(
    rpc('zuntra_register_event', [eventId, 'Hacker', 'hacker@summit.test', '', 'root_pass']),
    /valid ticket type/i
  );
});

test('zuntra_register_event generic duplicate message prevents attendee enumeration', async () => {
  // First registration succeeds
  await rpc('zuntra_register_event', [eventId, 'Bob Att', 'bob@summit.test', '', 'general']);

  // Second registration for same email receives generic message without confirming existence
  await assert.rejects(
    rpc('zuntra_register_event', [eventId, 'Bob Att', 'bob@summit.test', '', 'general']),
    /Registration received/i
  );
});

test('zuntra_register_event enforces capacity limit', async () => {
  // Event capacity is 2; Alice and Bob are already registered (2 slots used).
  await assert.rejects(
    rpc('zuntra_register_event', [eventId, 'Charlie Att', 'charlie@summit.test', '', 'general']),
    /capacity reached/i
  );
});

// ── 4. zuntra_public_event ────────────────────────────────────────────────────
test('zuntra_public_event returns only safe public fields, removing org_id and meta', async () => {
  const event = await rpc<any>('zuntra_public_event', [eventSlug]);
  assert.ok(event);
  assert.equal(event.id, eventId);
  assert.equal(event.slug, eventSlug);
  assert.equal(event.title, 'Global Security Summit');
  assert.equal(event.venue, 'Metropolitan Convention Hall');
  assert.ok(Array.isArray(event.ticket_types));

  // Verify internal columns are strictly stripped
  assert.equal(event.org_id, undefined, 'org_id must not be exposed');
  assert.equal(event.meta, undefined, 'raw meta must not be exposed');
});
