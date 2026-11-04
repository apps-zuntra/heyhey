import { escapeHtml as e } from './presentation';
import { brandPalette, sceneSvg, type Palette } from './banner-scenes';

export type BannerQrSize = 'small' | 'medium' | 'large';
export type BannerSide = 'left' | 'right';

export interface BannerOptions {
  width: number;
  height: number;
  preset: string;
  /** Heading of the details panel, usually the person's name. */
  heading: string;
  /** Up to four short lines under the heading (title, company, link ...). Empty lines are dropped. */
  lines: string[];
  /** Small caption under the QR code. */
  scanLabel?: string;
  /** PNG data URL of the QR code. */
  qr: string;
  showQrCode: boolean;
  qrSize?: BannerQrSize;
  side?: BannerSide;
  /** Optional logo (data URL) placed in the centre of the QR code. */
  logo?: string;
  /** Optional background photo as a data URL. Only data: images are used, because the SVG is rasterised offline. */
  photo?: string;
  /** Background scene drawn in code (see banner-scenes). Defaults to the classic circles. */
  scene?: string;
  /** Used when preset is 'brand': a dark, readable palette is built from this colour. */
  brandColor?: string;
}

export const MAX_BANNER_LINES = 4;
const PALETTES: Record<string, Palette> = {
  slate: ['#152d27', '#24483b', '#d8f3a8'],
  studio: ['#14283f', '#26445c', '#b8d9f4'],
  amber: ['#432c25', '#765244', '#f9d9ae'],
  clean: ['#f2f0e9', '#e6e5db', '#273e32'],
  indigo: ['#26243f', '#464065', '#dfd1ff'],
};
export const BANNER_PRESET_IDS = [...Object.keys(PALETTES), 'brand'];

const INK = '#14251c';
const QR_SIZES: Record<BannerQrSize, number> = { small: 150, medium: 200, large: 260 };
const safeDataImage = (value?: string) => (value && /^data:image\/(png|jpe?g|webp);base64,[a-z0-9+/=]+$/i.test(value) ? value : '');

/** Shrinks text to fit a width, then truncates with an ellipsis if it still cannot fit. */
function fitText(text: string, size: number, maxWidth: number, minSize = size * .62) {
  const width = (value: string, px: number) => value.length * px * .56;
  let px = size;
  while (px > minSize && width(text, px) > maxWidth) px -= 1;
  let out = text;
  while (out.length > 3 && width(out, px) > maxWidth) out = out.slice(0, -2);
  return { text: out === text ? text : `${out.trimEnd()}…`, size: px };
}

/** The details panel: QR code, heading and up to four lines. White so it reads on any background or photo. */
function detailsPanel(o: BannerOptions, x: number, y: number, w: number) {
  const qrSize = QR_SIZES[o.qrSize || 'medium'];
  const pad = 36;
  const inner = w - pad * 2;
  const lines = o.lines.map((line) => line.trim()).filter(Boolean).slice(0, MAX_BANNER_LINES);
  const heading = fitText(o.heading.trim(), 44, inner, 28);
  const label = (o.scanLabel ?? 'Scan to save my card').trim();
  let cy = y + pad;
  let body = '';
  if (o.showQrCode && o.qr) {
    const qx = x + (w - qrSize) / 2;
    body += `<image href="${e(o.qr)}" x="${qx}" y="${cy}" width="${qrSize}" height="${qrSize}"/>`;
    const logo = safeDataImage(o.logo);
    if (logo) {
      const box = Math.round(qrSize * .22);
      const lx = qx + (qrSize - box) / 2;
      const ly = cy + (qrSize - box) / 2;
      body += `<rect x="${lx - 5}" y="${ly - 5}" width="${box + 10}" height="${box + 10}" rx="10" fill="#fff"/><image href="${logo}" x="${lx}" y="${ly}" width="${box}" height="${box}" preserveAspectRatio="xMidYMid meet"/>`;
    }
    cy += qrSize + 8;
    if (label) {
      const l = fitText(label.toUpperCase(), 17, inner, 12);
      body += `<text x="${x + w / 2}" y="${cy + 22}" text-anchor="middle" font-size="${l.size}" font-weight="700" letter-spacing="2.4" fill="${INK}" opacity=".7">${e(l.text)}</text>`;
      cy += 44;
    } else cy += 16;
  }
  if (heading.text) {
    cy += 34;
    body += `<text x="${x + w / 2}" y="${cy}" text-anchor="middle" font-size="${heading.size}" font-weight="700" letter-spacing="-1" fill="${INK}">${e(heading.text)}</text>`;
    cy += 6;
  }
  lines.forEach((line, i) => {
    const l = fitText(line, 26, inner, 17);
    cy += 36;
    body += `<text x="${x + w / 2}" y="${cy}" text-anchor="middle" font-size="${l.size}" fill="${INK}" opacity="${i === 0 ? .86 : .66}">${e(l.text)}</text>`;
  });
  const h = cy - y + pad;
  return {
    h,
    svg: `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="30" fill="#fff" fill-opacity=".97"/>${body}`,
  };
}

