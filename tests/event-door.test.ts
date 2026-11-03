import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { attendanceSummary, attendeesFromCsv, badgeSheetHtml, parseScan } from '../src/utils/event-door';
import { parseCsv } from '../src/utils/csv';
import type { EventRegistration } from '../src/types';

const reg = (over: Partial<EventRegistration>): EventRegistration => ({ id: 'r', event_id: 'e1', name: 'Ada', email: 'a@x.test', ticket_type: 'general', ticket_code: 'AAAA1111', checked_in: false, created_at: '2026-01-01T00:00:00Z', ...over });

test('a scanned pass QR must belong to the selected event', () => {
  assert.deepEqual(parseScan(JSON.stringify({ eventId: 'e1', passCode: 'AB12CD34' }), 'e1'), { ticket: 'AB12CD34' });
  assert.match((parseScan(JSON.stringify({ eventId: 'other', passCode: 'AB12CD34' }), 'e1') as { error: string }).error, /does not belong/);
  assert.match((parseScan('{not json', 'e1') as { error: string }).error, /not an event pass/);
  assert.match((parseScan(JSON.stringify({ eventId: 'e1' }), 'e1') as { error: string }).error, /no pass code/);
  assert.deepEqual(parseScan('  ada@x.test ', 'e1'), { ticket: 'ada@x.test' });
  assert.ok('error' in parseScan('   ', 'e1'));
});

test('attendance counts by ticket type and by hour', () => {
  const summary = attendanceSummary([
    reg({ id: '1', checked_in: true, checked_in_at: '2026-05-01T09:10:00Z' }),
    reg({ id: '2', checked_in: true, checked_in_at: '2026-05-01T09:50:00Z', ticket_type: 'vip' }),
    reg({ id: '3', checked_in: true, checked_in_at: '2026-05-01T10:05:00Z' }),
    reg({ id: '4' }),
  ]);
  assert.equal(summary.total, 4); assert.equal(summary.checkedIn, 3); assert.equal(summary.rate, 75);
  assert.deepEqual(summary.byType, [{ type: 'general', total: 3, checkedIn: 2 }, { type: 'vip', total: 1, checkedIn: 1 }]);
  assert.deepEqual(summary.timeline, [{ hour: '2026-05-01T09:00', count: 2 }, { hour: '2026-05-01T10:00', count: 1 }]);
  assert.equal(attendanceSummary([]).rate, 0);
});

test('badge sheet escapes attendee text and only embeds PNG data URLs', () => {
  const item = { key: 'k1', name: '<img src=x onerror=alert(1)>', company: 'A&B', ticket_type: 'vip', caption: 'heyheyy.com/card/x' };
  const html = badgeSheetHtml('Expo <2026>', [item], { k1: 'javascript:alert(1)' });
  assert.ok(!html.includes('<img src=x'));
  assert.ok(html.includes('&lt;img src=x onerror=alert(1)&gt;') && html.includes('A&amp;B') && html.includes('Expo &lt;2026&gt;'));
  assert.ok(!html.includes('javascript:'));
  const ok = badgeSheetHtml('E', [item], { k1: 'data:image/png;base64,AAAA' });
  assert.ok(ok.includes('src="data:image/png;base64,AAAA"') && ok.includes('heyheyy.com/card/x'));
  assert.equal((ok.match(/<img /g) ?? []).length, 1, 'one QR per badge');
});

test('a scan of the badge QR (the attendee card link) becomes a card lookup', () => {
  assert.deepEqual(parseScan('https://heyheyy.com/card/ada-lovelace-3f9a2', 'e1'), { ticket: 'card:ada-lovelace-3f9a2' });
  assert.deepEqual(parseScan('https://x.test/p/grace-1a2b3/', 'e1'), { ticket: 'card:grace-1a2b3' });
  assert.match((parseScan('https://evil.test/login?next=/card/x', 'e1') as { error: string }).error, /not an event badge/);
  assert.match((parseScan('http://x.test/card/a/b', 'e1') as { error: string }).error, /not an event badge/);
});

// The check-in function on the real schema chain.
const db = new PGlite();
let owner = '', outsider = '', workspaceId = '', eventId = '';
const rpc = async (name: string, args: unknown[]) => (await db.query<{ r: any }>(`select ${name}(${args.map((_, i) => `$${i + 1}`).join(',')}) as r`, args)).rows[0].r;

