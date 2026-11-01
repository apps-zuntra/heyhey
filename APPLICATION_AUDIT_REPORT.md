# Application Audit Report: Zuntra Digital Cards

Audit date: 2026-10-26. Audience: the Antigravity coding agent, plus the project owner.
This report is the only file created by this audit. No project source, config, or database was modified during it.

**Confidence labels used below**
- **Confirmed**: verified by reading the code, or by running something.
- **Risk**: plausible from the code, but not proven.
- **Improvement**: optional.

---

## 1. Executive summary

**Health: functional and compiling, but not production-ready on three fronts.** These are the public marketing site's lead capture, the integrity of the database migration chain, and abuse resistance on the public write endpoints.

| Area | State |
|---|---|
| Typecheck, build, tests (52/52) | Pass |
| `npm audit --omit=dev` | 0 vulnerabilities |
| Authorization on authenticated RPCs | Sound: every workspace RPC checks session and role in SQL |
| Secrets in client code | None found |
| Marketing Contact form | **Fake**: shows "sent" and discards the data |
| Public card URL rendering | Two templates render unsanitized URLs |
| Migration chain | **Not replayable** from scratch |
| Public write RPCs | No validation, no rate limit |
| SEO | Client-rendered only, soft 404s, incomplete sitemap |

No Critical defect was confirmed. There are 4 High, 11 Medium and 6 Low findings (Section 3).

**Prior changes in this working tree.** An earlier turn in this session (before this audit) made fixes. They are listed in Section 11, because they are uncommitted and affect the findings below.

---

## 2. Architecture and stack

- **Frontend:** Vite 8, React 19, TypeScript 7 (`strict: false`), Tailwind 4. 204 tracked files. About 12k lines in `src/components`.
- **Routing:** a hand-written router in `src/App.tsx` using `pushState`, a global click interceptor, and `if (slug === ...)` chains. Admin routes are `/admin/*` and `/app/:workspaceId/...`, parsed by `src/app/navigation.ts`. Public routes are `/card/:slug`, `/p/:slug`, `/event/:slug`, `/checkin/:id`.
- **Backend:** Supabase Postgres. There is no REST or RLS access to tables: all raw tables are deny-all, and all access goes through `SECURITY DEFINER` RPCs named `zuntra_*`, called with the anon key. Auth is custom: email and password in `zuntra_user_accounts` (bcrypt via pgcrypto), opaque session tokens in `zuntra_user_sessions`, and a one-time recovery code.
- **Client session:** the token is stored in `localStorage` (`zuntra_secure_session`, `src/lib/auth.tsx:19-20`), with a 30-day expiry.
- **Billing:** three Supabase Edge Functions (Deno): `create-checkout-session`, `create-portal-session`, `stripe-webhook`. The state table is `zuntra_subscriptions`. Edge functions authenticate with the `x-zuntra-session` header.
- **Hosting:** Vercel, SPA rewrite of every path to `index.html` (`vercel.json`). Also a service worker (`public/sw.js`) and a PWA manifest.
- **Tests:** `node --test` with `tsx` and an in-memory Postgres (PGlite). 10 files, 52 tests. They cover SQL RPC behavior, store logic and presentation helpers.

---

## 3. Findings

Each ID is referenced in Sections 9 and 10.

### High

**H1. Contact form silently discards submissions. Confirmed.**
- Files: `src/pages/ContactPage.tsx:158-165`.
- Evidence: `handleSubmit` calls `setTimeout(() => setFormState("sent"), 1200)` and resets the form. There is no network call.
- Impact: every inbound sales or support message from the site is lost while the visitor sees success. This is a "fake success message" under the audit spec.
- Related: `src/pages/company/BookDemoPage.tsx` has no form at all, and its slug is set to `contact-us`. Where its CTA leads is not verified.
- Fix: see T1.

**H2. Unsanitized URLs rendered in public card templates. Confirmed missing sanitization. Exploitability unverified.**
- Files:
  - `src/components/card/templates/ExecutiveCard.tsx:123` (`employee.calendar_url`) and `:151` (`employee.linkedin_url`).
  - `src/components/card/templates/CreatorCard.tsx:132` (`p.url`, from `creator_details.projects`).
  - `src/components/card/templates/IdentityCard.tsx:63` (`c.href`). Origin of `c.href` not traced.
