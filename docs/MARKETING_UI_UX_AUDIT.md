# Marketing site UI/UX audit

Date: 2026-11-10. Scope: the public marketing pages of heyheyy.me, run locally.

## How this was done, and what it does not cover

- Captured full-page screenshots at 1440px wide: `/`, `/product`, `/digital-business-cards`, `/qr-business-cards`, `/nfc-business-cards`, `/analytics`, `/teams`, `/pricing`, `/solutions`. Captured at 500px wide (Chrome headless will not go narrower): `/`, `/digital-business-cards`, `/teams`.
- **I only reviewed these pages visually: home, product, digital-business-cards, teams, pricing.** QR, NFC, analytics and solutions were captured but not inspected. Every other page (about, blog, FAQ, how-it-works, contact, legal, the other solutions pages) was not reviewed.
- Inventoried all 18 visuals in `public/marketing/visuals` (pixel size vs. the size they are displayed at) and read the layout code for the product cards and topic pages.
- Not covered: real phones, hover and focus states, scroll animations, keyboard use, screen readers, page speed, and measured colour contrast. Items marked "to measure" below need a real check.
- Screenshots captured in headless Chrome sometimes show images blank because they load slowly. I re-checked every blank before reporting it. The Teams hero image looked blank and is fine; the home product cards are really empty (see 1.1).

---

## 1. Why the images feel unclear

### 1.1 The four home product cards have no image at all (confirmed bug)

`ProductCard` in `src/design-system/components.tsx:125` renders only text and buttons. On desktop the right half of each card (blue, lime, pink, peach) is empty pastel space, and the cards are about 490px tall. These are the largest "product" blocks on the home page and they show no product. **This is the single biggest visual gap on the site.**

### 1.2 Dashboard mockups are designed too big, then shrunk to half size

- Eight visuals are 880×560 logical pixels (small business, teams, enterprise, sales, recruiters, analytics, contacts, lead capture). They are displayed inside a hero frame that is at most 480px wide, so they are scaled to about 0.5.
- Body text in them is 10–12px at design size, so it lands at roughly **5–6px on screen**. I already raised the capture font sizes once; text is still about 6–7px in the Teams hero. Making type bigger inside a dense layout does not solve it.
- The fix is fewer elements at a bigger size, or a bigger display size. See section 3.

### 1.3 Frame inside a frame wastes the space

The topic hero uses a rounded white card, then a second inner frame, then a caption pill. The image area ends up about 430px wide inside a roughly 480px card. Space that could go to the image goes to decoration.

### 1.4 The mockups draw their own fake window chrome

Traffic-light dots, a fake URL bar and tiny status text take room and add noise at a size nobody can read.

### 1.5 Screenshots of UI are flat pictures

- The images are pre-rendered at 2x, so they are sharp on a normal screen but cannot be zoomed or made sharper.
- Text inside is not selectable and not available to screen readers.
- Every change (a price, a name, a colour) means re-running the capture script.
- The app already renders these as HTML. Showing the live component would be crisp at any size.

### 1.6 There is no way to enlarge a visual

No click-to-zoom or lightbox on any mockup. A reader who cannot make out the small text has no recourse.

### 1.7 Inconsistent sample people and companies

The same product is shown with different made-up people, which reads as unfinished:
- Home hero: Elena Rostova. Digital Business Cards demo card: Arjun Mehta, FORM & FIELD.
- Interactive demo on `/product` and `/digital-business-cards`: **Alex Morgan, Vertex Labs**.
- Dashboards: Apex Architectural, Meridian Labs, ACME Global, TechCrunch Disrupt.
- A real person (Praneeth Sivala) was hard-coded on the Digital Business Cards page until today.

Pick one small set of personas and use them everywhere.

### 1.8 Image quality and fit

- The villa and creator images are my own flat vector drawings. They are clean but generic. Replace with real photography or commissioned 3D art before launch.
- The cover photo on the sample card is a stock office interior.
- The home hero 3D artwork (`7d27e.png`) is the strongest image on the site. It is the quality bar the rest should be measured against.

---

## 2. Other UI/UX issues found

Severity: **High** hurts trust or conversion, **Medium** looks unfinished, **Low** polish.

