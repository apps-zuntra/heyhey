# HeyHeyy: handover for the next assistant

You are continuing work on **HeyHeyy** (formerly "Zuntra"): digital business cards, a team admin, lead capture and event tools, positioned against **Blinq**. The owner wants it production-ready. Read this whole file first, then `docs/campaigns.md`, `docs/webhooks.md`, `docs/card-claims.md`.

## Scope for now (owner's instruction)
**Do:** digital cards, email signatures, virtual backgrounds, background scenes, UI polish, tests, CI, accessibility, performance, refactoring.
**Leave out** (need approvals the owner does not have yet): integrations, payments/Stripe live keys, native CRM (HubSpot), SSO / SAML / SCIM. Do not start these.

## Card templates are approved: do not redesign them
The owner is happy with the current card templates (`src/components/card/templates`, their CSS, `src/utils/card-templates.ts`, the accent system). **No major changes.** Do not change their layout, spacing, typography or look. Allowed: bug fixes, accessibility fixes that do not change the look, and anything the owner asks for by name. Work that touches cards must happen around the templates (editor tools, health checks, image handling, new optional blocks that default to off), never by restyling them.

## Stack and commands
- Vite 8, React 19, TypeScript, Tailwind v4, a small custom pathname router (`src/app/navigation.ts`, `src/App.tsx`). No Redux.
- Backend: **Supabase**, used only through `zuntra_*` RPC functions with a **raw session token** (custom auth, not Supabase Auth). Edge functions in `supabase/functions` (Deno).
- Commands: `npm run dev` (use `npx vite --port 5181 --force`), `npx tsc --noEmit`, `npm test` (node:test + tsx, **165 passing**), `npx vite build`.
- The repo is on an external drive (`/Volumes/Zuntra SSD /...`, note the trailing space in the volume name). Vite there can serve stale files: restart with `--force` if behaviour looks wrong.
- macOS: `sed -i ''` needs the empty string.

## How the backend works (important)
- Every table has RLS on and no direct access. The client calls RPCs such as `zuntra_list_leads(p_token, p_org_id)`. Authorisation inside RPCs uses `zuntra_require_workspace(token, org_id, 'member'|'admin')`.
- Store layer: `src/lib/store-core.ts` (factory `createDataStore`), exported as `dataStore` from `src/lib/store.ts`. `getToken()` reads `localStorage['zuntra_secure_session']`.
- Card extras are JSON in `zuntra_cards.meta`. Mapping between rows and the `Employee` type is in `src/lib/card-record.ts`.
- **Tests run the real migration chain on PGlite** (in-process Postgres). Copy the setup block from `tests/card-claims.test.ts` or `tests/campaigns.test.ts` for any new migration. PGlite shims `extensions.digest` with md5, so hash comparisons must be computed inside the database in tests.
- A function that `RAISE EXCEPTION`s rolls back its own updates. If a counter must persist (for example wrong code attempts), return a JSON result instead of raising.
- Secrets (raw claim tokens, one-time codes) are minted only by service-role edge functions and revoked from `anon`/`authenticated`.