- Evidence: other templates wrap the same fields in `safeWebUrl()` (`src/utils/presentation.ts:3`), which rejects `javascript:`, `data:` and similar. These templates do not. Neither `employeeFromRecord` (`src/lib/card-record.ts`) nor the SQL RPCs validate URL schemes.
- Impact: a workspace member can store `javascript:...` in a card field, and a visitor who clicks that link on the public card runs it. Whether React 19 blocks `javascript:` hrefs was not tested here.
- Related: `src/utils/vcard.ts:60` falls back to the raw `linkedin_url` when `safeWebUrl` returns empty.
- Fix: see T2.

**H3. Migration chain cannot be replayed, and session-token storage differs between files. Confirmed (replay), Risk (live state).**
- Evidence:
  - I replayed `20260926_full_setup_custom_auth.sql` and then `20261015_live_db_security_and_schema_sync.sql` on in-memory Postgres. `20261015` failed with `cannot change return type of existing function`.
  - `20260926_full_setup_custom_auth.sql` stores session tokens as SHA-256 hashes (`zuntra_session_user_id` compares `token = encode(digest(p_token,'sha256'),'hex')`).
  - `20261015` and `20260926_top_secure_custom_auth.sql` compare `token = p_token` (plaintext).
  - All tests build only from `20260926_full_setup_custom_auth.sql` plus the 2026-10-26+ migrations. Nothing tests the full chain.
  - `REPAIR_STATUS.md` states live project access was denied, so the live schema state is unknown.
- Impact: a fresh environment cannot be built from `supabase/migrations/`. If the live database matches the plaintext variant, session tokens are stored unhashed, so a database read leak yields usable sessions.
- Fix: see T3. The live database must be inspected first (migration risk, Section 10).

**H4. Anonymous write endpoints have no validation, size limits or rate limiting. Confirmed.**
- Files: `supabase/migrations/20260926_full_setup_custom_auth.sql`.
  - `zuntra_exchange_contact` (~line 1143): inserts into `zuntra_leads` with only a card-active check. No email format check, no length caps, empty names allowed.
  - `zuntra_log_card_event` (~line 1093): accepts any `event_type` text and any `event_metadata` JSONB size, for any active card id.
  - `zuntra_register_event` (~line 975): free-text `ticket_type`, no length caps, no capacity limit. Its duplicate error confirms whether an email is registered for an event.
- Impact: lead spam in a customer's CRM, unbounded table growth, analytics poisoning, and attendee-email enumeration.
- Fix: see T4.

### Medium

**M1. Account lockout is a denial-of-service lever, and several endpoints enumerate accounts. Confirmed.**
- Evidence: `zuntra_login` locks any account for 15 minutes after 5 failures, by email only. `zuntra_register` says "An account with this email already exists." `zuntra_recover_account` distinguishes "Account not found." from "Invalid recovery code." There is no per-IP or per-source limit, and bcrypt work per attempt is unthrottled.
- Fix: T5.

**M2. Public event RPC returns the whole event row. Confirmed.**
- File: `zuntra_public_event` (~line 891) returns `to_jsonb(e)`, which includes `org_id`, `meta`, `created_at`, `updated_at`.
- Impact: any private data placed in `meta` becomes public.
- Fix: T4.

**M3. Event creation and lead assignment rely on client-supplied values. Partly fixed.**
- Event: `zuntra_create_event` takes `id` and `slug` from the client and casts `start_at`/`end_at` directly, so bad input surfaces as raw SQL errors.
- Lead assignment: unrestricted `assigned_user_id` was found and fixed in `20261028_lead_assignment_guard.sql` (see Section 11). That migration is **not applied**.

**M4. No security headers or CSP; third-party font blocking render. Confirmed.**
- Evidence: `vercel.json` has only the rewrite. `index.html` loads Google Fonts as a render-blocking stylesheet. Avatars are generated from `api.dicebear.com` at sign-up (`src/lib/auth.tsx:28`), which sends the user's full name to a third party.
- Fix: T6.

**M5. SEO is client-rendered only. Confirmed.**
- Evidence:
  - `index.html` has a single static title and description and no canonical, Open Graph tags or JSON-LD. All per-page tags are set by JavaScript in `src/utils/seo.ts`.
  - `vercel.json` rewrites every path to `index.html` with status 200, so unknown URLs return HTTP 200 (soft 404).
  - `public/sitemap.xml` lists 15 URLs. It omits `/contact`, `/product`, `/solutions`, `/blog`, `/about`, `/privacy`, `/terms`, `/security`, `/careers`, `/virtual-backgrounds`, `/contact-management`, `/analytics`, `/freelancers`, `/small-business`, `/sales-teams`, `/recruiters-and-networking`, `/book-a-demo`. It includes `/login`, `/signup` and `/design-studio`, which should not be indexed.
  - Alias routes (`/wallet` and `/digital-wallet`, `/business` and `/teams`, and so on) serve identical content under several URLs. Canonicals come from each page's `canonicalPath`, not the alias.
  - The domain is inconsistent: pages and sitemap use `zuntra.cards`, contact emails use `zuntra.com` (`ContactPage.tsx:25-45`).
  - `updatePageSEO` never sets `robots`, `og:image` or `twitter:image`.
