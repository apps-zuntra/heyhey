import { accentInk, hslToHex, normalizeAccent, rgbToHsl } from './accent';

/** One tap sets the button and icon colour, the page background and the text colour together. */
export interface CardPalette { accent: string; background: string; ink: string }
export interface NamedPalette extends CardPalette { id: string; name: string }

export const CARD_PALETTES: NamedPalette[] = [
  { id: 'meadow', name: 'Meadow', accent: '#3f7d4e', background: '#f3f7ee', ink: '#17261b' },
  { id: 'ocean', name: 'Ocean', accent: '#1f6fb2', background: '#eef5fb', ink: '#10243a' },
  { id: 'sunset', name: 'Sunset', accent: '#c93f27', background: '#fff3ee', ink: '#3a1812' },
  { id: 'lavender', name: 'Lavender', accent: '#6d4fd6', background: '#f4f1fd', ink: '#231a45' },
  { id: 'rose', name: 'Rose', accent: '#be185d', background: '#fdf1f6', ink: '#3b1024' },
  { id: 'sand', name: 'Sand', accent: '#8a6d1f', background: '#faf5e8', ink: '#2e2410' },
  { id: 'teal', name: 'Lagoon', accent: '#0f766e', background: '#eef8f6', ink: '#0d2b28' },
  { id: 'slate', name: 'Slate', accent: '#334155', background: '#f1f4f7', ink: '#0f172a' },
  { id: 'midnight', name: 'Midnight', accent: '#7fb0ff', background: '#0f1623', ink: '#eef3fb' },
  { id: 'forest-night', name: 'Forest night', accent: '#8fd19e', background: '#0f1a14', ink: '#ecf6ee' },
  { id: 'ember', name: 'Ember', accent: '#ff8a65', background: '#1c1210', ink: '#fbeee9' },
  { id: 'graphite', name: 'Graphite', accent: '#d6f279', background: '#15171a', ink: '#f3f4f6' },
];

/** Accepts a palette only when all three colours are valid 6-digit hex values. */
export function cleanPalette(value: unknown): CardPalette | null {
  if (!value || typeof value !== 'object') return null;
  const { accent, background, ink } = value as Record<string, unknown>;
  const a = normalizeAccent(accent as string), b = normalizeAccent(background as string), i = normalizeAccent(ink as string);
  return a && b && i ? { accent: a, background: b, ink: i } : null;
}

function channels(hex: string): [number, number, number] {
  return [1, 3, 5].map(n => Number.parseInt(hex.slice(n, n + 2), 16)) as [number, number, number];
}
export function luminance(hex: string): number {
  const [r, g, b] = channels(hex).map(v => { const c = v / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
export function contrastRatio(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}
export const isDarkColour = (hex: string) => luminance(hex) < 0.18;

/** Builds a full light palette from one colour (a custom pick, or a colour taken from a photo). */
export function paletteFromAccent(accent: string): CardPalette | null {
  const hex = normalizeAccent(accent);
  if (!hex) return null;
  const [h] = rgbToHsl(...channels(hex));
  return { accent: hex, background: hslToHex(h, 0.45, 0.955), ink: hslToHex(h, 0.4, 0.1) };
}

/** CSS variables for the connection layouts (Connect, Scan & Share). */
export function connectionPaletteVars(p: CardPalette): Record<string, string> {
  const dark = isDarkColour(p.background);
  return {
    '--connection-accent': p.accent,
    '--connection-on-accent': accentInk(p.accent),
    '--connection-surface': p.background,
    '--connection-text': p.ink,
    '--connection-muted': `color-mix(in srgb, ${p.ink} 68%, ${p.background})`,
    '--connection-soft': `color-mix(in srgb, ${p.accent} 14%, ${p.background})`,
    '--connection-border': `color-mix(in srgb, ${p.accent} 26%, ${p.background})`,
    '--connection-card': dark ? `color-mix(in srgb, #ffffff 8%, ${p.background})` : '#ffffff',
  };
}

/** CSS variables for the showpiece layouts (Poster). */
export function showpiecePaletteVars(p: CardPalette): Record<string, string> {
  const dark = isDarkColour(p.background);
  return {
    '--sc-accent': p.accent,
    '--sc-on-accent': accentInk(p.accent),
    '--sc-paper': p.background,
    '--sc-ink': p.ink,
    '--sc-muted': `color-mix(in srgb, ${p.ink} 68%, ${p.background})`,
    '--sc-tint': `color-mix(in srgb, ${p.accent} 13%, ${p.background})`,
    '--sc-card': dark ? `color-mix(in srgb, #ffffff 8%, ${p.background})` : '#ffffff',
  };
}
