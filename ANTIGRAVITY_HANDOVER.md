# Antigravity Handover — Zuntra v2

Date: 2026-10-13
Workspace: `/Volumes/Zuntra SSD /zuntra/zuntra digital cards`

## Current product decision

Zuntra is now fully native-first. The retired external design integration has been removed from the product UI, client, Edge Functions, configuration, tests, and operator documentation. Do not reintroduce an external design dependency into card creation.

The card editor should make a polished result achievable without design software:

- native responsive layouts;
- real visual template previews;
- live phone simulation;
- workspace logo and brand colors;
- optional native cover-image upload;
- live identity, contact actions, QR, accessibility, and analytics.

## Native template work completed

- Business-card creation now opens Zuntra's template gallery instead of presenting a long text-button list.
- Gallery cards use visual miniatures rather than generic icons as the primary preview.
- The gallery can be restricted to business-compatible layouts.
- Template colors use the workspace primary color for the live card accent.
- Cover text automatically selects a dark or light foreground from the brand-color brightness.
- Channel icons and affordances inherit the live brand accent.
- Wide cover images can be uploaded directly and keep their aspect ratio.
- The event-pass custom-artwork block was removed because it duplicated the live pass rather than composing with it.

Primary files:

- `src/components/card/gallery/TemplateGalleryModal.tsx`
- `src/components/card/gallery/template-gallery.css`
- `src/components/card/templates/IdentityCard.tsx`
- `src/components/card/templates/identity-card.css`
- `src/components/admin/creation/BusinessCardEditorModal.tsx`
- `src/components/common/ImageUpload.tsx`
- `src/utils/card-templates.ts`

## Removal cleanup

Apply `supabase/migrations/20261014_remove_canva_connect.sql` to remove previously deployed provider-connection tables. The migration is safe on databases where those tables never existed.

If a provider app was created externally, revoke its credentials and delete the app through that provider's developer console. Repository removal cannot revoke credentials held outside Zuntra.

## Non-negotiable architecture decisions

- Do not use Supabase Auth. Authentication uses PostgreSQL RPCs over the existing Supabase client transport.
- Passwords use PostgreSQL `pgcrypto`; sessions use random server tokens with persisted digests.
- Direct table access remains deny-by-default; security-definer RPCs perform authorization.
- Preserve live card data as structured content. Do not flatten complete digital cards into uploaded images.
- Preserve unrelated work in the dirty worktree; do not reset or clean the repository.

## Verification commands

```sh
npm test
npm run build
git diff --check
```

Local Node is currently `20.18.0`; Vite 8.3 recommends Node `20.19+` or `22.12+` for CI and production parity.

## Next actions

### 1. Apply the database cleanup migration

The app and linked Supabase project both resolve to project ref `qjqfbwddbienjalumseq`; the linked project name reported by the CLI cache is `business card`.

The migration was **not applied** on 2026-10-13. The Supabase CLI required a personal access token. The user declined CLI authorization, the pending login was cancelled, and no token was created or stored.

When authorized by the user:

1. Run `npx --yes supabase@latest login --agent no --output-format text`.
2. Run `npx --yes supabase@latest migration list --linked` and confirm the remote ref is `qjqfbwddbienjalumseq`.
3. Run `npx --yes supabase@latest db push --dry-run`.
4. Proceed with `npx --yes supabase@latest db push` only if the dry run contains the cleanup migration and no unexpected older migrations.
5. Verify that the three retired provider tables no longer exist and that migration history contains `20261014`.

Do not use the anon key for DDL, do not request a token in chat, and do not use `--include-all` to force unknown historical migrations.

### 2. Make the marketing website top-notch

The live homepage is `LegacyLanding`; `MarketingHome` is a second, unused landing system. Consolidate before adding more sections.

P0 — trust and product truth:

- `src/App.tsx:113` — `/` renders `LegacyLanding`; remove or archive the unused `MarketingHome` after parity review.
- `src/components/marketing/MarketingNav.tsx:44` — shared navigation belongs to the newer marketing system but still advertises capabilities that must be checked against production.
- `src/components/marketing/InteractiveCardShowcase.tsx:223` — demo actions use alerts instead of real or explicitly labelled simulated behavior.
- `src/components/marketing/InteractiveCardShowcase.tsx:570` — CRM export claim names HubSpot and Salesforce without an implemented integration; remove until real.
- `src/components/marketing/InteractiveCardShowcase.tsx:138` — Wallet Pass is presented as interactive; hide it until Wallet issuance exists.
- Replace generic “all-in-one” language with one defensible promise: a polished, living professional identity people can open and save without an app.

