# Recon map: Blinq business card (public sources only)

Scope: the recipient's card view and the card editor/templates. Web. Purpose: improve HeyHeyy's own card with original work.
Method: public marketing, pricing and help-center pages only. No account, no scraping, no source or network inspection.

## Sources
| source | URL | gave us |
| --- | --- | --- |
| Marketing site | https://blinq.me | positioning, share surfaces, recipient needs no app |
| Pricing | https://blinq.me/pricing | card limits and design gating (own table contradicts itself; verify) |
| Help: image layout | https://support.blinq.me/en/articles/68009-changing-your-card-image-layout | 3-image system, layouts, preview-image rule |
| Help: card images | https://support.blinq.me/en/articles/68025-editing-your-blinq-card-images | logo crop, logo background colour |
| Help: new card | https://support.blinq.me/en/articles/68008-adding-an-additional-blinq-digital-business-card | title, image, theme colour flow |
| Help: team templates | https://support.blinq.me/en/articles/68056-blinq-business-basics-team-card-templates | returned 404 today; summary from search only |
| Our own prior research | replica/feedback.md, replica/reviews.csv | 233 Play Store reviews |

## What public sources do NOT show
Blinq's actual visual design (spacing, type, layout names, button styling, recipient page look) is not documented publicly.
Nothing below about how it *looks* is verified. To compare design properly we need screenshots of a real Blinq card and of ours.

## Screens (S) and flows (F)
- S01 Recipient card page (web, no app). States seen: filled. Unknown: empty, error, mobile vs desktop.
- S02 Save contact / reciprocate ("share yours back").
- S03 Editor: images & layout (profile 1:1, company logo, cover 16:9; up to 3 images; swipe through layouts; confirm; save).
- S04 Editor: card style (theme colour carousel; sets field icon colour).
- S05 Editor: fields grid (name, accreditations, phone, email, links).
- S06 New-card flow: title, crop image, pick theme colour, logo auto-detect from website.
- F01 Share -> recipient opens in browser -> saves contact -> optionally shares back. (zero installs)
- F02 Owner edits layout: edit -> change layout -> swipe previews -> confirm -> save.

## Design patterns worth learning (inferred from help text)
1. **Three-image system with named roles**: profile (1:1), logo, cover (16:9). Clear slot per image, recommended ratios stated.
2. **Layouts as previewed swipe choices**, applied to the same content (content never lost, some layouts just hide an image).
3. **One theme colour drives the details**: field icon colour follows the chosen colour.
4. **Logo handling**: crop with zoom, background-colour picker, auto-detect logo from a website. Logo background colour also sets the Wallet pass background.
5. **Link-preview image**: the card's image is used when the link is texted, so the share itself looks designed.
6. **Reciprocal exchange** built into the recipient flow.
7. **Team templates** with locked brand fields (logo, colours, fonts) and per-field visibility.

## Where HeyHeyy stands (checked in this repo)
| pattern | HeyHeyy today |
| --- | --- |
| template variety | 20 native layouts (more than Blinq publicly documents) |
| reciprocal exchange | yes (ExchangeDetailsModal) |
| team brand control | yes (company brand defaults, governance view) |
| link-preview image when shared | **gap**: og:image is set by client JS only (src/utils/seo.ts); messaging apps and LinkedIn crawlers do not run JS, so shared card links get a generic preview |
| Apple / Google Wallet pass | not built (needs Apple/Google credentials) |
| logo auto-detect from website | not found in editor |
| single theme colour driving icons | unverified |
| overall visual polish vs Blinq | unverified: needs side-by-side screenshots |

## Cannot be cloned / out of scope
Blinq's network and users, AI notetaker and enrichment data, CRM integration partnerships, Apple Watch and widgets (native apps), hardware, their brand and assets.

## Size
M for the card-design improvements below. Hard parts: server-side link previews (needs an edge function), Wallet passes (external credentials).

## Round 2: how Blinq keeps customisation simple (public help articles, 2 Nov 2026)
Sources: support.blinq.me articles 68019 (fields, dashboard), 68025 (images), 68009 (image layout); blinq.me/solutions/digital-business-card.
- **One colour control.** "Card style" (app) / "Choose a theme" (dashboard): a row of preset colour swatches. Premium adds a colour wheel for any colour. The colour drives the field icons. There is no separate palette, template-colour and brand-colour system.
- **Three image slots, non-destructive.** Cover, profile, logo. Crop with zoom slider and drag to reposition; the original stays stored so a crop can be redone.
- **Logo helpers.** Auto-detect logo; logo background colour also sets the Wallet pass colour.
- **Edit in place.** Dashboard lets you click a field inside the card preview to edit it.
- **Image layouts** are chosen from a swipe-through preview and applied to the same content.
- **Recipient flow.** No app, one-tap save, optional share-back. Reviewers say recipients often do not notice how to save, so the save action must be unmissable.
- **Distribution is the moat**: QR, NFC, link, Apple/Google Wallet, widget, watch. Design is deliberately modest.
