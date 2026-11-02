# HeyHeyy — Handover for Antigravity (2026-11-02)

Written for: an engineer or coding agent picking this repo up cold. Read this first, then the older
`ANTIGRAVITY_AUDIT_HANDOVER.md` and `CUSTOM_AUTH_DOCUMENTATION.md` only if you need history.

## 1. What this is
HeyHeyy (formerly "Zuntra") is a digital business card product that competes with Blinq. Two account types:
**Individual** and **Organisation** (stored as `account_mode = 'individual' | 'company'`; only the labels changed).
Latest commits: `b5efc6d` Google Wallet, `06390b1` account-type naming. Branch `main`, tree clean.

## 2. Stack and how to run
- Vite 8 + React 19 + TypeScript SPA. Tailwind v4 (needs `@custom-variant dark` for class dark mode, already set).
- Hand-rolled pathname router in `src/App.tsx`. Vercel rewrites everything to `index.html` (`vercel.json`).
- Service worker `public/sw.js` (cache `heyheyy-public-v1`; bump when changing cached assets).
- `cms/` is a **separate Vite app** (own package.json, own Vercel project, meant for cms.heyheyy.com).
- Node: `.nvmrc` says 22.12.0, engines `>=20.19`. The author's machine still has Node 20.18 and works, but upgrade.

| Command | Purpose |
|---|---|
| `npm run dev` | app on Vite dev server (use `--force` if you see "Outdated Optimize Dep") |
| `npm run build` | `tsc && vite build` |
| `npm test` | node:test + tsx, 87 tests, all passing |
| `npm run cms:dev` / `cms:build` | the CMS app |

Env: copy `.env.example`. `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` are required. There is deliberately no
silent local-only fallback.

## 3. Backend model (important, non-standard)
- **Supabase is used only through RPC functions named `zuntra_*`.** There is no Supabase Auth and no direct table access
  from the browser.
- **Custom token auth.** Session in localStorage key `zuntra_secure_session`. The live DB compares the **raw** session
  token (not a hash). Recovery code (shown once after sign-up, `RecoveryCodeGate`) is the only account recovery.
- Tech debt: migrate to hashed session tokens in one migration, updating every validator plus `zuntra_login`.
  Do not change one without the other. This exact mismatch broke login earlier (fixed by `4-fix-login-session-format.sql`).
- **Live database is patched by hand** with the files in `supabase/manual-apply/1..4-*.sql`, which the owner has already
  applied. `supabase/migrations/` is the intended history but is not the source of truth for the live DB; check the
  live schema before assuming a migration ran.
- Card data mapping: `src/lib/card-record.ts` (`employeeFromRecord` / `employeeToRecord`). Extra fields live in the JSON
  `meta` column via `detailKeys` (artwork_settings, accent_color, company_name, ...) so new fields need **no schema
  migration**. Private contact values live in `channels`, with a `hidden` flag.
- Edge functions in `supabase/functions/`: `cms-media-upload`, `create-checkout-session`, `create-portal-session`,
  `stripe-webhook`, `google-wallet-pass`; shared helpers in `_shared/`. **None are deployed yet** (needs Supabase CLI login).

## 4. Card rendering (the product's core)
- `src/components/card/templates/IdentityCard.tsx` + `identity-card.css`: 14 native layouts as CSS variants.
- `ConnectionCard.tsx` + `connection-card.css`: scan_share, connect, photo, company_card.
- Legacy templates (Minimal, Banner, Executive, Consultant, LocalBusiness, Agency) wrapped by `CardShell.tsx` and
  `CardActionDock.tsx`.
- `src/utils/card-templates.ts`: 24 defined, **20 offered**. `RETIRED_CARD_TEMPLATE_IDS = executive, consultant, agency,
  local_business` stay renderable for existing cards but are hidden from the picker unless already selected.