## What has been built (all committed, last commit `57f8e04`)
- **Cards:** templates in `src/components/card/templates`, accent colour system (`src/utils/accent.ts`, `docs/accent-colours.md`), pull-down QR, Wallet pass code, editors in `src/components/admin/creation`.
- **Email signatures:** `src/utils/signature.ts`, `SignatureBannerEditorModal.tsx`. Table HTML, PNG icons from `/email-icons`, Minimal and Portrait layouts, settings saved **per card in localStorage only**.
- **Virtual backgrounds / banners:** `src/utils/banner.ts`, `BannerEditorModal.tsx` (heading, lines, QR, size, side, logo, photo upload, scrim on photos).
- **Lead capture:** campaigns, custom forms (max 3 fields), hidden fields, offline queue (`src/utils/lead-queue.ts`), insights, CRM-format CSV/vCard exports, onboarding checklist on Home.
- **Webhooks:** durable queue, signed requests, retries, Integrations screen (`webhook-dispatch` function).
- **Events:** create events, public registration, attendee CSV import, attendee cards created from the guest list, badges with one QR (the attendee's card URL), camera QR scanner for door check-in (BarcodeDetector with jsQR fallback), attendance summary.
- **Safe card claiming:** emailed private link, 6-digit code, same-email account, card moves to the attendee's workspace (`card-claim` function, `src/components/claim/ClaimPage.tsx`, `supabase/migrations/20261110_card_claims.sql`).
- **Billing:** 14-day no-card trial in `create-checkout-session` (untested against Stripe).

## State of the environment (confirm with the owner)
- Migrations `20261105` and `20261106` were applied and verified. **`20261107`-`20261110` may not be applied yet.** They are the last four parts of `supabase/manual-apply/5-campaigns-webhooks.sql`.
- Edge functions `webhook-dispatch`, `create-checkout-session`, `card-claim` are **not confirmed deployed**. The webhook cron job (pg_cron + pg_net, every minute) was created.
- No email provider is set up. `card-claim` is written for Resend and needs `RESEND_API_KEY`, `MAIL_FROM`, `PUBLIC_SITE_URL`.
- **38 files are uncommitted** in the working tree: card templates, accent work, `docs/accent-colours.md`, `CoverStoryCard.tsx`, `BusinessCardEditorModal.tsx` (an editor-crash fix), `src/index.css` and more. They belong to earlier card work, not to the claim feature. These include the approved template work: commit it as it is, without editing the designs. Make sure `tsc`, tests and build pass, then commit in logical groups. Never `git add -A` blindly and never discard them.

## Known pitfalls
- `src/index.css` once had a global rule that hid any bare `#root > main.min-h-screen...` (meant for a loading screen). It now targets `main.route-loading` only. Avoid broad selectors.
- Hooks must be called before any early `return null` (an event modal had this risk).
- Escape all user text in generated HTML (signatures, badges, emails). Tests assert this; keep them passing.
- Only accept `data:image/(png|jpe?g|webp);base64` for embedded images in generated banners and badges.
- Browser checks so far were done with Playwright against **mocked** Supabase calls (`page.route`), using the dev fixtures page `/__ui-audit?page=...` (`src/dev/UiAudit.tsx`). There are no repo-level end-to-end tests yet.
- There is no CI, no ESLint, no error monitoring.

## Suggested next work (in order)
1. Commit the uncommitted files safely (see above).
2. Add CI (typecheck, tests, build), ESLint with React hooks rules, and a Playwright suite for sign-up, claim, lead capture and check-in.
3. **Email signatures:** per-client test-render panel (Gmail, Outlook, Apple Mail, dark mode), install guides, save signatures server-side, team signatures, campaign banner under the signature, size/logo warnings.
4. **Virtual backgrounds / scenes:** scene library (gradients and patterns made in code), brand-aware scenes, safe-area guides for Zoom/Meet/Teams, per-platform export sizes, shared workspace library.
5. **Digital cards (templates untouched):** card health score, better image handling (crop, compression), optional extra blocks that default to off (video, FAQ, testimonials, map, hours), version history, duplicate card, multi-language. None of these may alter how existing cards look.
6. Accessibility pass, phone-first review of admin screens, empty/loading/error states, consistent components.
7. Performance: main bundle is about 475 kB, admin chunk about 263 kB. Reduce what public card pages load.

## Working rules the owner expects
- Be honest about what was and was not verified. Say when something was not run against the real database.
- Write tests for new behaviour (real-schema PGlite tests for database work).
- Commit only your own files, with clear messages. Keep new migrations idempotent (`IF NOT EXISTS`, `CREATE OR REPLACE`) and add them to `supabase/manual-apply/5-campaigns-webhooks.sql` as well, because the owner applies SQL by pasting it into the Supabase SQL Editor.
- Never put secrets, tokens or the owner's `.env` in code, logs or chat.
- Keep user-facing writing plain and short.