- Fix: T7.

**M6. Dead and duplicated code. Confirmed.**
- Evidence: no importers exist for `src/components/marketing/LegacyLanding.tsx`, `src/components/marketing/TopicPages.tsx`, or anything under `src/components/marketing/pages/*`. They duplicate the live `src/pages/*`. `gsap` is listed in `package.json` and imported nowhere. `scripts/replace-buttons.{js,cjs}` and `replace-inputs.cjs` are one-off codemods.
- Impact: well over 1,700 lines (`LegacyLanding` 694, `TopicPages` 1,040, plus five page files) of confusing, divergent code. Edits to the wrong copy do nothing.
- Fix: T8.

**M7. Type safety is switched off. Confirmed.**
- Evidence: `tsconfig.json` has `"strict": false`, `noUnusedLocals: false`. `card-record.ts` uses `Record<string, any>`. There is no lint script or ESLint config.
- Fix: T9. Do it incrementally, not as one change.

**M8. Test coverage gaps. Confirmed.**
- No component tests, no end-to-end tests, no router tests (`tests/navigation.test.ts` covers only `parseWorkspacePath`). Edge functions have no tests. The full migration chain is untested (see H3). Auth UI, forms and admin views are untested.
- Fix: T10.

**M9. Accessibility inconsistencies. Partly confirmed.**
- Evidence:
  - Modal components without `role="dialog"` or `aria-modal`: `CardDistributionModal.tsx`, `ExchangeDetailsModal.tsx`, `ShareQrModal.tsx`, `ShowcaseCard.tsx`, `EmployeeEditorModal.tsx`. A `useDialogFocus` hook exists and is used by 11 files; these modals do not appear to follow the same pattern.
  - 34 uses of `outline-none` or `outline: none` versus 13 `focus-visible` rules. Whether every one of the 34 has a replacement focus style was not checked.
  - Skip links exist only in `LegacyLanding` (dead code) and `AdminLayout`. Live marketing pages have none.
- Fix: T11.

**M10. Performance: large unoptimized images and a large entry chunk. Confirmed.**
- Evidence: `public/assets` is 14 MB of PNGs, the largest 2.6 MB each (for example `7d27e.png`). `public/marketing` is 8.9 MB. The entry chunk `index-*.js` is 463 kB (133 kB gzip). Fonts come from Google with a variable-weight request covering 100 to 1000.
- Fix: T12.

**M11. Account recovery depends entirely on a one-time code. Confirmed (design gap).**
- Evidence: there is no email-based reset. The recovery code is returned once at sign-up and replaced on each recovery. `src/components/auth/ResetPasswordPage.tsx` serves `/reset-password` and `/account/security`.
- Impact: a user who loses the code and their password cannot recover the account, and the server cannot help them.
- This is a product decision. It is listed so it is not mistaken for a bug. No fix is prescribed.

### Low

- **L1. Edge function CORS falls back to `*`.** `supabase/functions/_shared/http.ts:2` when `PUBLIC_SITE_URL` is unset. Requests use a header token rather than cookies, so impact is low. Fix: fail closed instead of wildcarding.
- **L2. Stripe webhook does not guard against out-of-order events.** An older `customer.subscription.updated` can overwrite a newer state. Fix: compare `event.created` against a stored timestamp.
- **L3. No password-attempt limit on `zuntra_delete_account`.** A stolen session token plus password guessing is unthrottled.
- **L4. Documentation sprawl.** 15 Markdown files at the repository root (handovers, plans, audits), some stale (`REPAIR_STATUS.md` refers to September state). Fix: move to `docs/` and mark which are historical.
- **L5. Destructive SQL scripts sit beside live migrations.** `supabase/master_complete_setup_with_seed.sql` and `supabase/wipe_clean_slate.sql` drop tables. `REPAIR_STATUS.md` warns against running them. Fix: move to `supabase/dev-only/` with a header comment.
- **L6. `20260926_full_setup_custom_auth.sql` itself opens with `DROP TABLE ... CASCADE`** on its core tables. It is the baseline that tests rely on. Running it on live data would destroy it.

