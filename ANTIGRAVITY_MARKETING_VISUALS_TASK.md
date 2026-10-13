# Antigravity Handoff: Page-Specific Marketing Product Visuals

## Objective

Replace the remaining generic topic-page hero panel with a real, immediately recognizable visual of the exact product or solution being sold on that route.

The visitor must be able to understand the offer from the visual before reading the body copy. A digital-business-card page must show a digital card. An NFC page must show an NFC card tapping a phone. An analytics page must show the analytics interface. Do not reuse a generic capability list, QR icon, abstract rectangle, or multi-product demo across detail pages.

`/product` is the only intentional all-products overview. Every product and solution detail route must stay focused on one offer.

## Product principle

One route = one promise = one product visual = one focused CTA.

Shared navigation, footer, typography, spacing, and brand tokens are desirable. Shared hero content is not.

## Required route-to-visual mapping

| Route | Required primary visual | What the image must communicate |
| --- | --- | --- |
| `/digital-business-cards` | A complete Zuntra digital card displayed in a realistic phone/browser frame | Profile photo, name, role, company, contact actions, and the primary **Save contact** action |
| `/qr-business-cards` | A large high-contrast QR badge in a realistic use context | Lockscreen or printed badge, dynamic destination, export formats, and scan readiness |
| `/nfc-business-cards` | A physical NFC card being tapped against a phone | Tap interaction, NFC signal, compatible chip/card, and QR fallback |
| `/email-signatures` | A realistic email composer/message containing the Zuntra signature | Name, role, logo, direct actions, profile link, and embedded QR |
| `/virtual-backgrounds` | A Zoom/Teams-style meeting frame with a branded background | Person-safe layout, company branding, visible QR placement, and 16:9 output |
| `/digital-wallet` | A phone lockscreen or wallet-style QR badge | Instant access, readable offline QR, identity details, and no app navigation |
| `/contact-management` | The actual contact-directory/workspace interface | Search, filters, contact rows, source attribution, notes, and export |
| `/lead-capture` | A two-part lead exchange flow | Recipient form on one side and the captured lead arriving in the workspace on the other |
| `/analytics` | The card analytics dashboard | Views, scans, saves, conversion, date range, and team/source attribution |
| `/individuals` | A polished personal card and share sheet | A single professional presenting and sharing one personal identity |
| `/freelancers` | A freelancer card with portfolio, booking, and inquiry actions | Turning an introduction into a client inquiry |
| `/small-business` | A small team card set plus lightweight admin view | Consistent branding across a small staff without enterprise complexity |
| `/teams` | A branded workspace with several employee cards | Central management, departments, locked brand controls, and team performance |
| `/enterprise` | A governance-focused admin console | Roles, bulk import, subdomain, security controls, and workspace isolation |
| `/sales-teams` | Lead capture connected to a sales pipeline | Rep attribution, event source, prospect details, and CRM export |
| `/recruiters-and-networking` | Candidate capture and follow-up view | Job links, candidate details, portfolio/resume link, and private notes |

The overview routes keep their existing purpose:

- `/product`: show the complete product suite and allow comparison across channels.
- `/solutions`: show the team/workspace overview.
- `/pricing`: show plan comparison.
- `/about`, `/blog`, `/contact`: retain their current page-specific story, article, and contact visuals.

## Visual production requirements

1. Prefer actual Zuntra UI rendered with deterministic demo data.
2. For a visual that exists in the application, compose or reuse the real component and capture it as a polished local asset.
3. If the full screen does not exist yet, build a faithful code-native mockup using the established Zuntra design system, then render/capture it. Do not use unrelated stock UI.
4. Store raster assets locally under `public/marketing/visuals/` as optimized WebP files. Use descriptive filenames such as `digital-business-card.webp` and `nfc-tap.webp`.
5. Recommended source size: 1600×1200 for 4:3 visuals or 1600×1000 for wider UI. Keep each WebP under 180 KB where practical.
6. Do not fetch remote images at runtime.
7. Do not bake the primary marketing headline or CTA into the image.
8. Every image must have specific alt text, intrinsic width/height, and responsive sizing to avoid layout shift.
9. The visual should be legible at approximately 430 px desktop width and 340 px mobile width.
10. Preserve the current Zuntra wordmark, porcelain background, ink, cobalt, and lime design language.