P1 — conversion architecture:

- Hero: show a real native Zuntra card, its QR handoff, and one primary CTA: `Create Your Card`.
- Add a proof strip using only verified facts: no recipient app, live editable details, QR/link sharing, contact exchange.
- Put the 20-layout native gallery directly on the landing page with 4–6 curated examples and a link to the studio.
- Add a real comparison section: paper card vs static link page vs Zuntra living card. Avoid naming competitors in page copy.
- Add customer proof only when genuine quotes, logos, or usage metrics exist.
- Add pricing clarity and a visible free-plan boundary before the final CTA.
- Keep events as a secondary product path; the homepage should lead with digital business cards.

P2 — interface quality and accessibility audit:

- `src/components/marketing/MarketingNav.tsx:44` — replace `transition-all` with explicit properties.
- `src/components/marketing/InteractiveCardShowcase.tsx:79` — replace repeated `transition-all`; use a semantic tablist with `role="tab"`, `aria-selected`, and linked tabpanels.
- `src/components/marketing/InteractiveCardShowcase.tsx:499` — add persistent labels, `name`, and `autocomplete` to demo form fields.
- `src/components/marketing/InteractiveCardShowcase.tsx:505` — `focus:outline-none` lacks a visible `focus-visible` replacement.
- `src/components/marketing/pages/ContactPage.tsx:87` — labels need `htmlFor`; inputs need matching `id`, `name`, and `autocomplete`.
- `src/components/marketing/pages/ContactPage.tsx:140` — replace `...` with the ellipsis character `…`.
- Add `aria-live="polite"` to simulated success, form submission, and copied states.
- Add explicit width/height to meaningful images and lazy-load below-fold imagery.
- Preserve the existing reduced-motion override and test focus visibility at every breakpoint.

P3 — measurable polish:

- Set a performance budget: LCP under 2.5 s, CLS under 0.1, INP under 200 ms on mid-tier mobile.
- Add event tracking for hero CTA, studio entry, template selection, signup completion, and first published card.
- Add Playwright coverage for mobile navigation, pricing CTA, template exploration, signup handoff, keyboard menus, and FAQ behavior.
- Test at 360, 390, 430, 768, 1024, and 1440 px with long copy and 200% zoom.
- Add metadata per marketing route: canonical URL, title, description, Open Graph image, structured FAQ/product data where accurate.

Recommended build order: product-truth cleanup → one unified navigation/footer → homepage conversion rebuild → accessibility pass → performance/SEO → analytics and experiments.

### 3. Complete native-template QA

1. Test every business-compatible layout with long names, missing photos, logos, bright brand colors, dark brand colors, and all contact channels.
2. Move uploaded profile and cover artwork from database data URLs into object storage.
3. Add browser-level tests for template filtering, preview, apply, keyboard focus, Escape close, and cover upload.
4. Do not delete older routed screens until live smoke testing confirms the rebuilt experience is complete.

## Definition of done

The native template experience is complete when a non-designer can choose a layout from an accurate visual preview, apply workspace branding, review it at phone widths, publish it, and use every contact/QR action without leaving Zuntra.

## Ready-to-send Antigravity task

Continue Zuntra in `/Volumes/Zuntra SSD /zuntra/zuntra digital cards`. Read this handoff first and preserve the dirty worktree. Do not reintroduce Canva. Start with the P0 product-truth cleanup: consolidate the duplicate landing systems around the live `LegacyLanding`, remove or clearly label simulated/unimplemented Wallet and CRM behaviors, and make digital business cards the primary homepage story. Then rebuild the homepage conversion path around a real native card handoff, curated template previews, verified proof, clear pricing, and one primary CTA. Complete the listed accessibility, responsive, performance, SEO, analytics, and browser-test work in priority order. The Supabase cleanup migration is still pending; authenticate only with the user's approval, confirm project ref `qjqfbwddbienjalumseq`, inspect migration state and a dry run, and apply only when no unexpected older migrations are included. Run `npm test`, `npm run build`, and `git diff --check` after each phase.