before(async () => {
  const schema = readFileSync('supabase/migrations/20260926_full_setup_custom_auth.sql', 'utf8').replace('CREATE EXTENSION IF NOT EXISTS pgcrypto SCHEMA extensions;', '');
  await db.exec(`create role anon; create role authenticated; create role service_role bypassrls; create schema auth; create table auth.users(id uuid primary key); create schema extensions;
    create function extensions.gen_random_bytes(n int) returns bytea language sql as $$select decode(substr(md5(random()::text)||md5(clock_timestamp()::text),1,n*2),'hex')$$;
    create function extensions.gen_salt(t text,n int) returns text language sql as $$select md5(random()::text)$$;
    create function extensions.crypt(v text,s text) returns text language sql as $$select md5(v)$$;
    create function extensions.digest(v text,algorithm text) returns bytea language sql as $$select decode(md5(v),'hex')$$;`);
  await db.exec(schema);
  for (const file of ['20261030_harden_anonymous_rpcs', '20261107_event_checkin_feedback', '20261108_import_registrations', '20261109_event_attendee_cards']) await db.exec(readFileSync(`supabase/migrations/${file}.sql`, 'utf8'));
  owner = (await rpc('zuntra_register', ['o@example.test', 'very-secure-password', 'Owner', ''])).token;
  outsider = (await rpc('zuntra_register', ['x@example.test', 'very-secure-password', 'Out', ''])).token;
  workspaceId = (await rpc('zuntra_create_workspace', [owner, 'Expo Co', 'expo-co', 'business', '#111111', '#222222', 'ivory'])).id;
  eventId = await rpc('zuntra_create_event', [owner, workspaceId, { title: 'Expo', slug: 'expo-door', is_public: true }]);
  await db.query("select zuntra_register_event($1,'Ada Lovelace','ada@example.test','Analytical','general')", [eventId]);
});
after(() => db.close());

test('check-in works once, then names the attendee and the time; wrong people are refused', async () => {
  const code = (await db.query<{ ticket_code: string }>('select ticket_code from zuntra_registrations where event_id=$1', [eventId])).rows[0].ticket_code;
  await assert.rejects(rpc('zuntra_check_in', [outsider, eventId, code]), /denied|permission/i);
  await assert.rejects(rpc('zuntra_check_in', [owner, eventId, 'NOPE0000']), /Ticket not found/);
  await assert.rejects(rpc('zuntra_check_in', [owner, eventId, '   ']), /Ticket not found/);
  const first = await rpc('zuntra_check_in', [owner, eventId, code.toLowerCase()]);
  assert.equal(first.checked_in, true);
  await assert.rejects(rpc('zuntra_check_in', [owner, eventId, 'ada@example.test']), /Ada Lovelace was already checked in at \d{2} \w{3} \d{2}:\d{2} UTC/);
});

test('a generated pass QR decodes back to the same payload (camera fallback path)', async () => {
  const { default: QRCode } = await import('qrcode');
  const { default: jsQR } = await import('jsqr');
  const payload = JSON.stringify({ passCode: 'AB12CD34', name: 'Ada Lovelace', eventId: 'evt-1' });
  const qr = QRCode.create(payload, { errorCorrectionLevel: 'M' });
  const n = qr.modules.size, scale = 6, quiet = 4, size = (n + quiet * 2) * scale;
  const pixels = new Uint8ClampedArray(size * size * 4).fill(255);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (qr.modules.get(x, y)) {
    for (let dy = 0; dy < scale; dy++) for (let dx = 0; dx < scale; dx++) {
      const i = (((y + quiet) * scale + dy) * size + (x + quiet) * scale + dx) * 4; pixels[i] = pixels[i + 1] = pixels[i + 2] = 0;
    }
  }
  const found = jsQR(pixels, size, size);
  assert.equal(found?.data, payload);
  assert.deepEqual(parseScan(found!.data, 'evt-1'), { ticket: 'AB12CD34' });
});

test('CSV parsing handles quotes, semicolons, BOM and header variants', () => {
  assert.deepEqual(parseCsv('﻿Name,Email\r\n"Lovelace, Ada","ada@x.test"\r\n"Say ""hi""",b@x.test\r\n'), [['Name', 'Email'], ['Lovelace, Ada', 'ada@x.test'], ['Say "hi"', 'b@x.test']]);
  assert.deepEqual(parseCsv('a;b\n1;2'), [['a', 'b'], ['1', '2']]);
  const eb = attendeesFromCsv(parseCsv('First Name,Last Name,Email Address,Organization,Ticket Type\nAda,Lovelace,ada@x.test,Acme,VIP'));
  assert.deepEqual(eb.rows, [{ name: 'Ada Lovelace', email: 'ada@x.test', company: 'Acme', ticket_type: 'VIP' }]);
  assert.match(attendeesFromCsv(parseCsv('Name\nAda')).error!, /email column/i);
  assert.match(attendeesFromCsv(parseCsv('Email\nada@x.test')).error!, /name column/i);
  assert.match(attendeesFromCsv([['Name', 'Email']]).error!, /at least one/);
});

