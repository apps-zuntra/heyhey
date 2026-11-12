# Antigravity Handover: Complete SEO & Per-Page Metadata

Date: 2026-11-12  
Working directory: `/Volumes/Zuntra SSD /zuntra/zuntra digital cards`  
Current branch: `feat/marketing-demos-and-ui-audit-fixes` at `548c388`  
Recommended new branch: `feat/complete-seo-metadata`  
Recommended PR base: `feat/marketing-demos-and-ui-audit-fixes` (stacked PR)

## Outcome

The implementation is complete and verified. It provides:

- One metadata catalog for 42 fixed routes: 36 indexable pages and 6 private `noindex` pages.
- Canonical metadata for 18 aliases such as `/about-us` → `/about` and `/studio` → `/design-studio`.
- Unique titles and descriptions plus canonical, robots, Open Graph and Twitter tags for every fixed route.
- Record-driven metadata and JSON-LD for public cards and public event pages.
- Private metadata for dashboard, login, reset, recovery, claim-token and staff check-in pages.
- Correct `noindex` metadata for 404s, invalid links and missing events.
- Static crawler-readable HTML generated for every fixed route and alias after the Vite build.
- A generated sitemap containing every and only indexable canonical route.
- An automated SEO regression suite.

The implementation guide is `SEO_OPTIMIZATION_GUIDE.md`. The catalog is `src/seo/route-meta.json`.

## Verification already completed

```text
npm run test:seo  -> 7/7 passed
npm test          -> 208 passed, 1 skipped, 0 failed
npm run build     -> passed; static route HTML generated
```

Vite printed a local environment warning because this machine has Node 20.18.0 and Vite 8 requests Node 20.19+ or 22.12+. The build still completed. Use Node 22.12+ before the final push/CI run.

## Git warning to fix first

Git commands currently print `non-monotonic index` warnings because macOS resource-fork sidecars exist beside a real pack file:

```text
.git/objects/pack/._pack-7ef08af8e95b28b54d0515fe2350ad5693584d99.pack
.git/objects/pack/._pack-7ef08af8e95b28b54d0515fe2350ad5693584d99.rev
.git/objects/pack/._pack-7ef08af8e95b28b54d0515fe2350ad5693584d99.idx
```

Move only those three `._*` sidecars out of `.git/objects/pack/` before committing. They are AppleDouble metadata, not Git pack objects. Do not touch the matching files without the `._` prefix.

## Create the branch

The SEO follow-up depends on the current marketing branch, so create a stacked branch from the current checkout:

```bash
git switch -c feat/complete-seo-metadata
```

## Stage only the SEO work

There are unrelated untracked items in the workspace. Do **not** stage `HANDOVER_CLAUDE.md` or `heyheyy-images/`.

```bash
git add \
  HANDOVER_ANTIGRAVITY_SEO_2026-11-12.md \
  SEO_OPTIMIZATION_GUIDE.md \
  index.html \
  package.json \
  public/marketing/og-default.png \
  public/sitemap.xml \
  scripts/generate-static-seo.mjs \
  src/App.tsx \
  src/components/card/PublicCard.tsx \
  src/components/events/RemoteEventPages.tsx \
  src/hooks/usePageTitle.ts \
  src/pages/AboutPage.tsx \
  src/pages/BlogPage.tsx \
  src/pages/ContactPage.tsx \
  src/pages/HomePage.tsx \
  src/pages/PricingPage.tsx \
  src/pages/ProductPage.tsx \
  src/pages/SolutionsPage.tsx \
  src/pages/TopicPageLayout.tsx \
  src/pages/company/BookDemoPage.tsx \
  src/pages/company/HelpCenterPage.tsx \
  src/pages/product/DigitalBusinessCardsPage.tsx \
  src/seo/route-meta.json \
  src/utils/seo.ts \
  tests/seo.test.ts \
  vercel.json
```

Confirm the staged set before committing:

```bash
git diff --cached --stat
git status --short
```

## Final verification and commit

```bash
npm run test:seo
npm test
npm run build
git commit -m "feat(seo): add complete per-page metadata and static route SEO"
```

`dist/` is generated and should remain untracked.

## Push and open the pull request

```bash
git push -u origin feat/complete-seo-metadata

gh pr create \
  --base feat/marketing-demos-and-ui-audit-fixes \
  --head feat/complete-seo-metadata \
  --title "feat(seo): complete per-page metadata and static route SEO" \
  --body-file - <<'EOF'
## Summary

- centralize titles, descriptions, canonicals, robots, Open Graph and Twitter metadata for every fixed route
- add record-driven metadata and JSON-LD for public cards and events
- generate crawler-readable HTML for 42 fixed routes and 18 aliases after the Vite build
- generate the XML sitemap from the same catalog and exclude private/noindex routes
- add SEO regression tests and document the maintenance workflow

## Coverage

- 36 indexable canonical pages
- 6 private noindex pages
- 18 canonical aliases
- dynamic cards, events, claim/check-in pages, 404 and invalid-link states

## Verification

- `npm run test:seo` — 7 passed
- `npm test` — 208 passed, 1 skipped, 0 failed
- `npm run build` — passed
EOF
```

This is intentionally a stacked PR. After the base marketing PR merges, retarget this PR to `main` if GitHub does not do it automatically.
