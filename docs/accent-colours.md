# Card accent colours: research and decisions

The accent defines how a card looks (buttons, icons, logo tile, page tint), so it is curated, not arbitrary.

## What we found
- **Blinq** uses one "theme colour" that drives the field icons; free plans pick from a preset carousel, custom colours are
  paid ([help article](https://support.blinq.me/en/articles/68008-adding-an-additional-blinq-digital-business-card)).
  The exact preset list is not public. We deliberately offer custom colours free.
- **WCAG 2** needs 4.5:1 for normal text, so a button's label must clear 4.5:1 against the accent; UI shapes need 3:1.
- **Many brand colours fail with white text.** Our own audit of the old set: Amber 3.2:1 and Coral 3.7:1 failed, because the
  text-colour rule guessed from brightness. Material 3 (HCT) and Tailwind v4 (OKLCH) both define colours by perceptual
  lightness, so a set can share one lightness and one contrast outcome.

## Decisions
1. **Eleven deep colours share one lightness** (OKLCH L 0.53), each the strongest chroma that fits sRGB (capped at 0.17 so
   nothing is neon). All take white text at 5.0:1 or better. Hues are at least 18° apart.
2. **One light accent (Lime)** for brands that want brightness; it takes dark text (9.8:1).
3. **Ink** is the neutral.
4. **Text colour on an accent is chosen by contrast** (white or dark, whichever is higher), not by a brightness guess.
5. **"Match my photo"** keeps the photo's hue but is set to the same lightness band, so it never produces unreadable buttons.

| Swatch | Hex | Swatch | Hex |
|---|---|---|---|
| Ink | #1f2937 | Teal | #077d73 |
| Ruby | #b83255 | Sky | #0275a3 |
| Rust | #b93917 | Blue | #2966cc |
| Bronze | #9e5701 | Violet | #6556c8 |
| Olive | #886602 | Orchid | #a43c92 |
| Emerald | #078053 | Lime (light) | #abd64d |

Enforced by `tests/accent.test.ts` (contrast, lightness band, hue spacing, photo-derived colours).

## Not done
- Dark-surface variants of each accent are only handled on Classic (accent is lightened in dark mode).
- No colour-blind simulation pass yet.