test('importing an attendee list adds passes, skips repeats and bad rows, and is admin only', async () => {
  const rows = [
    { name: 'Grace Hopper', email: 'Grace@Example.test', company: 'Navy', ticket_type: 'VIP' },
    { name: 'Ada Lovelace', email: 'ada@example.test', company: '', ticket_type: '' },   // already registered earlier
    { name: '', email: 'noname@example.test' },
    { name: 'Bad', email: 'not-an-email' },
    { name: 'Alan Turing', email: 'alan@example.test' },
  ];
  await assert.rejects(rpc('zuntra_import_registrations', [outsider, eventId, JSON.stringify(rows)]), /denied|permission/i);
  const result = await rpc('zuntra_import_registrations', [owner, eventId, JSON.stringify(rows)]);
  assert.equal(result.added, 2); assert.equal(result.skipped, 3); assert.equal(result.invalid.length, 2);
  const again = await rpc('zuntra_import_registrations', [owner, eventId, JSON.stringify(rows)]);
  assert.equal(again.added, 0);
  const saved = (await db.query<any>("select ticket_code, ticket_type, email from zuntra_registrations where event_id=$1 order by email", [eventId])).rows;
  assert.equal(saved.length, 3);
  assert.ok(saved.every(r => /^[0-9A-F]{8}$/.test(r.ticket_code)));
  assert.equal(saved.find(r => r.email === 'grace@example.test').ticket_type, 'vip');
  assert.equal(saved.find(r => r.email === 'alan@example.test').ticket_type, 'general');
  // imported people can be checked in at the door like anyone else
  const grace = saved.find(r => r.email === 'grace@example.test');
  assert.equal((await rpc('zuntra_check_in', [owner, eventId, grace.ticket_code])).checked_in, true);
  await assert.rejects(rpc('zuntra_import_registrations', [owner, eventId, '[]']), /empty/);
  await assert.rejects(rpc('zuntra_import_registrations', [owner, 'missing', '[]']), /Event not found/);
});

test('attendee cards: created once, public data only, badge list, and the badge QR checks people in', async () => {
  const before = (await db.query<any>("select count(*)::int n from zuntra_registrations where event_id=$1 and card_id is null", [eventId])).rows[0].n;
  assert.ok(before >= 3);
  await assert.rejects(rpc('zuntra_create_event_cards', [outsider, eventId]), /denied|permission/i);
  const first = await rpc('zuntra_create_event_cards', [owner, eventId]);
  assert.equal(first.created, before);
  assert.equal((await rpc('zuntra_create_event_cards', [owner, eventId])).created, 0, 'running it again creates nothing');
  const cards = (await db.query<any>("select c.slug, c.name, c.template_id, c.is_active, c.meta, c.channels, r.ticket_code, r.email from zuntra_registrations r join zuntra_cards c on c.id=r.card_id where r.event_id=$1", [eventId])).rows;
  assert.equal(new Set(cards.map(c => c.slug)).size, cards.length, 'slugs are unique');
  for (const c of cards) {
    assert.equal(c.template_id, 'event_pass'); assert.equal(c.is_active, true);
    const text = JSON.stringify([c.meta, c.channels, c.name]);
    assert.ok(!text.includes(c.ticket_code), 'the admission code is not on the public card');
    assert.ok(!text.includes(c.email), 'the email is not on the public card');
    assert.equal(c.meta.event_details.event_name, 'Expo');
  }
  const badges = await db.query<any>('select * from zuntra_event_badges($1,$2)', [owner, eventId]);
  assert.equal(badges.rows.length, cards.length);
  await assert.rejects(db.query('select * from zuntra_event_badges($1,$2)', [outsider, eventId]), /denied|permission/i);
  // scanning a badge QR checks in the owner of that card; the same person cannot be checked in twice
  const alan = cards.find(c => c.email === 'alan@example.test');
  const res = await rpc('zuntra_check_in', [owner, eventId, `card:${alan.slug}`]);
  assert.equal(res.email, 'alan@example.test');
  await assert.rejects(rpc('zuntra_check_in', [owner, eventId, `card:${alan.slug}`]), /Alan Turing was already checked in/);
  await assert.rejects(rpc('zuntra_check_in', [owner, eventId, 'card:no-such-card']), /Ticket not found/);
});
