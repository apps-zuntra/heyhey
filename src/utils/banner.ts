import { escapeHtml as e } from './presentation';
export interface BannerOptions { width: number; height: number; name: string; role: string; brand: string; url: string; preset: string; qr: string; showRole: boolean; showLogo: boolean; showUrl: boolean; showQrCode: boolean }
export function bannerSvg(o: BannerOptions) {
  const palettes: Record<string, string[]> = {slate:['#152d27','#24483b','#d8f3a8'], studio:['#14283f','#26445c','#b8d9f4'], amber:['#432c25','#765244','#f9d9ae'], clean:['#f2f0e9','#e6e5db','#273e32'], indigo:['#26243f','#464065','#dfd1ff']};
  const [bg, secondary, accent] = palettes[o.preset] || palettes.slate;
  const fg = o.preset === 'clean' ? '#1c3027' : '#ffffff';
  const meeting = o.height > 600;
  // Leave the center clear for the speaker and the lower left clear for social avatars.
  const x = meeting ? 105 : Math.round(o.width * .29);
  const top = meeting ? 115 : 65;
  const nameY = meeting ? 270 : 160;
  const maxText = o.width - x - (o.showQrCode ? o.height * .57 : 90);
  const fit = (text: string, size: number) => Math.min(size, maxText / Math.max(text.length * .58, 1));
  const qrSize = meeting ? 230 : Math.round(o.height * .45);
  const qx = o.width - qrSize - 75;
  const qy = meeting ? 95 : (o.height - qrSize) / 2 - 10;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${o.width}" height="${o.height}" viewBox="0 0 ${o.width} ${o.height}"><rect width="100%" height="100%" fill="${bg}"/><circle cx="${o.width*.12}" cy="${o.height*.85}" r="${o.height*.9}" fill="${secondary}"/><circle cx="${o.width*.12}" cy="${o.height*.85}" r="${o.height*.65}" fill="none" stroke="${accent}" stroke-opacity=".16" stroke-width="2"/><path d="M0 ${o.height-18}H${o.width}" stroke="${accent}" stroke-width="36"/><g font-family="Arial,Helvetica,sans-serif" fill="${fg}">${o.showLogo ? `<text x="${x}" y="${top}" font-size="${fit(o.brand, meeting ? 27 : 20)}" letter-spacing="3">${e(o.brand.toUpperCase())}</text>` : ''}<text x="${x}" y="${nameY}" font-size="${fit(o.name, meeting ? 72 : 53)}" font-weight="700" letter-spacing="-2">${e(o.name)}</text>${o.showRole ? `<text x="${x}" y="${nameY+49}" font-size="${fit(o.role, 27)}" opacity=".8">${e(o.role)}</text>` : ''}${o.showUrl ? `<text x="${x}" y="${nameY+99}" font-size="${fit(o.url, 20)}" fill="${accent}">${e(o.url.replace(/^https?:\/\//,''))}</text>` : ''}${o.showQrCode && o.qr ? `<rect x="${qx-14}" y="${qy-14}" width="${qrSize+28}" height="${qrSize+28}" rx="16" fill="white"/><image href="${e(o.qr)}" x="${qx}" y="${qy}" width="${qrSize}" height="${qrSize}"/><text x="${qx+qrSize/2}" y="${qy+qrSize+47}" text-anchor="middle" font-size="16" letter-spacing="2">LET’S CONNECT</text>` : ''}</g></svg>`;
}