export function bannerSvg(o: BannerOptions) {
  const palette: Palette = o.preset === 'brand' ? brandPalette(o.brandColor || '') : PALETTES[o.preset] || PALETTES.slate;
  const [, , accent] = palette;
  const photo = safeDataImage(o.photo);
  const meeting = o.height > 600;
  const side = o.side === 'left' ? 'left' : 'right';
  const background = photo
    ? `<image href="${photo}" x="0" y="0" width="${o.width}" height="${o.height}" preserveAspectRatio="xMidYMid slice"/>`
    : sceneSvg(o.scene || 'circles', o.width, o.height, palette, side);

  let content = '';
  if (meeting) {
    // The speaker sits in the middle of the frame, so the panel lives in a side band.
    const w = 480;
    const margin = 90;
    const px = side === 'right' ? o.width - w - margin : margin;
    const probe = detailsPanel(o, px, 0, w);
    const y = Math.max(60, Math.round((o.height - probe.h) / 2) + 20);
    content = detailsPanel(o, px, y, w).svg;
  } else {
    // Wide headers: heading and lines on the left (clear of the profile photo), QR tile on the right.
    const tile = Math.round(o.height * .74);
    const tx = o.width - tile - 70;
    const ty = Math.round((o.height - tile) / 2);
    const lines = o.lines.map((line) => line.trim()).filter(Boolean).slice(0, 2);
    const tx0 = Math.round(o.width * .29);
    const maxText = tx - tx0 - 50;
    const heading = fitText(o.heading.trim(), Math.round(o.height * .2), maxText, 28);
    const fg = o.preset === 'clean' && !photo ? INK : '#ffffff';
    const blockH = heading.size * .75 + lines.length * 46;
    const baseY = Math.round((o.height - blockH) / 2 + heading.size * .75);
    content = `${photo ? `<rect width="${o.width}" height="${o.height}" fill="#000" fill-opacity=".42"/>` : ''}<text x="${tx0}" y="${baseY}" font-size="${heading.size}" font-weight="700" letter-spacing="-1.5" fill="${fg}">${e(heading.text)}</text>${lines.map((line, i) => { const l = fitText(line, Math.round(o.height * .095), maxText, 14); return `<text x="${tx0}" y="${baseY + 50 + i * 44}" font-size="${l.size}" fill="${i === 0 ? fg : accent}" opacity="${i === 0 ? .85 : 1}">${e(l.text)}</text>`; }).join('')}`;
    if (o.showQrCode && o.qr) {
      const logo = safeDataImage(o.logo);
      const box = Math.round(tile * .22);
      content += `<rect x="${tx}" y="${ty}" width="${tile}" height="${tile}" rx="${Math.round(tile * .08)}" fill="#fff"/><image href="${e(o.qr)}" x="${tx + tile * .06}" y="${ty + tile * .06}" width="${tile * .88}" height="${tile * .88}"/>${logo ? `<rect x="${tx + (tile - box) / 2 - 4}" y="${ty + (tile - box) / 2 - 4}" width="${box + 8}" height="${box + 8}" rx="8" fill="#fff"/><image href="${logo}" x="${tx + (tile - box) / 2}" y="${ty + (tile - box) / 2}" width="${box}" height="${box}"/>` : ''}`;
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${o.width}" height="${o.height}" viewBox="0 0 ${o.width} ${o.height}">${background}<g font-family="Arial,Helvetica,sans-serif">${content}</g></svg>`;
}