---

## 4. Routing and navigation audit

**Confirmed working** (by reading `src/App.tsx` and `src/app/navigation.ts`):
- Public, auth and admin branches are separate. Unauthenticated `/admin` and `/app/*` show the login page. Authenticated `/login` and `/signup` redirect to `/admin`.
- Malformed percent-encoding returns a friendly error page instead of crashing.
- Workspace deep links are parsed, and invalid workspace tails resolve to `not-found`.
- Marketing aliases resolve (`/wallet`, `/business`, and others).

**Fixed earlier in this session** (see Section 11): trailing slashes returning 404, hash links forcing scroll to the top, and a 404 page with no title or `noindex`.

**Open issues**
1. Login redirect loses the destination. A signed-out visit to `/app/<id>/leads` shows the login page and returns correctly, but a visit that goes via `/login` always lands on `/admin` (`App.tsx` `onSuccess`). No `next` parameter exists. (Medium; T13)
2. `/design-studio` and `/studio` render `DesignStudio` with no auth check at the router. Whether the component enforces access itself was not checked. It is also listed in the sitemap.
3. `/recover-data` is reachable without sign-in and links to `/login`. Intended, but it sits outside the router's guard pattern.
4. Unknown URLs return HTTP 200 from the host, even though the app renders a 404 page (M5).
5. A route table does not exist. Routes are an `if` chain, so adding or auditing a route means reading the whole function. Optional improvement: a single route table that also generates the sitemap.
6. Browser Back/Forward use `popstate` and work for `pushState` navigation. Not tested in a browser.

---

## 5. Authentication, authorization, database, API, security

**Sound (confirmed by reading):**
- Every `zuntra_*` RPC that touches workspace data calls `zuntra_require_workspace(token, workspace_id, minimum_role)`, which resolves the user from the session and checks an active membership.
- Raw tables are deny-all for `anon` and `authenticated` in the 2026-10-26 migrations.
- Passwords are bcrypt (cost 12), capped at 72 bytes, 8 characters minimum. Login does a dummy hash for unknown emails (timing).
- Sessions are revoked on password change and recovery. Owner-only billing context. Deleting an account requires the password and no active subscription.
- Stripe webhook verifies a timestamped HMAC. Events are de-duplicated by `stripe_event_id`.
- No `innerHTML`, `dangerouslySetInnerHTML` or `eval` in `src`. `target="_blank"` links use `rel="noopener noreferrer"` where checked (IdentityCard, ExecutiveCard). Other templates were matched per line only.

**Problems:** H2, H3, H4, M1, M2, M3, M4, L1, L2, L3, L6. Also:
- The session token lives in `localStorage` for 30 days with no idle timeout or device list. A script injection (see H2) can read it. (Medium, risk; hardening in T6)
- `zuntra_session_user_id` hits `zuntra_user_sessions` on every call with no cleanup schedule visible. A `zuntra_cleanup_sessions` function exists; nothing scheduling it was found. (Risk)
- `zuntra_workspaces.zuntra_owner_id` is a second source of ownership beside `zuntra_workspace_members`. `zuntra_require_workspace` in `20261015` falls back to it. Two sources can disagree. (Risk)
- `zuntra_billing_events` is written after processing, so a crash between processing and insert re-processes the event. The upserts are idempotent, so this is acceptable.

---

## 6. UI/UX, responsive design, accessibility, SEO

- **Design consistency:** a design system exists (`src/design-system`, `src/components/ui`). Marketing pages use a mix of Tailwind classes and inline styles (`ContactPage.tsx` uses `style={{...}}` heavily). Treat as technical debt, not a defect.
- **Destructive actions:** `ConfirmDialog` (`src/components/common/ConfirmDialog.tsx`) is used in `AdminLayout` and two creation modals. Whether every delete in `EmployeesView`, `LeadsView`, `PeopleView`, `DepartmentsView` and `EventsView` uses it was **not verified**.
- **Forms:** `LoginPage` has labels. `autoComplete` attributes were not found by grep; verify they exist on email and password inputs. Field-level validation messages were not checked for the other forms.
- **Responsive:** not tested in a browser. A prior `UI_AUDIT_REPORT.md` exists in the repo and was not re-verified.
- **Accessibility:** M9.
- **SEO:** M5. `robots.txt` blocks `/admin` and `/app` but not `/login`, `/signup`, `/checkin`, `/studio`, `/reset-password`.
- **PWA:** `public/sw.js` correctly bypasses `/app`, `/admin`, `/account`. Its cache name is fixed (`zuntra-public-v1`), so shell updates rely on network-first navigation. Acceptable. A stale `/` can be served offline.

