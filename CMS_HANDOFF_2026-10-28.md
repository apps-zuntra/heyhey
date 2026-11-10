# HeyHeyy CMS handoff — 28 October 2026

## Goal

Run the HeyHeyy marketing site, customer web application and staff CMS under one brand/domain, with role-based content authorization.

Recommended production structure:

- `heyheyy.com` — marketing website
- `heyheyy.com/app` — customer web application
- `heyheyy.com/card/:slug` — public digital cards
- `heyheyy.com/event/:slug` — public events
- `cms.heyheyy.com` — internal staff CMS
- One shared Supabase project for authentication, data and server functions

The CMS subdomain is preferred over `/cms` because it provides a separate browser origin and better session isolation.

## Work completed

### CMS application

- A separate Vite/React CMS exists in `cms/`.
- It includes login, editorial dashboard, content libraries, editor, revisions, publishing workflow, media upload, staff management, audit history and owner-only platform operations.
- Content access is role-based. Roles include editor, reviewer, publisher, admin and owner.
- Existing authorization and data behavior were preserved during the UI work.

### Theme and brand

- CMS styling was changed to match the customer web application: yellow active states, ink pill actions, matching typography, inputs, cards, borders, avatars and responsive navigation.
- All visible CMS branding was changed from Zuntra to HeyHeyy.
- The CMS now imports and displays the exact blue-and-lime HeyHeyy logo used by the marketing site: `public/assets/0ae4f.svg`.
- The exact marketing logo appears on the CMS login screen, sidebar and loading state.
- Browser metadata, login copy, email examples, demo content and SEO preview use HeyHeyy.
- Internal `zuntra_*` database/RPC identifiers were deliberately retained because renaming them would break existing migrations and integrations. They are not user-visible.

Primary files changed:

- `cms/src/App.tsx`
- `cms/src/styles.css`
- `cms/index.html`
- `cms/package.json`
- `cms/README.md`

## Build verification

The CMS production build succeeds:

```sh
cd cms
npm run build
```

The exact marketing SVG is bundled into the CMS production assets.

Current advisory: local Node is `20.18.0`; Vite recommends Node `20.19+` or `22.12+`. The build still succeeds, but upgrade Node before production deployment.

## Database connection status

The CMS is implemented to use Supabase through `cms/src/lib/api.ts`.

Confirmed locally:

- `.env` exists at the repository root.
- `VITE_SUPABASE_URL` is set.
- `VITE_SUPABASE_ANON_KEY` is set.
- The CMS creates a Supabase client from those variables.
- Login and CMS operations call protected Supabase RPC functions.
- CMS migration files exist:
  - `supabase/migrations/20261101_cms_foundation.sql`
  - `supabase/migrations/20261102_cms_operations.sql`
  - `supabase/migrations/20261103_cms_platform_operations.sql`
  - `supabase/migrations/20261104_cms_content_authorization.sql`

Remote verification on 29 October 2026:

- The configured Supabase URL is reachable and matches the locally linked project `qjqfbwddbienjalumseq`.
- Calling `zuntra_cms_me` returns HTTP `404 PGRST202`, confirming that the CMS migrations are **not deployed** to the remote database.
- `npx supabase migration list --linked` cannot authenticate because no Supabase CLI access token is available.
- The Supabase dashboard did not load an authenticated project interface in the available browser session.

Not yet completed:

- Whether all CMS migrations have been applied to the configured remote Supabase project.
- Whether the `cms-media-upload` Edge Function is deployed.
- Whether a live CMS owner account has been seeded.

A read-only call to `zuntra_cms_me` was completed with an intentionally invalid token. The remote database returned `PGRST202` because the function does not exist in its schema cache. No database data was changed.

Local validation completed on 29 October 2026:

- All 77 runnable repository tests pass; one historical suite is intentionally skipped.
- The empty-database migration-chain test passes.
- The CMS production build succeeds.
- CMS deployment now includes `noindex` metadata, an `X-Robots-Tag`, CSP, nosniff, referrer policy, permissions policy and cross-origin opener policy.
- Edge Function CORS now supports an explicit comma-separated `ALLOWED_ORIGINS` list and returns access only to approved request origins.
- Environment examples use `https://heyheyy.com` and `https://cms.heyheyy.com`.
- The remaining user-visible Zuntra reference in CMS staff-management SQL was changed to HeyHeyy. Internal database object names remain unchanged.

## First tasks tomorrow

1. Authenticate the Supabase CLI by running `npx -y supabase@latest login`, or set `SUPABASE_ACCESS_TOKEN` locally. Do not paste the token into chat or commit it.
2. Check remote migration history and apply the four CMS migrations (`20261101` through `20261104`) in order.
3. Deploy and test the `cms-media-upload` Edge Function.
4. Seed or confirm the first CMS owner account.
5. Sign in through the CMS with a real staff account.
6. Test role permissions for editor, reviewer, publisher, admin and owner.
7. Create, review, publish and archive a test item and confirm it persists after refresh.
8. Verify audit log and revision restoration.
9. Deploy the root application and `cms/` as separate Vercel projects.
10. Assign `heyheyy.com` to the root app and `cms.heyheyy.com` to the CMS.

## One-domain deployment notes

- Root application and CMS should share the same Supabase project.
- Do not share browser cookies across `.heyheyy.com`; keep CMS authentication isolated to its origin.
- Supabase Edge Function CORS must allow both `https://heyheyy.com` and `https://cms.heyheyy.com`.
- Add `noindex, nofollow` or an `X-Robots-Tag: noindex` header to the CMS deployment.
- Keep the CMS out of public navigation.
- If using `heyheyy.com/cms` instead of a subdomain, set the CMS Vite base path, add ordered Vercel rewrites and exclude `/cms` from the public service worker. This option has weaker browser isolation.

## Repository caution

The working tree already contains modified and untracked files. Do not reset or delete unrelated work. At handoff time, the entire `cms/` directory is shown as untracked by Git, so it must be reviewed and added intentionally when ready.
