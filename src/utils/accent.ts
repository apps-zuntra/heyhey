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

export function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min, s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  const h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h / 6, s, l];
}
export function hslToHex(h: number, s: number, l: number): string {
  const f = (n: number) => { const k = (n + h * 12) % 12; const a = s * Math.min(l, 1 - l); return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))); };
  return `#${[f(0), f(8), f(4)].map(v => v.toString(16).padStart(2, '0')).join('')}`;
}

/** Picks the most prominent colourful hue in a photo and tunes it to a readable mid-tone. Returns '' if the photo cannot be read. */
export function accentFromPixels(data: Uint8ClampedArray): string {
  const buckets = new Map<number, { weight: number; h: number; s: number }>();
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 200) continue;
    const [h, s, l] = rgbToHsl(data[i], data[i + 1], data[i + 2]);
    if (s < 0.18 || l < 0.12 || l > 0.9) continue; // skip greys, near-black and near-white
    const key = Math.round(h * 24) % 24;
    const entry = buckets.get(key) ?? { weight: 0, h: 0, s: 0 };
    const weight = s * (1 - Math.abs(l - 0.5));
    entry.weight += weight; entry.h += h * weight; entry.s += s * weight;
    buckets.set(key, entry);
  }
  let best: { weight: number; h: number; s: number } | undefined;
  for (const entry of buckets.values()) if (!best || entry.weight > best.weight) best = entry;
  if (!best || best.weight === 0) return '';
  return hslToHex(best.h / best.weight, Math.min(0.75, Math.max(0.35, best.s / best.weight)), 0.38);
}

/** Reads a colour from an image URL in the browser. Resolves '' when the image blocks pixel access (cross-origin). */
export function accentFromImage(src: string): Promise<string> {
  return new Promise(resolve => {
    if (!src) return resolve('');
    const image = new Image();
    image.crossOrigin = 'anonymous';
    image.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = 48; canvas.height = 48;
        const context = canvas.getContext('2d', { willReadFrequently: true });
        if (!context) return resolve('');
        context.drawImage(image, 0, 0, 48, 48);
        resolve(accentFromPixels(context.getImageData(0, 0, 48, 48).data));
      } catch { resolve(''); }
    };
    image.onerror = () => resolve('');
    image.src = src;
  });
}