---

## 7. Functional workflows, error handling, performance, maintainability

- **Error handling:** RPC errors pass through `assertResult` (`src/lib/errors.ts`), which maps known codes to readable messages. Edge function errors were returned as a generic SDK message; that was fixed earlier in this session (Section 11). No React error boundary was found in `src/main.tsx` or `App.tsx`. (Medium, Improvement; T14)
- **Workflows that were exercised by tests (RPC level only):** register, login, lockout, workspace creation, card CRUD, contact exchange and pipeline, event registration and check-in, account deletion, billing summary.
- **Workflows not exercised at all:** every UI flow, Stripe checkout end to end, the edge functions, public card rendering for each template, the banner editor, the design studio.
- **Maintainability:** large files: `EmployeeEditorModal.tsx` (1,083 lines), `TopicPages.tsx` (1,040, dead), `AdminLayout.tsx` (840), `EmployeesView.tsx` (698). `src/lib/auth.tsx` is 36 lines of very long single-line functions, which is hard to review or diff. Treat as formatting debt.
- **Performance:** M10. Routes are lazy-loaded per page, which is good.

---

## 8. Missing features, incomplete implementations, edge cases

- Contact form does not send anything (H1).
- No transactional email: no verification, no password reset by email, no registration confirmation email for event attendees, no lead notification. Product decision (M11).
- No server-side validation of URLs, phone numbers, colors or image URLs stored in cards or workspaces (H2).
- No capacity limit on events, no per-card or per-workspace quota enforced in `zuntra_create_card` (not verified against `card_limit` in `zuntra_workspaces`; check before relying on plan limits).
- Plan entitlements: `zuntra_subscriptions` is maintained, but whether any RPC enforces plan limits (seat count, card count) was **not verified**.
- Event registration ticket codes are 8 hex characters (32 bits) and check-in also accepts an email as the ticket. Enumeration needs staff access, so impact is limited.
- No data export or retention policy for leads beyond a 30-day restore window (`zuntra_restore_lead`).
- Blog page: content source not verified (static?).

---

## 9. Prioritized remediation checklist

Ordered by dependency and risk. Do not skip ahead of a dependency.

1. **T3a. Inspect the live database** (read-only) to learn which session-token scheme and which functions are really deployed. Everything database-related depends on this. Needs owner authorization.
2. **T2.** Sanitize URLs on public cards (frontend only, low risk).
3. **T1.** Make the Contact form real (depends on a decision about where leads go).
4. **T4.** Harden the anonymous write RPCs and the public event payload (new migration, additive).
5. **T3b.** Rebuild a replayable migration chain (depends on step 1).
6. **T5.** Account enumeration and lockout hardening (new migration, depends on step 5 for baseline).
7. **T6.** Security headers, fonts, avatar privacy (config only).
8. **T7.** SEO fixes: soft 404, sitemap, per-page meta (depends on a decision about prerendering).
9. **T13, T14.** Login `next` redirect, error boundary.
10. **T8, T9, T11, T12.** Cleanup, strictness, accessibility, images.
11. **T10.** Tests, written alongside each task above, plus end-to-end tests last.

---

## 10. Instructions for Antigravity

Rules for every task: keep the existing framework and RPC architecture. No new runtime dependency unless stated. Do not apply SQL to any live database. New SQL goes in a new, additive file in `supabase/migrations/` with a later date. Run the verification block in Section 12 after each task. Report only what you ran.

### T1. Real contact form (fixes H1)
- Files: `src/pages/ContactPage.tsx`, new migration `supabase/migrations/<next-date>_contact_requests.sql` (use a date later than 20261028), `src/lib/store-core.ts`.
- Decision needed first: store submissions in a new deny-all table `zuntra_contact_requests` through an anonymous RPC `zuntra_submit_contact_request(name, email, company, subject, message)`, or forward by a Supabase edge function to an email provider. The first needs no new service and is the default.
- Expected behavior: the form validates name, email format and a message of at least 10 characters; disables the submit button while sending; shows "sent" only after the RPC succeeds; shows the server error and keeps the user's input on failure. The RPC trims input, enforces length caps (name 120, email 254, company 120, message 4000), rejects bad email, and limits one source to a small number of requests per hour (see T4 for the limiter).
- Acceptance: a row exists after a successful submit; a failed RPC shows an error and keeps the form values; the submit button cannot double-fire.
- Verify: a PGlite test for the RPC (valid, invalid email, over-length, rate limited), and a manual submit once the migration is applied.

