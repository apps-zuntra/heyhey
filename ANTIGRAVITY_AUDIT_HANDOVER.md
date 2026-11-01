# Antigravity Handover: Application Audit (2026-10-26)

Spec followed: `full_application_audit_prompt.md`. This pass was a partial audit: routing, billing edge functions, and the newest SQL migrations. The rest of the app is still unaudited (see "Your tasks").

## Stack and state
- Vite + React 19 + TypeScript, Tailwind 4. Custom hand-rolled router in `src/App.tsx` (no react-router).
- Backend: Supabase with custom token auth (`x-zuntra-session` / `p_token`), SECURITY DEFINER RPCs, deny-all RLS on raw tables. Stripe via edge functions in `supabase/functions/`.
- Baseline at end of this pass: `npx tsc --noEmit` clean, `npm run build` OK, `npm test` 52/52 pass. There is no lint script.
- The working tree has many uncommitted changes from earlier work. Nothing from this pass is committed.

## Changes made this pass
| File | Change |
|---|---|
| `src/App.tsx` | `normalizePath` (trailing slashes no longer 404), `scrollToHash` (hash links scroll to anchor), `NotFound` component (sets title, adds `noindex`, cleans up on unmount). |
| `src/lib/errors.ts`, `src/lib/store-core.ts` | `assertFunctionResult` reads the `{ error }` JSON from failed edge function calls; used by `createCheckout` and `createBillingPortal`. |
| `supabase/functions/_shared/stripe.ts` | Signature check accepts multiple `v1` values (secret rotation). |
| `supabase/functions/stripe-webhook/index.ts` | `current_period_end` falls back to `items.data[0].current_period_end`. |
| `supabase/functions/create-checkout-session/index.ts` | Returns 409 if the workspace already has an active, trialing or past_due subscription. |
| `supabase/migrations/20261028_lead_assignment_guard.sql` | New. `zuntra_update_lead` rejects `assigned_user_id` unless that user is an active member of the workspace. **Not applied to any database.** |
| `tests/contact-pipeline.test.ts` | Loads the new migration; added an assignment-guard test. |

**Caution:** `src/App.tsx` was rebuilt in full after a bad scripted edit deleted the router body. It was restored from the original text and typechecks, but run `git diff src/App.tsx` and confirm no route was lost. Every route in the original is expected: studio, recover-data, reset-password, card, p, event, checkin, login/signup, admin/app, and all marketing slugs and aliases.

## Needs authorization before you act
- Applying `20261028_lead_assignment_guard.sql` to the live Supabase project.
- Deploying the three edge functions.
- Any other database or infrastructure change.

## Your tasks, in priority order
1. **Verify in a browser** (none of the router changes have been run):
   - `/pricing/`, `/login/` and `/admin/` load correctly.
   - `/#anchor` and `/pricing#anchor` scroll to the anchor.
   - An unknown route shows the 404 page with the title "Page not found | Zuntra".
   - Navigating from the 404 to another page removes the `noindex` tag.
   - Back and Forward work.
2. **Login redirect:** an unauthenticated visit to `/app/...` shows the login page, but the destination is lost when the user goes through `/login` (it always goes to `/admin`). Add a safe `next` parameter: same-origin paths only, starting with `/`, never `//`.
3. **Unaudited areas** (spec sections 1 to 6): admin views (`src/components/admin/*`), forms and validation, `src/lib/auth.tsx`, public card templates, and the older migrations (`20260924*` to `20261015*`) for RLS and ownership checks. Look for missing loading, empty and error states, destructive actions without confirmation, duplicate submits, and accessibility problems.
4. **Open Low items:**
   - CORS in `_shared/http.ts` falls back to `*` when `PUBLIC_SITE_URL` is unset.
   - `zuntra_delete_account` has no password-attempt rate limit.
   - The webhook does not guard against out-of-order events.
   - Add a lint script.
5. **Responsive and accessibility pass:** mobile, tablet and desktop widths; focus states; contrast.
6. **Unconfirmed:** `target="_blank"` links in the card templates were only grepped per line. Confirm each has `rel="noopener noreferrer"` (it is probably on the next line).

## Constraints from the spec
- Preserve the existing framework, routes, integrations and DB structures. No unnecessary dependencies or rewrites.
- Never hardcode secrets. `.env.example` lists the server-only variables, which must never be prefixed `VITE_`.
- Do not report a check as passed unless you ran it and read the result.
- macOS creates `._*` files on this drive. They are gitignored, so ignore them.

## How to verify
```
npx tsc --noEmit -p .
npm run build
npm test        # PGlite in-memory Postgres; no live DB needed
```
