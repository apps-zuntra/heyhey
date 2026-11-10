# Historical repair notes — see CODEX_HANDOVER.md September 28 addendum

The app was subsequently changed to custom token RPC authentication. The Supabase Auth migration and recovery notes below are historical, not instructions to apply that migration to the current live database. Live project access was retried on September 28 and remains denied.

# Database repair — work in progress

## User request
Fix data disappearing across devices, public slugs reporting card not found, and related application defects. Preserve the Miro design and subsequent card/studio work. User requested this handoff file if credits run low.

## Confirmed causes
- `src/lib/store.ts` was entirely localStorage-backed. Cloud Supabase was not used for business records.
- Auth queried a public `user_accounts` table, verified hashes in the browser, and invented local sessions rather than using Supabase Auth.
- Errors from database writes were ignored; cloud writes could fail while the UI reported success.
- Workspace was always the hardcoded `org-default`; branding was saved twice and workspace creation did nothing.
- Password reset accepted an email and new password without verified email ownership.
- Registration/check-in returned success before persistence; public routes loaded attendee lists before authentication.
- Analytics ignored date/card filters and mutated a shared accumulator.
- Card settings showed “saved” without persistence. Billing changed a mutable in-memory plan without payment.

## External blocker
Configured project is `qjqfbwddbienjalumseq`. Supabase connector lists only `twkvlqzlwjcbvtjkquwh` and `wdylqgzrfajmfybymcle`. `get_project` for the configured project returns permission denied. Do NOT point this app at either unrelated project. User was asked asynchronously to connect the owning account and identify the device/browser retaining data and deployed site URL. No response yet.

## Preservation rules
Never run `supabase/schema.sql`, `clean_fresh_reset.sql`, or `master_complete_setup_with_seed.sql` against live data: they DROP tables. No live DB mutations or data deletion have been performed. Local legacy records remain intact. Do not clear browser data. No passwords or sessions belong in backups.

## Implementation in progress
- Replaced auth with Supabase Auth (sign-in, signup, session lifecycle, email recovery).
- Added `store-core.ts` injectable cloud store, error propagation, owner-scoped queries, public RPC access, confirmed check-in and registration, correct analytics.
- New additive `supabase/migrations/20260924132245_cloud_persistence_and_access.sql` creates isolated `zuntra_*` tables because historical schemas have incompatible UUID/TEXT IDs. Private implementations + explicit public RPC wrappers; RLS/grants; legacy endpoint lockdown without table/data deletion; atomic idempotent recovery import.
- Added browser recovery backup/import UI and recovery route, verified-password reset page, remote event route loaders.
- Added pinned development test dependencies: PGlite 0.5.8 and tsx 4.23.15.

## Completed locally (2026-09-26)
- Admin workspace selection, creation, recovery panel and visible network errors are integrated.
- Public-card lookup distinguishes network failures from missing cards; policy persistence is integrated.
- Actual public cards and editor previews now use `IdentityCard`, with distinct business, editorial, cover, event, showcase and creator presentations. Existing content is retained; existing template IDs continue to work.
- Correct save/exchange labels; readable channels; theme colors; public event QR explicitly distinguished from admission credentials.
- Signature studio has three functional export layouts, escaped user content, privacy-aware contacts, accurate clipboard errors and downloadable HTML. Per-card signature action now opens this same studio.
- Banner studio uses one SVG renderer for preview and PNG export, including real QR data, size presets and optional elements. Exported image has no resolution badge or placeholder QR.
- Admission pass download now creates a real offline HTML pass; removed fake Wallet success button. No native Wallet integration is implemented.
- Event editor render-reset bug fixed; editor previews no longer invent contact data. Creator/showcase edits retain their type via the appropriate editor. Modal keyboard focus and Escape handling added to studios.
- `/design-studio` offers the actual reusable components/editors with explicitly temporary fictional sample data. It does not publish or persist samples. Homepage's four broken fixed sample slugs now link there.
- Build passes. `npm test`: 13 passing tests, including 9 embedded PostgreSQL migration/access/recovery tests and 4 presentation/export tests. Large JS bundle warning remains.
- Browser checks: card rendering, event selection, three signature layouts (switch verified), banner PNG export action, and mobile event editing/save using temporary sample data. At a 390px viewport, document content did not overflow horizontally. Actual downloaded PNG bytes and real Gmail/Outlook rendering have not been independently inspected.

## Still required before claiming production completion
1. Obtain access to configured Supabase project `qjqfbwddbienjalumseq`; inspect live schema/counts/advisors, review legacy account/data migration, then apply the additive migration with coordinated frontend deployment. Migration has NOT been applied.
2. Verify independent-device cloud save/read/public slug against that actual project. Embedded PostgreSQL tests do not establish live Supabase availability.
3. Recover local records from the browser that still contains them using the backup-first recovery flow. No live data was imported/deleted during this work.
4. Configure `VITE_PUBLIC_SITE_URL` to the public deployed origin so signatures, QR codes, and vCards do not use localhost. Central helper is used by the new card/share/export surfaces; older standalone distribution/template code may still use window.location.origin.
5. Broader product gaps remain: billing integrations, native Wallet passes, third-party CRM sync, actual NFC provisioning, multi-member collaboration, and production reliability/SLA validation. Do not claim unverified feature parity. Existing marketing claims need a separate full factual review.
6. Additional follow-ups: migrate legacy company branding safely (current recovery focuses on arrays), test analytics edge cases and all template combinations, validate exports in real email clients, and test real physical-device QR scanning. Design/export preferences are currently session-only; saved card/workspace content uses the cloud store.

## Tools / docs checked
Read Supabase and Supabase Postgres skills. Official Supabase docs confirm Auth recovery flows and explicit grants required for new Data API tables (2026 change). Supabase CLI used to generate migration filename, not to apply it. No subagents authorized or used.

## Template expansion (2026-09-27)
- Added Portrait, Linen, Folio, Signal, Botanical and Compact layouts to the shared card renderer, template gallery, business-card editor and sample studio. The gallery now contains 15 templates; existing template IDs remain supported.
- Layouts vary portrait placement, typography, cover shape, contact rows and action styling. They retain existing contact/privacy behavior and theme support.
- Fixed sample-studio save to retain the selected template. Switching between mobile Edit and Preview resets panel scroll to the top across all five asset editors.
- Validation: production build passes; 15 tests pass; all six new layouts checked at 390px viewport with no card overflow. Linen selection, preview, and sample save verified in the browser. Live cloud save remains subject to the Supabase blocker above.
- Earlier UI audit fixes include sidebar contrast, responsive layout, consistent mobile editor panels, accessible controls and working self-contained widget exports. The development-only `/__ui-audit` uses fictional fixtures. A complete authenticated, live-data audit of every page is not yet verified.
