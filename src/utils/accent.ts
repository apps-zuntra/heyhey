/** One accent colour per card. Swatches are curated so text on top of them stays readable. */
export const ACCENT_SWATCHES = [
  { name: 'Ink', value: '#1f2937' },
  { name: 'Royal blue', value: '#2563eb' },
  { name: 'Teal', value: '#0f766e' },
  { name: 'Forest', value: '#285445' },
  { name: 'Lime', value: '#a3c928' },
  { name: 'Amber', value: '#d97706' },
  { name: 'Coral', value: '#e2553f' },
  { name: 'Rose', value: '#be185d' },
  { name: 'Violet', value: '#6d4fd6' },
] as const;

const HEX = /^#[0-9a-f]{6}$/i;

/** Returns a safe 6-digit hex colour, or an empty string when the value is missing or invalid. */
export function normalizeAccent(value?: string | null): string {
  const v = (value ?? '').trim();
  return HEX.test(v) ? v.toLowerCase() : '';
}

/** Readable text colour (white or dark) for content placed on an accent background. */
export function accentInk(hex: string): string {
  const v = normalizeAccent(hex);
  if (!v) return '#ffffff';
  const [r, g, b] = [1, 3, 5].map(i => Number.parseInt(v.slice(i, i + 2), 16));
  return (r * 299 + g * 587 + b * 114) / 1000 > 155 ? '#14221b' : '#ffffff';
}