### T2. Sanitize card URLs (fixes H2)
- Files: `ExecutiveCard.tsx:123,151`, `CreatorCard.tsx:132`, `IdentityCard.tsx:63` (trace where `c.href` is built), `src/utils/vcard.ts:60`, `src/utils/presentation.ts`.
- Expected behavior: every user-supplied URL rendered as `href` passes through `safeWebUrl()` and is omitted when empty. `mailto:`, `tel:` and `https://wa.me/` links must be built from validated parts, not raw strings. In `vcard.ts`, drop the `|| employee.linkedin_url` fallback.
- Defense in depth (optional, additive): also validate in the card-save path (`employeeToRecord` in `src/lib/card-record.ts`).
- Acceptance: with `calendar_url`, `linkedin_url` and a creator project URL set to `javascript:alert(1)`, no `href` containing `javascript:` appears in the DOM for any template.
- Verify: add a unit test in `tests/presentation.test.ts` covering `safeWebUrl` with `javascript:`, `JaVaScRiPt:`, `data:`, whitespace-prefixed and scheme-less inputs; render each template server-side or with the existing test setup if one is available, otherwise state that rendering was not tested.

### T3. Replayable migration chain (fixes H3)
- Step a (needs authorization): compare the live schema to the repository. Record which of `zuntra_session_user_id` variants is deployed and whether `zuntra_user_sessions.token` holds SHA-256 hashes or raw tokens. Both are 64 hex characters, so test it: sign in with a throwaway account, then check whether the stored value equals `encode(digest(<your token>,'sha256'),'hex')`.
- Step b: produce one authoritative baseline plus ordered additive migrations. Choose the hashed-token scheme (`20260926_full_setup_custom_auth.sql`) as the target. If live stores plaintext tokens, write a migration that hashes existing tokens in place or invalidates all sessions. State which in the migration header.
- Step c: mark `20260926_top_secure_custom_auth.sql`, `20261015_live_db_security_and_schema_sync.sql`, `20260928_custom_auth_ownership.sql` and `supabase/repairs/*` as superseded or fold their still-needed parts into the new chain. Do not delete them until the owner agrees.
- Acceptance: an empty Postgres can be brought to the current schema by running only the migrations folder in filename order with no error; every existing test still passes when built from that chain.
- Verify: add `tests/migration-chain.test.ts` that runs the whole folder in order on PGlite.

### T4. Harden anonymous write RPCs (fixes H4, M2)
- Files: new migration, plus callers in `src/lib/store-core.ts` if signatures change (keep signatures backward compatible).
- Expected behavior:
  - `zuntra_exchange_contact`: require a name (1 to 120 chars) and a valid email (254 max), cap phone, company and note lengths, ignore exact duplicates for the same card and email within 24 hours, and reject when a source sends more than a fixed number per hour. A source key can be derived from `request.headers` via `current_setting('request.headers', true)::json->>'x-forwarded-for'`; confirm this is available on the target Supabase tier and degrade to a per-card limit if not.
  - `zuntra_log_card_event`: allow only the event types the app emits (list them from `CardEventType` in `src/types/index.ts`), cap `event_metadata` at 2 kB (`pg_column_size`), and limit rate per card.
  - `zuntra_register_event`: cap field lengths, restrict `ticket_type` to a known set, enforce an optional capacity, and make the duplicate response generic so it does not confirm that an email is registered.
  - `zuntra_public_event`: return an explicit column list (id, slug, title, description, venue, start_at, end_at, cover_url) instead of `to_jsonb(e)`.
- Acceptance: each rejection path raises a clear message; a normal submission still works; the public event payload contains no `org_id` or `meta`.
- Verify: PGlite tests for every path above.

### T5. Auth hardening (fixes M1)
- Expected behavior: login, register and recover return the same message shape for unknown and known accounts where feasible. Lockout stays, but also apply a short delay or a per-source throttle so one attacker cannot lock many accounts cheaply. Add an attempt counter to `zuntra_recover_account`.
- Acceptance: the response for "account not found" and "wrong recovery code" is identical; five wrong passwords still lock the account; existing tests (`custom-auth-repair`, `fresh-custom-auth`) pass.