| # | Severity | Page | Issue |
|---|---|---|---|
| 2.1 | High | Home | Product cards empty on the right (see 1.1). |
| 2.2 | High | Pricing | Prices disagree. Plan card shows Team & Pro **$15** (annual) but the comparison table header says **$19**. The Small Business page and its mockup say **$12.99/mo for 10 cards**, a plan that does not exist on the pricing page. |
| 2.3 | High | Pricing / Teams | Blue quote blocks have no name, role or company. Unattributed testimonials damage trust and may need substantiating. |
| 2.4 | Medium | Teams (and other topic pages) | Template copy leaks through: "How HeyHeyy powers **for** teams & departments"; FAQ questions read "Do recipients need an app to view or save **For Teams & Departments**?" |
| 2.5 | Medium | Topic pages | Fact strip overflows the right edge at 1440px; the third item is clipped ("…straight into address b…", "…reflect edit"). Text is also 11px. |
| 2.6 | Medium | Product | "Create & Share" and "Connect & Manage" use the identical sub-heading ("Engineered for high performance, intuitive networking, and brand consistency"). |
| 2.7 | Medium | Home | In the three step cards the middle title sits lower than the other two, so the row looks misaligned. |
| 2.8 | Medium | Teams | Four feature cards on a 3-column grid leave an orphan card and a large empty gap. |
| 2.9 | Medium | Home | Demo buttons for internal pages (QR, NFC, lead capture) use `target="_blank"`. Opening your own pages in a new tab is unexpected. |
| 2.10 | Medium | Interactive demo | Demo person (Alex Morgan) differs from the hero and the card demo (see 1.7). |
| 2.11 | Low | Topic pages | Breadcrumb shows "Home / … / Products / Digital cards"; the ellipsis hides nothing useful. |
| 2.12 | Low | Badges | White text on the lime badge (#92b301) looks low-contrast. **To measure** against WCAG AA. |
| 2.13 | Low | Several | Small text throughout (8–11px in the fact strip, badges and mono labels). Check against the minimum readable size. |

What works well: clear hero headline and CTA, consistent pastel card system, readable pricing table layout, strong closing section with the hand illustration, sensible mobile stacking at 500px.

---

## 3. Recommended plan for the images

Ordered by value for effort. I suggest doing 1–3 together.

1. **Fill the home product cards (fixes 1.1).** Add a visual to each of the four cards, reusing existing assets: the real card phone for Digital Business Cards, a QR visual, the NFC tap scene, the lead-capture flow. Half-width, image bleeding off the card edge, on the existing pastel background. Effort: small–medium.
2. **Redesign the eight dashboard mockups for the size they are shown at (fixes 1.2, 1.4).** New canvas about 600×420 instead of 880×560. One headline number, one short list, no window chrome, type 14px or larger at display size. Fewer details, clearly readable. Effort: medium.
3. **Give the hero visual more room (fixes 1.3).** Remove the double frame and raise the visual column from 480px to about 600–640px on desktop. Effort: small.
4. **One cast of sample people and companies (fixes 1.7, 2.10).** Choose about three personas and a single sample company per product, and update the interactive demo, hero, dashboards and cards together. Effort: small–medium.
5. **Optional: render mockups live instead of as images (fixes 1.5).** Show the existing React components at display size. Sharp at any size, selectable text, one source of truth. More work and more page weight than static images, so do it only for the 3–4 most important visuals.
6. **Optional: click-to-zoom (fixes 1.6).** A lightbox on dashboard visuals. Effort: small.
7. **Replace placeholder art (fixes 1.8).** Real photography for the villa and cover images, a real project for the creator card, once available.

Non-image fixes (2.2 through 2.13) are mostly small copy and layout edits. Fix the price disagreement (2.2) and the template copy (2.4) first, since those are visible to buyers.

## 4. Open questions for the team

- Which price is correct: $15 or $19 for Team & Pro, and does a $12.99 Small Business plan exist?
- Are the unattributed quotes real? If so, who said them?
- Which sample persona set do you want as the standard?

---

## 5. Status after the fixes (2026-11-10)

Fixed and checked in screenshots (desktop and 500px wide for the home page):
- 1.1 Home product cards now show a product visual each (phone card, QR, NFC tap, lead exchange). Stacked below the copy on phones.
- 1.2 Eight dashboards rebuilt for display size: 640×440 canvas, one headline idea, text 14px or larger, no fake window chrome (`src/dev/MarketingDashboards.tsx`).
- 1.3 / 1.4 Hero visual column widened to 640px for dashboards and scenes, with a thinner mat.
- 1.6 Click-to-enlarge on dashboard and scene visuals (Esc or click to close).
- 1.7 One persona (Arjun Mehta, FORM & FIELD) across the interactive demo, the card demo, QR and NFC visuals. Elena Rostova remains only in the hero artwork.
- QR visuals now use the product's real QR generator; the old "Z" logo and "zuntra.cards" text are gone; public link examples use heyheyy.me.
- 2.3 Pricing quote replaced with a plain statement, and the other quote blocks no longer use quotation marks, so none read as unattributed testimonials.
- 2.4 Template copy on Solutions pages ("powers for teams", "view or save For Teams…").
- 2.5 Fact strip wraps instead of running off the edge. 2.6 Distinct Product page sub-headings. 2.7 Step titles aligned (desktop). 2.8 Four feature cards sit as 2×2. 2.9 Internal links no longer open a new tab.
- 2.12 Lime badge colour darkened (#92b301 → #5f7500) for contrast; white on the old colour was about 2.4:1.
- 2.2 (part) The pricing table header now follows the monthly/annual toggle.

Not fixed, needs a decision:
- **Prices.** The product itself (Plan & usage screen and the Stripe webhook) says Solo Pro $4.99/mo and Team & Studio $12.99/mo for up to 10 cards. The public pricing page says Starter $0, Team & Pro $15–19 for up to 25 cards, Enterprise $79–99. One of them is wrong. I did not change the pricing page numbers.
- **Email domain.** Contact pages use @heyheyy.com addresses while the site is heyheyy.me. Confirm which is real.
- **Breadcrumb "•••"** turned out to be a navigation menu, not a bug.

Still placeholder: villa and creator illustrations, the stock office cover photo.
Not re-checked after the changes: contrast of the other badge colours, hover and keyboard use, pages that were never reviewed.
