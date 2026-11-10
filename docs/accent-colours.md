# Digital-card accent colours: R&D and implementation

The accent is the card's personality: it appears in primary buttons, icons, selected controls, small highlights, tints and some full-bleed layouts. The goal is not the largest palette. It is a useful range of brand moods with predictable contrast in every digital-card template.

## Research

### Product landscape

- Blinq exposes a card theme colour and a preset carousel; custom colours are a paid feature ([Blinq help](https://support.blinq.me/en/articles/68008-adding-an-additional-blinq-digital-business-card)).
- HiHello supports company-controlled card colours and branding ([HiHello branding](https://support.hihello.com/hc/en-us/articles/14719675320987-Set-Your-Company-Branding-and-Settings)).
- Popl also treats custom colours and branded templates as part of the digital-card product ([Popl digital business cards](https://popl.co/pages/enablement-digital-business-cards)).

The competitive pattern is consistent: one recognisable brand accent matters more than a complex theme editor. We keep the simple one-colour decision, offer presets, accept an exact custom colour, and can derive a colour from the card photo.

### Colour and accessibility

- WCAG 2.2 requires at least 4.5:1 contrast for normal text ([text contrast](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum)) and 3:1 for meaningful component boundaries and graphics ([non-text contrast](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast)).
- Colour cannot be the only way to communicate selection or state ([use of colour](https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html)). The picker therefore uses a visible selection ring, a written “Selected” value, and `aria-checked`; no card information depends on distinguishing two accent hues.
- OKLCH is designed around perceptual lightness, chroma and hue, making it a better tool for keeping a multi-hue palette visually coherent than raw RGB/HSL adjustments ([MDN colour values](https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Colors/Color_values)).
- Material's role-based approach separates an accent surface from the colour placed on that surface ([Material 3 colour system](https://m3.material.io/styles/color/the-color-system)). The card system now follows the same principle instead of reusing one hex value for every job.

## Palette decision

The existing hue selection was already strong: it covers neutral, warm, natural, cool and expressive brand directions without near-duplicates. The issue was not missing hues; it was using a bright accent as if it were automatically readable everywhere. We kept the 12 well-spaced presets and fixed their roles across all card templates.

| Mood | Swatch | Hex | Mood | Swatch | Hex |
|---|---|---|---|---|---|
| Neutral | Ink | `#1f2937` | Clear/calm | Teal | `#077d73` |
| Bold/editorial | Ruby | `#b83255` | Open/technical | Sky | `#0275a3` |
| Energetic | Rust | `#b93917` | Trusted | Blue | `#2966cc` |
| Crafted/premium | Bronze | `#9e5701` | Creative | Violet | `#6556c8` |
| Grounded | Olive | `#886602` | Expressive | Orchid | `#a43c92` |
| Natural/growth | Emerald | `#078053` | Bright/youthful | Lime | `#abd64d` |

Eleven deep colours share approximately the same OKLCH lightness (`L ≈ 0.53`) and take white text. Lime is intentionally bright and takes dark text. Ink is the neutral. Non-neutral deep hues are at least 18° apart, so the picker does not contain cosmetic duplicates.

## Role system

One chosen hex now produces four implementation roles:

| Role | Used for | Rule |
|---|---|---|
| `accent` | Button and icon fills, tints, decorative colour | Preserve the exact selected colour |
| `onAccent` | Text/icons placed on the accent | Choose white, dark ink, or black by measured contrast; minimum 4.5:1 |
| `accentOnLight` | Accent-coloured text, borders and focus details on pale cards | Adjust only OKLCH lightness until contrast is at least 4.5:1 |
| `accentOnDark` | The same elements on dark cards | Adjust only OKLCH lightness until contrast is at least 4.5:1 |

Gradients receive a nearby lightness-adjusted stop that stays readable with the same `onAccent` colour. This fixes the previous Lime/Amber failure without changing the user's selected hue or flattening every card into a dark accent.

“Match my photo” keeps the prominent photo hue but normalises it into the preset lightness band. If browser cross-origin rules prevent reading the photo, the UI falls back to the curated swatches.

## Implementation coverage

- Shared card shell and sticky action dock
- Minimal, Banner and other class-based templates
- Identity, Connection, Showpiece and Classic template families
- Light and dark card surfaces
- Event, product and creator widgets
- Exchange-details primary action
- Accent picker selection is not communicated by hue alone

Automated coverage in `tests/accent.test.ts` checks preset validity, hue spacing, lightness consistency, button text, arbitrary custom colours, light/dark surface variants, safe gradient stops and photo-derived accents.

## Deliberate limits

- Accent colour is decorative/branding, never a status or data category. We do not try to make the 12 hues mutually distinguishable under every colour-vision condition; selection remains clear through shape, ring, text and semantics.
- Photo matching depends on the image host allowing browser pixel access. Failure is handled and does not block choosing a colour.