### T6. Headers, fonts, avatar privacy (fixes M4)
- Files: `vercel.json`, `index.html`, `src/lib/auth.tsx:28`.
- Expected behavior: `vercel.json` adds a `headers` block with `Content-Security-Policy` (allow `self`, the Supabase project origin, and fonts if kept external), `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Frame-Options: DENY` (or `frame-ancestors` in CSP), and `Permissions-Policy`. Add long-cache headers for `/assets/*`. Self-host the two fonts and remove the Google Fonts links, or add `font-display: swap` and keep them external. Replace the dicebear URL with an in-app initials avatar (no network request).
- Acceptance: the site loads without CSP violations in the browser console on `/`, `/pricing`, a public card, and the admin; no request to `api.dicebear.com` is made at sign-up.
- Verify: browser check (not possible to run by tests alone). State clearly if you could not run it.

### T7. SEO (fixes M5)
- Files: `vercel.json`, `public/sitemap.xml`, `public/robots.txt`, `index.html`, `src/utils/seo.ts`.
- Expected behavior: generate the sitemap from the route list and include every indexable marketing route once (canonical URLs only, no aliases, no `/login`, `/signup`, `/design-studio`). Add Open Graph and canonical defaults to `index.html`. Make `updatePageSEO` also set `robots` (reset to `index, follow`) and `og:image`. Disallow `/login`, `/signup`, `/checkin/`, `/studio`, `/design-studio`, `/reset-password`, `/account/` in `robots.txt`. Fix the domain inconsistency (decide `zuntra.cards` or `zuntra.com`). Decision for the owner: prerender the marketing pages at build time (the real fix for crawlers and link previews) or accept client-side rendering.
- Acceptance: every sitemap URL renders its own title and canonical; alias URLs canonicalize to the primary URL.

### T8. Remove dead code (fixes M6)
- Delete only after confirming zero importers again: `src/components/marketing/LegacyLanding.tsx`, `TopicPages.tsx`, `src/components/marketing/pages/`, `scripts/replace-*`, and the `gsap` dependency. Check `MarketingHeroVisual`, `TopicProductVisual` and `InteractiveCardShowcase` still have live importers before touching them (they do today).
- Acceptance: build and tests pass; bundle contents for live routes unchanged.

### T9. Gradual strictness (fixes M7)
- Enable `"strict": true` in a branch, count errors, and fix by directory, starting with `src/lib` and `src/utils`. Add an ESLint config and a `lint` script. Do not land a single change that touches hundreds of files.
- Acceptance: `tsc` passes with `strict: true`, or the remaining errors are documented per file.

### T10. Tests (fixes M8)
- Add a router test (trailing slash, hash links, 404, malformed encoding) by extracting the path logic from `App.tsx` into `src/app/navigation.ts`. Add edge-function tests by moving pure logic (`verifyStripeSignature`, period-end selection) into testable modules. Add a Playwright smoke suite for: every marketing route loads, 404 page, login, sign-up, create card, public card view, contact form, sign-out. Add the migration-chain test from T3.
- Acceptance: `npm test` includes the new tests and passes; the Playwright suite has its own script.

### T11. Accessibility (fixes M9)
- Give every modal `role="dialog"`, `aria-modal="true"`, a labelled title and the existing `useDialogFocus` behavior (focus trap, Escape to close, focus return). Audit all 34 `outline-none` uses and add a visible `focus-visible` style wherever none exists. Add a skip link to the live marketing layout. Add `autoComplete` to login, sign-up and recovery inputs.
- Acceptance: tabbing through each modal never leaves it; a visible focus ring appears on every interactive element; an automated axe run on `/`, `/pricing`, `/login`, a public card and the admin home reports no serious or critical violations.

### T12. Performance (fixes M10)
- Convert large PNGs in `public/assets` and `public/marketing` to WebP or AVIF with sensible dimensions (the repository already has `sharp`). Add `width`/`height` and `loading="lazy"` to below-the-fold images. Check why the entry chunk is 463 kB and split heavy libraries that are not needed on first paint.
- Acceptance: no image over 300 kB on the home page; entry chunk smaller than today; no layout shift introduced.

### T13. Login redirect
- Files: `src/App.tsx`, `src/components/auth/LoginPage.tsx`. When showing login because of a protected path, keep the original path; after success, navigate to it. Accept only same-origin paths starting with a single `/`, never `//` and never a scheme.
- Acceptance: signed out, open `/app/<id>/contacts`, sign in, and land on that same URL; a crafted `?next=https://evil.example` is ignored.