- **One accent colour per card** (`meta.accent_color`, helpers in `src/utils/accent.ts`, UI in `AccentPicker.tsx`). It is
  applied centrally in `CardShell`, `CardActionDock` and `card-accent.css` and was verified on all 24 layouts. If you add a
  layout, test it with a custom accent and in dark mode.
- Photo uploads open `ImageCropper` (16:9 for wide, 1:1 otherwise). Note the global `img {max-width:100%}` rule; the
  cropper overrides it inline.
- Editor: `src/components/admin/creation/BusinessCardEditorModal.tsx`. Studio marketing page: `src/components/studio/DesignStudio.tsx`.
- Account types: `src/utils/account.ts` (single place for labels, `?type=` hints). Sign-up is `LoginPage.tsx`;
  Organisation requires an organisation name.

## 5. Google Wallet (added this session, built but not live)
- `supabase/functions/google-wallet-pass/index.ts` takes `{ slug }` and returns `{ saveUrl }`. It signs an RS256 JWT with the
  class and object embedded, so no Wallet API/OAuth call is needed. Pure logic is in `_shared/google-wallet.ts` (tested in
  `tests/google-wallet.test.ts`).
- UI: Wallet tab in `src/components/card/distribution/CardDistributionModal.tsx`, client call in `src/lib/wallet.ts`.
- Setup steps: `docs/google-wallet-setup.md`. Needs `GOOGLE_ISSUER_ID`, `GOOGLE_SERVICE_ACCOUNT_KEY`, `PUBLIC_SITE_URL`,
  `ALLOWED_ORIGINS`, then `supabase functions deploy google-wallet-pass --no-verify-jwt`.
- Not verified against real Google yet. The first live test is a gate: add a test Gmail account in the Wallet console.
- Pass is a snapshot (no update push). **Apple Wallet is not built** (needs paid Apple certificate; signing in Deno needs
  node-forge and a real-iPhone test). Use `pass.com.heyheyy.card` style IDs, not the `zuntra.cards` names from the pasted blueprint.

## 6. Verified state
tsc clean, 87/87 tests, `vite build` OK. Visual checks were done with Playwright-core and system Chrome (not committed).

## 7. Open items, in suggested order
1. Deploy edge functions (Supabase CLI login), set Google Wallet secrets, test the real flow.
2. Hosting: two Vercel projects (root on heyheyy.com, `cms/` on cms.heyheyy.com) plus one DNS record. Only one domain is owned today.
3. Create mailboxes referenced on the site: hello@, sales@, partners@, support@heyheyy.com.
4. Stripe live keys and price IDs (`STRIPE_PRICE_*` in `.env.example`).
5. Link-preview (og) image when a card link is shared: needs a server-rendered edge function because the SPA serves
   static meta. Blinq does this.
6. Remaining card work: rebuild the older layouts natively, logo auto-detect, click-to-edit preview, non-destructive
   original photos, Apple Wallet.
7. Hashed session-token migration (see section 3). Upgrade local Node.
8. Optional: institution-specific wording for Organisation; rename the "For Individuals" marketing nav item.

## 8. Gotchas learned the hard way
- Do not use greedy `sed` on TSX (it broke `src/dev/UiAudit.tsx` once). On macOS `sed -i` needs `''`.
- A global `blockquote` rule once leaked into the Contacts page; marketing styles are scoped under `.site`.
- Muted text colours were raised for contrast. Check new components for at least 4.5:1, especially on dark layouts.
- Sidebar uses lucide icons (House, IdCard, BookUser, Users, Palette, LayoutTemplate, ChartNoAxesColumn, CalendarDays, CreditCard).
- "Employee" wording must not appear for Individual accounts (`WorkspaceHome`, `AnalyticsView` hide it when one card).
- The owner prefers short, plain explanations and decisive recommendations over option lists, and was frustrated by
  naming flip-flops. Confirm a name once, then use it everywhere via `src/utils/account.ts`.
