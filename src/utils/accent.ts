/** One accent colour per card.
 *  Curated in OKLCH: eleven deep colours share one lightness (L 0.53) so white button text always clears 4.5:1 and they
 *  read as one family; hues are spread around the wheel; Lime is the one light accent and takes dark text. */
export const ACCENT_SWATCHES = [
  { name: 'Ink', value: '#1f2937' },
  { name: 'Ruby', value: '#b83255' },
  { name: 'Rust', value: '#b93917' },
  { name: 'Bronze', value: '#9e5701' },
  { name: 'Olive', value: '#886602' },
  { name: 'Emerald', value: '#078053' },
  { name: 'Teal', value: '#077d73' },
  { name: 'Sky', value: '#0275a3' },
  { name: 'Blue', value: '#2966cc' },
  { name: 'Violet', value: '#6556c8' },
  { name: 'Orchid', value: '#a43c92' },
  { name: 'Lime', value: '#abd64d' },
] as const;

const HEX = /^#[0-9a-f]{6}$/i;

/** Returns a safe 6-digit hex colour, or an empty string when the value is missing or invalid. */
export function normalizeAccent(value?: string | null): string {
  const v = (value ?? '').trim();
  return HEX.test(v) ? v.toLowerCase() : '';
}

function relativeLuminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map(i => {
    const c = Number.parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Contrast ratio between two hex colours (WCAG 2). */
export function contrastRatio(a: string, b: string): number {
  const [hi, lo] = [relativeLuminance(a), relativeLuminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

/** White or dark text for content on an accent colour, with a guaranteed WCAG AA fallback. */
export function accentInk(hex: string): string {
  const v = normalizeAccent(hex);
  if (!v) return '#ffffff';
  const preferred = contrastRatio('#ffffff', v) >= contrastRatio('#14221b', v) ? '#ffffff' : '#14221b';
  return contrastRatio(preferred, v) >= 4.5 ? preferred : '#000000';
}

/**
 * Keeps an accent's hue but adjusts its perceptual lightness when it is used as
 * text, an icon, a border, or a focus ring on a known surface. Accent fills
 * should continue to use the original colour with accentInk().
 */
export function accentOnSurface(hex: string, surface = '#ffffff', minimumContrast = 4.5): string {
  const accent = normalizeAccent(hex);
  const background = normalizeAccent(surface);
  if (!accent || !background) return accent || '#1f2937';
  if (contrastRatio(accent, background) >= minimumContrast) return accent;

  const [lightness, chroma, hue] = hexToOklch(accent);
  const direction = relativeLuminance(background) > 0.45 ? -1 : 1;
  for (let step = 1; step <= 75; step++) {
    const nextLightness = Math.max(0.16, Math.min(0.94, lightness + direction * step * 0.01));
    const candidate = oklchToHex(nextLightness, chroma, hue);
    if (contrastRatio(candidate, background) >= minimumContrast) return candidate;
    if (nextLightness === 0.16 || nextLightness === 0.94) break;
  }

  return accentInk(background);
}

/** A nearby gradient stop that remains readable with the same on-accent ink. */
export function accentShade(hex: string): string {
  const accent = normalizeAccent(hex);
  if (!accent) return '#1f2937';
  const ink = accentInk(accent);
  const [lightness, chroma, hue] = hexToOklch(accent);
  const direction = ink === '#ffffff' ? -1 : 1;
  for (const delta of [0.1, 0.08, 0.06, 0.04]) {
    const candidate = oklchToHex(Math.max(0.18, Math.min(0.94, lightness + direction * delta)), chroma, hue);
    if (contrastRatio(ink, candidate) >= 4.5) return candidate;
  }
  return accent;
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
  return toAccentBand(hslToHex(best.h / best.weight, Math.min(0.75, Math.max(0.35, best.s / best.weight)), 0.5));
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

// ── OKLCH: keeps photo-derived accents in the same lightness band as the swatches ──
const toLinear = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const toSrgb = (c: number) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);

export function hexToOklch(hex: string): [number, number, number] {
  const [r, g, b] = [1, 3, 5].map(i => toLinear(Number.parseInt(hex.slice(i, i + 2), 16) / 255));
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
  const a = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const bb = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return [L, Math.hypot(a, bb), ((Math.atan2(bb, a) * 180) / Math.PI + 360) % 360];
}

/** Strongest colour at this lightness and hue that still fits the screen's colour range (chroma is reduced until it fits). */
export function oklchToHex(L: number, C: number, H: number): string {
  for (let c = C; c >= 0; c -= 0.002) {
    const a = c * Math.cos((H * Math.PI) / 180), b = c * Math.sin((H * Math.PI) / 180);
    const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
    const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
    const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
    const rgb = [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s];
    if (rgb.every(v => v >= -1e-4 && v <= 1 + 1e-4)) return `#${rgb.map(v => Math.round(Math.max(0, Math.min(1, toSrgb(v))) * 255).toString(16).padStart(2, '0')).join('')}`;
  }
  return '#1f2937';
}

/** The photo's dominant hue, set to the swatches' lightness so button text is always readable. */
export function toAccentBand(hex: string): string {
  const [, C, H] = hexToOklch(hex);
  return oklchToHex(0.53, Math.min(0.16, Math.max(0.08, C)), H);
}
