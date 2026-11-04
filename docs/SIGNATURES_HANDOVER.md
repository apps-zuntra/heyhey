# Email signatures: handover for Claude

Date: 2026-11-04

## Status

The production-quality email-signature assignment in `docs/HANDOVER.md` is complete. The work was split into six logical commits and only signature-related files were staged for those commits.

| Commit | Work completed |
| --- | --- |
| `657453b` | Persist per-card signature settings on the server |
| `135255a` | Add export-quality preflight checks |
| `502539c` | Add email-client installation guides and rich copying |
| `c13c5d9` | Add deterministic client-render approximations |
| `dc0c66a` | Add governed workspace team templates |
| `7992601` | Add scheduled campaign image banners |

## What was built

### 1. Server persistence

- Added `zuntra_signatures`, with one settings row per card.
- Added token-authorized `zuntra_get_signature` and `zuntra_save_signature` RPCs.
- Any workspace member can read or save settings for cards in that workspace; outsiders are denied.
- The table has RLS enabled and no direct `PUBLIC`, `anon`, or `authenticated` table access.
- The RPCs follow the project's custom-token pattern: `SECURITY DEFINER`, fixed `search_path`, explicit revokes, and explicit browser-role grants.
- Settings are limited to fewer than 8 KB and validated for known keys, option values, field shapes, six-digit hex colours, HTTPS URLs, and campaign dates.
- Existing `heyheyy.signature.<cardId>` localStorage designs migrate to the server when the server has no saved row.
- localStorage remains a last-known-good offline fallback.

### 2. Export-quality checks

The Settings screen now reports these checks with a short fix hint:

- generated HTML over 100 KB;
- logo wider than 600 px;
- missing meaningful image alt text;
- non-HTTPS images;
- no enabled contact method;
- text smaller than 11 px.

Exported links and images are restricted to HTTPS. Local HTTP assets are allowed only inside the development preview.

### 3. Installation guides

The editor contains separate guides for:

- Gmail;
- new Outlook;
- classic Outlook for Windows;
- Apple Mail for Mac.

Each guide includes the current menu path, a client-specific warning, a link to the vendor's documentation, and its own copy action. Copying writes both `text/html` and `text/plain` when the Clipboard API supports it, with a rendered-selection fallback for older browsers.

Official references:

- [Gmail signature help](https://support.google.com/mail/answer/8395)
- [Outlook signature help](https://support.microsoft.com/en-gb/outlook/mail/how-to-add-and-change-an-email-signature-in-outlook)
- [Apple Mail signature settings](https://support.apple.com/guide/mail/change-signatures-settings-cpmlprefsig/mac)

### 4. Client test renders

The preview offers Live, Gmail, Outlook, and Dark mode views. The non-live views deterministically remove or transform CSS that the relevant clients commonly ignore, and Gmail/dark previews use a narrower viewport. The interface explicitly labels these views as approximations rather than real-client screenshots.

### 5. Workspace team templates

- Added `zuntra_team_signatures`, one template per workspace.
- Added `zuntra_get_team_signature` for members and `zuntra_save_team_signature` for owners/admins.
- Owners and admins can control the shared layout, font, size, brand colour, contact fields, button copy, and campaign choices.
- They can independently allow personal overrides for layout, brand, fields, button, and campaign groups.
- Locked personal values are preserved rather than deleted, so they return if the group is unlocked or the team template is disabled.
- Each rendered signature still uses the selected cardholder's own name, title, company, portrait, and contact information.

### 6. Campaign image banner

- Added an optional HTTPS campaign image beneath the signature.
- Added meaningful alt text, an optional HTTPS destination, and optional inclusive start/end dates.
- Open start or end dates create a one-sided window.
- Outside the active window, the campaign row is omitted from generated HTML.
- No click tracking was added.

Important static-HTML limitation: campaign dates are evaluated when the signature HTML is generated or copied. Once pasted into a mail client, the signature does not automatically change at a date boundary; it must be copied again.

## Main files

- `src/utils/signature.ts`
- `src/utils/signature-settings.ts`
- `src/utils/signature-quality.ts`
- `src/utils/signature-client-preview.ts`
- `src/components/admin/creation/SignatureBannerEditorModal.tsx`
- `src/components/admin/creation/signature-studio.css`
- `src/components/signature/SignatureInstallGuides.tsx`
- `src/components/signature/ClientTestRenderPanel.tsx`
- `src/lib/store-core.ts` — additive signature methods only
- `supabase/migrations/20261111_signatures.sql`
- `supabase/manual-apply/5-campaigns-webhooks.sql`
- `docs/signatures.md`
- `tests/signature*.test.ts`

## Verification completed

- `npx tsc --noEmit` passed.
- `npm test` passed: 182 tests, 0 failures.
- `npx vite build` passed.
- Real-schema PGlite coverage verifies persistence without browser storage, validation limits, direct-access restrictions, RPC grants, outsider denial, admin-only team writes, member reads, and migration idempotency.
- Renderer tests verify escaping of user-controlled values, HTTPS enforcement, campaign boundary dates, and complete campaign-row omission outside the window.
- A browser check on `/__ui-audit?page=assets` verified that the campaign controls expand correctly, date inputs fit, the control panel scrolls, and the preview/footer remain usable.

## Not yet verified

- The migration has not been applied to the live Supabase project.
- Persistence and team permissions have not been exercised against the live database.
- The copied result has not been tested in real Gmail, new Outlook, classic Outlook, or Apple Mail installations.
- Light/dark rendering still needs test messages from those clients.
- Remote production image hosting and caching behaviour have not been verified.

The build succeeds on the currently installed Node 20.18.0, but Vite reports that it requires Node 20.19+ or 22.12+.

## Exact production steps

1. Confirm the prerequisite project migrations are already applied. The original handover said migrations `20261107` through `20261110` might still be pending.
2. Apply `supabase/migrations/20261111_signatures.sql` through the normal migration process, or paste its matching signature section from `supabase/manual-apply/5-campaigns-webhooks.sql` into the Supabase SQL Editor.
3. Deploy the frontend containing commits `657453b` through `7992601`.
4. Open an existing card's signature studio and confirm any old browser-only design loads and reaches “Saved to workspace.”
5. Change a visible setting, close the editor, clear site storage or use a second browser, sign in, and confirm the setting reloads from the server.
6. As an owner/admin, enable and edit the team template. Then verify an ordinary member can consume it but cannot save team-template changes.
7. Copy the signature into Gmail, new Outlook, classic Outlook, and Apple Mail. Send test messages to each client in both light and dark mode.
8. Test an active, future, and expired campaign window. Remember that installed signature HTML is static at the time it is copied.
9. Upgrade the build environment to Node 20.19+ or 22.12+.

## Shared-worktree warning

The remaining modified and untracked card-template, accent, logo, and editor files belong to the concurrent card work. They were deliberately not staged or changed for the signature assignment. Do not discard them and do not use `git add -A`; stage the intended files explicitly.