### T14. Error boundary
- Add a top-level React error boundary in `src/main.tsx` that shows a recoverable error page and logs nothing sensitive. Acceptance: throwing in a child shows the fallback instead of a blank page.

---

## 11. Environment, deployment, and migration risks

**Changes already present in the working tree from earlier in this session (uncommitted):**
- `src/App.tsx`: trailing-slash normalization, hash-link scrolling, `NotFound` component with title and `noindex`. The router body was rebuilt after a scripted edit removed it; it typechecks, but diff it against the pre-session version.
- `src/lib/errors.ts`, `src/lib/store-core.ts`: `assertFunctionResult` surfaces edge function error messages.
- `supabase/functions/_shared/stripe.ts`: multiple `v1` signatures accepted.
- `supabase/functions/stripe-webhook/index.ts`: period end falls back to the subscription item.
- `supabase/functions/create-checkout-session/index.ts`: 409 if a live subscription already exists.
- `supabase/migrations/20261028_lead_assignment_guard.sql` (new, **not applied**) and a matching test in `tests/contact-pipeline.test.ts`.
- `ANTIGRAVITY_AUDIT_HANDOVER.md` (new).

**Deployment actions required before these take effect (all need owner authorization):**
- Apply `20261028_lead_assignment_guard.sql`. It replaces `zuntra_update_lead`; grants are re-stated and unchanged. Low risk, but apply after T3a so the function body matches live.
- Deploy the three edge functions.
- Set secrets, none of which should use the `VITE_` prefix: `PUBLIC_SITE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `STRIPE_PRICE_PRO_MONTHLY`, `STRIPE_PRICE_PRO_ANNUAL`, `STRIPE_PRICE_TEAM_MONTHLY`, `STRIPE_PRICE_TEAM_ANNUAL`. Client variables: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, optional `VITE_PUBLIC_SITE_URL`.
- Register the Stripe webhook endpoint for `checkout.session.completed`, `customer.subscription.updated`, `customer.subscription.deleted` and `invoice.payment_failed`.

**Migration risks**
- Hashing existing session tokens (T3) invalidates every signed-in user if done wrongly. Take a backup, and prefer invalidating all sessions deliberately over a partial in-place conversion.
- `20260926_full_setup_custom_auth.sql`, `master_complete_setup_with_seed.sql` and `wipe_clean_slate.sql` contain `DROP TABLE`. Never run them against live data.
- New rate-limit state (T4) needs a table or a cleanup job, or it grows without bound.
- Changing the public event payload (T4) can break the public event page if it reads removed fields. Check `src/components/events/PublicEventRegistration.tsx` and `RemoteEventPages.tsx` first.
- The sitemap and robots changes (T7) are safe to roll back. A change of canonical domain is not, once indexed.

---

## 12. Tests actually executed, and what remains unverified

**Executed in this audit (final state of the working tree):**

| Check | Result |
|---|---|
| `npx tsc --noEmit -p .` | Passed, no errors |
| `npm test` (52 tests, PGlite) | 52 passed, 0 failed |
| `npm run build` | Passed earlier in this session, after the last source change. Not re-run during the report, to avoid rewriting `dist/` |
| `npm audit --omit=dev` | 0 vulnerabilities |
| Migration replay: `20260926_full_setup_custom_auth.sql` then `20261015_live_db_security_and_schema_sync.sql` on in-memory Postgres | `20261015` failed: `cannot change return type of existing function` |
| Static scans (grep): secrets, `innerHTML`/`eval`, `target="_blank"`, dead-code importers, dependency usage, ARIA and focus styles | Done; results cited above |

The replay script lived in the scratchpad directory, outside the project.

**Not verified, and why:**
- Anything requiring a browser: routing behavior including Back/Forward, hash scrolling, the 404 title, responsive layouts, focus order, contrast, CSP effects, Lighthouse scores.
- Whether React 19 blocks `javascript:` hrefs (H2 exploitability).
- The live Supabase schema, data and advisor findings (no access).
- Stripe end to end, and the edge functions at runtime (Deno, not available to the test suite).
- Whether all destructive admin actions use `ConfirmDialog`.
- Plan-limit enforcement in the RPCs.
- The `DesignStudio` access rules, the blog content source, and the target of the BookDemo CTA.
- Every older migration for RLS and ownership checks beyond the functions read here.