## Implementation direction

Primary files:

- `src/components/marketing/TopicPages.tsx`
- `src/components/marketing/MarketingHeroVisual.tsx`
- `src/index.css`
- `src/App.tsx`
- `public/marketing/visuals/` for final optimized assets

Extend `TopicPageData` with an explicit visual specification instead of inferring one generic topic visual:

```ts
interface TopicVisualSpec {
  src: string;
  alt: string;
  width: number;
  height: number;
  caption?: string;
  treatment: 'phone' | 'browser' | 'device' | 'dashboard' | 'scene';
}
```

Add `visual: TopicVisualSpec` to every product and solution detail entry in `TOPIC_PAGES`.

Create a focused renderer such as `TopicProductVisual.tsx` that is responsible only for presentation treatment—frame, shadow, caption, and responsive behavior. It must receive the route-specific asset and alt text. It must not invent or substitute generic content.

Use `MarketingHeroVisual` only for the dedicated top-level pages that already have bespoke designs, or refactor it so the topic branch delegates to `TopicProductVisual`.

The current focused offer section beneath the hero should remain route-specific. Do not restore:

- the universal multi-tab `InteractiveCardShowcase` on detail pages;
- the same metrics on every page;
- generic steps, comparison copy, or FAQs on routes that do not define them;
- the same QR icon or capability-list panel as the hero visual for every route.

## Content and CTA rules

- Hero copy, visual, feature list, and CTA must all describe the same offer.
- `/qr-business-cards` must not show NFC, email-signature, or virtual-background controls.
- `/nfc-business-cards` must not show the complete digital-card demo.
- `/analytics` must not show a lead form as its primary visual.
- Solution routes must show the audience workflow, not the general product catalog.
- CTA labels must name the action: **Create a QR card**, **Set up an NFC card**, **Create an email signature**, **Book a team demo**, etc.
- Cross-selling belongs only in navigation/footer or a clearly secondary “Explore other products” section near the bottom. It must never replace the primary page offer.

## Responsive behavior

Desktop, approximately 1440×900:

- Hero remains a two-column claim/visual composition.
- The product image is visible without scrolling past the hero.
- Long headlines must not collide with or push the visual outside the viewport.

Mobile, 390×844:

- Copy appears first, followed by the page-specific product image.
- No horizontal overflow.
- Product details in the image remain understandable; avoid shrinking a full desktop dashboard until it becomes unreadable. Use a mobile crop or alternate composition when necessary.
- CTA buttons remain at least 44 px high.

## Accessibility and performance

- Use meaningful alt text describing the product state, not filenames.
- Decorative device frames should be ignored by assistive technology; the product image itself must remain described.
- Preserve visible keyboard focus.
- Respect `prefers-reduced-motion` if any reveal or tap animation is introduced.
- Avoid cumulative layout shift by declaring image dimensions or `aspect-ratio`.
- Lazy-load below-the-fold images. The hero image may use eager loading and high fetch priority.

## Acceptance criteria

- [ ] Every product and solution detail route in the mapping has a unique, relevant primary visual.
- [ ] `/digital-business-cards` visibly shows an actual digital card with a Save contact action.
- [ ] No detail route shows the universal multi-product tab demo.
- [ ] No detail route falls back to the same QR/capability-list hero.
- [ ] Each hero visual, headline, features, and CTA refer to the same offer.
- [ ] `/product` remains the only all-products overview.
- [ ] Navigation dropdown links still reach the correct focused route and close after selection.
- [ ] Desktop and mobile screenshots show no clipping or horizontal overflow.
- [ ] Images have descriptive alt text and fixed dimensions/aspect ratios.
- [ ] `npm exec tsc -- --noEmit` passes.
- [ ] `npm test` passes.
- [ ] `npm run build` passes.

## Required handback from Antigravity

Return:

1. A concise list of routes completed.
2. The asset-to-route mapping actually implemented.
3. Desktop screenshots for Digital Card, NFC, Analytics, and Teams.
4. Mobile screenshots for Digital Card and one dashboard-heavy page.
5. TypeScript, test, and build results.
6. Any route left without a purpose-built visual, with the exact blocker.

Do not declare completion while any detail route still uses generic or unrelated hero content.
