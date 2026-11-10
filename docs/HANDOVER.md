# HeyHeyy: handover for the next assistant

# ASSIGNMENT FOR CHATGPT: COMPLETE (2026-11-04). See docs/SIGNATURES_HANDOVER.md and docs/signatures.md. Do not redo it.

Reviewed by Claude: tsc, 182 tests and the build pass; only signature files were changed. Still open: apply migration 20261111 and confirm the real-client tests listed in docs/SIGNATURES_HANDOVER.md. The brief below is kept for reference.

**Task: make email signatures production quality.** You own this area end to end. Another assistant (Claude) is working at the same time on virtual backgrounds, scenes, the uncommitted-file cleanup and CI, so **stay inside the files listed below**.

## Files you may change
`src/utils/signature.ts`, `src/components/admin/creation/SignatureBannerEditorModal.tsx`, `src/components/admin/creation/signature-studio.css`, new files under `src/components/signature/` and `src/utils/signature-*.ts`, new tests `tests/signature*.test.ts`, one new migration `supabase/migrations/20261111_signatures.sql`, store methods in `src/lib/store-core.ts` (add only, do not edit existing ones), and `docs/signatures.md`.
**Do not touch:** card templates and their CSS, `banner.ts`, `BannerEditorModal.tsx`, `src/index.css`, billing, webhooks, events, claim code.

## What to build (in this order)
1. **Save signatures on the server.** Today settings live in `localStorage` per card (`heyheyy.signature.<cardId>`), so they vanish with the browser. Add table `zuntra_signatures` (one row per card: `card_id`, `org_id`, `settings JSONB`, `updated_at`), RLS on with no direct access, and RPCs `zuntra_get_signature(p_token, p_card_id)` and `zuntra_save_signature(p_token, p_card_id, p_settings)`. Any member can read; a member can save for cards in their workspace. Validate the settings JSON (size under 8 KB, known keys only, colours as hex, URLs https only). Keep localStorage as an offline fallback and migrate it on first load. Follow the existing RPC style (`zuntra_require_workspace`, `SECURITY DEFINER`, `SET search_path = public, extensions`, REVOKE from PUBLIC, GRANT to anon/authenticated).
2. **Size and quality warnings** in the editor: total HTML over 100 KB, logo wider than 600 px, missing alt text, non-https images, no contact method, text below 11 px. Show them as a short checklist with a fix hint each.
3. **Install guides**: Gmail, Outlook (new and classic), Apple Mail. Exact steps, a working copy button (rich HTML copy plus plain-text fallback), and a note about each client's known quirks (Outlook strips some CSS, Gmail clips long messages, dark-mode inversion).
4. **Client test-render panel**: a static preview approximating Gmail, Outlook and dark mode, built by applying known client restrictions to the generated HTML (strip unsupported CSS, force dark inversion, narrow width). Label it clearly as an approximation.
5. **Team signature template** (admin only): one set of layout and brand choices that applies to every card in the workspace, each person's name, title and contact filled in automatically. Add RPCs `zuntra_get_team_signature` and `zuntra_save_team_signature` (admin to save, any member to read). A card's own settings override the team template only where the admin allows it.
6. **Campaign banner under the signature**: optional image, link and start/end dates; outside the dates it is omitted from the generated HTML. No click tracking in this pass.

## Rules
- Generated HTML must stay table-based with inline styles and PNG icons from `/email-icons`. Escape every user value. Only `https://` links and images. Tests must assert escaping.
- Add real-schema PGlite tests for the migration (copy the setup from `tests/card-claims.test.ts`): permissions, validation limits, outsider denied, team template admin-only.
- Do not change how existing signatures look unless a warning requires it. Existing saved settings must keep working.
- Keep the migration idempotent, and **also append it to `supabase/manual-apply/5-campaigns-webhooks.sql`** (the owner applies SQL by pasting it).
- Before each commit run `npx tsc --noEmit`, `npm test`, `npx vite build`. All must pass. Commit only your own files, one logical commit per numbered item, with clear messages.

## Done when
- [ ] Signature settings survive clearing the browser (verified by a test and a note on how you checked it).
- [ ] The warning checklist and the three install guides are in the editor.
- [ ] The test-render panel exists and is labelled as an approximation.
- [ ] Team template and campaign banner work, with tests.
- [ ] `docs/signatures.md` explains the model and the owner's steps (apply the migration).
- [ ] tsc, tests and build are green.

## Report back
End with: what you built, what you verified and how, what you could not verify (for example anything that needs the live database or a real mail client), and the exact steps the owner must do.

---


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
3. ~~**Email signatures:** per-client test-render panel (Gmail, Outlook, Apple Mail, dark mode), install guides, save signatures server-side, team signatures, campaign banner under the signature, size/logo warnings.~~ (done)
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
