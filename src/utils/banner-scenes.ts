// Background scenes for banners and virtual meeting backgrounds. Every scene is drawn in code from three colours, so it
// always matches the chosen palette, needs no image files, and stays sharp at any size. Scenes keep the middle of the frame
// calm because the person sits in front of it.

export type Palette = [bg: string, secondary: string, accent: string];

export interface SceneDefinition { id: string; label: string; hint: string }

export const SCENES: SceneDefinition[] = [
  { id: 'circles', label: 'Classic', hint: 'Soft circles and an accent bar' },
  { id: 'spotlight', label: 'Spotlight', hint: 'A soft pool of light behind you' },
  { id: 'mesh', label: 'Gradient', hint: 'Blended colour clouds' },
  { id: 'studio', label: 'Studio', hint: 'Curved wall and floor' },
  { id: 'office', label: 'Office', hint: 'Window, plant and shelf' },
  { id: 'bookshelf', label: 'Bookshelf', hint: 'Shelves down both sides' },
  { id: 'skyline', label: 'Skyline', hint: 'City at dusk' },
  { id: 'stage', label: 'Stage', hint: 'Curtains and a light cone' },
  { id: 'waves', label: 'Waves', hint: 'Layered curves at the bottom' },
  { id: 'grid', label: 'Grid', hint: 'Fine dots, very calm' },
];
export const SCENE_IDS = SCENES.map(scene => scene.id);

const HEX = /^#[0-9a-f]{6}$/i;
const num = (value: number) => Math.round(value * 10) / 10;

// ── colour helpers (kept local so this file has no dependencies) ──────────────────────────────
function toRgb(hex: string): [number, number, number] {
  const value = HEX.test(hex) ? hex : '#000000';
  return [parseInt(value.slice(1, 3), 16), parseInt(value.slice(3, 5), 16), parseInt(value.slice(5, 7), 16)];
}
const toHex = (r: number, g: number, b: number) => '#' + [r, g, b].map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
export function mix(a: string, b: string, t: number): string {
  const [ar, ag, ab] = toRgb(a), [br, bg, bb] = toRgb(b);
  return toHex(ar + (br - ar) * t, ag + (bg - ag) * t, ab + (bb - ab) * t);
}
function luminance(hex: string) {
  const [r, g, b] = toRgb(hex).map(v => { const c = v / 255; return c <= .03928 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4; });
  return .2126 * r + .7152 * g + .0722 * b;
}
export function contrast(a: string, b: string) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + .05) / (lo + .05);
}
function hslToHex(h: number, s: number, l: number) {
  const k = (n: number) => (n + h / 30) % 12, a = s * Math.min(l, 1 - l);
  const f = (n: number) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return toHex(f(0) * 255, f(8) * 255, f(4) * 255);
}
function hue(hex: string): [number, number] {
  const [r, g, b] = toRgb(hex).map(v => v / 255);
  const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
  if (d === 0) return [0, 0];
  const h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  const l = (max + min) / 2;
  return [((h * 60) + 360) % 360, d / (1 - Math.abs(2 * l - 1))];
}

/** A dark, readable three-colour palette built from any brand colour. White text on the background always passes 4.5:1. */
export function brandPalette(brand: string): Palette {
  const [h, s] = hue(HEX.test(brand) ? brand : '#3b5bdb');
  const sat = Math.max(.25, Math.min(.65, s));
  const bg = hslToHex(h, sat * .8, .15);
  const secondary = hslToHex(h, sat * .7, .25);
  let accentL = .78, accent = hslToHex(h, Math.min(.85, sat + .15), accentL);
  while (contrast(accent, bg) < 4.5 && accentL < .96) { accentL += .03; accent = hslToHex(h, Math.min(.85, sat + .15), accentL); }
  return [bg, secondary, accent];
}

// A tiny deterministic generator so a scene always looks the same for the same size.
function seeded(seed: number) {
  let state = (seed >>> 0) || 1;
  return () => { state = (Math.imul(state, 1664525) + 1013904223) >>> 0; return state / 4294967296; };
}

const stop = (offset: number, color: string, opacity = 1) => `<stop offset="${offset}" stop-color="${color}" stop-opacity="${opacity}"/>`;

type SceneFn = (w: number, h: number, p: Palette, side: 'left' | 'right') => string;

const scenes: Record<string, SceneFn> = {
  circles(w, h, [bg, secondary, accent], side) {
    const x = w * (side === 'right' ? .1 : .9);
    return `<rect width="100%" height="100%" fill="${bg}"/><circle cx="${x}" cy="${h * .9}" r="${h * .85}" fill="${secondary}"/><circle cx="${x}" cy="${h * .9}" r="${h * .62}" fill="none" stroke="${accent}" stroke-opacity=".16" stroke-width="2"/><rect y="${h - 14}" width="${w}" height="14" fill="${accent}"/>`;
  },

  spotlight(w, h, [bg, secondary, accent]) {
    return `<defs><radialGradient id="sc-spot" cx=".5" cy=".42" r=".62">${stop(0, secondary)}${stop(.55, mix(secondary, bg, .6))}${stop(1, bg)}</radialGradient></defs>` +
      `<rect width="100%" height="100%" fill="url(#sc-spot)"/><rect y="${h - 10}" width="${w}" height="10" fill="${accent}" opacity=".85"/>`;
  },

  mesh(w, h, [bg, secondary, accent]) {
    const blob = (id: string, cx: number, cy: number, r: number, color: string, o: number) =>
      `<radialGradient id="${id}" cx="${cx}" cy="${cy}" r="${r}">${stop(0, color, o)}${stop(1, color, 0)}</radialGradient>`;
    return `<defs>${blob('sc-m1', .12, .15, .55, accent, .42)}${blob('sc-m2', .9, .85, .6, secondary, 1)}${blob('sc-m3', .85, .1, .45, accent, .22)}${blob('sc-m4', .1, .95, .5, secondary, .9)}</defs>` +
      `<rect width="100%" height="100%" fill="${bg}"/><rect width="100%" height="100%" fill="url(#sc-m2)"/><rect width="100%" height="100%" fill="url(#sc-m4)"/><rect width="100%" height="100%" fill="url(#sc-m1)"/><rect width="100%" height="100%" fill="url(#sc-m3)"/>`;
  },

  studio(w, h, [bg, secondary, accent]) {
    const floor = h * .78;
    return `<defs><linearGradient id="sc-wall" x1="0" y1="0" x2="0" y2="1">${stop(0, mix(bg, secondary, .35))}${stop(1, secondary)}</linearGradient>` +
      `<radialGradient id="sc-glow" cx=".5" cy=".4" r=".55">${stop(0, '#ffffff', .1)}${stop(1, '#ffffff', 0)}</radialGradient></defs>` +
      `<rect width="100%" height="100%" fill="url(#sc-wall)"/><rect width="100%" height="100%" fill="url(#sc-glow)"/>` +
      `<rect y="${floor}" width="${w}" height="${h - floor}" fill="${bg}"/><rect y="${floor}" width="${w}" height="3" fill="${accent}" opacity=".7"/>` +
      `<ellipse cx="${w / 2}" cy="${floor + (h - floor) * .5}" rx="${w * .34}" ry="${(h - floor) * .28}" fill="#000000" opacity=".22"/>`;
  },

  office(w, h, [bg, secondary, accent], side) {
    // Furniture goes on the side away from the details panel, so nothing is hidden behind it.
    const away = side === 'right' ? 'left' : 'right';
    const rx = (frac: number, width: number) => num((away === 'left' ? frac : 1 - frac - width) * w);
    const win = { x: Number(rx(.05, .15)), y: h * .14, w: w * .15, h: h * .5 };
    const panes = [0, 1].flatMap(col => [0, 1].map(row => `<rect x="${num(win.x + col * (win.w / 2) + 4)}" y="${num(win.y + row * (win.h / 2) + 4)}" width="${num(win.w / 2 - 8)}" height="${num(win.h / 2 - 8)}" fill="${accent}" opacity=".16"/>`)).join('');
    const potX = Number(rx(.185, .05)), cx = potX + w * .025;
    const pot = `<rect x="${potX}" y="${num(h * .84)}" width="${num(w * .05)}" height="${num(h * .12)}" rx="6" fill="${secondary}"/>`;
    const leaves = [[-.02, -.14, -28], [0, -.2, 0], [.02, -.14, 28], [-.012, -.08, -50], [.014, -.07, 50]].map(([dx, dy, rot]) => {
      const lx = num(cx + w * dx), ly = num(h * (.84 + dy));
      return `<ellipse cx="${lx}" cy="${ly}" rx="${num(w * .012)}" ry="${num(h * .09)}" fill="${mix(accent, bg, .45)}" opacity=".85" transform="rotate(${rot} ${lx} ${ly})"/>`;
    }).join('');
    return `<rect width="100%" height="100%" fill="${mix(bg, secondary, .55)}"/><rect y="${h * .86}" width="${w}" height="${h * .14}" fill="${bg}"/>` +
      `<rect x="${win.x}" y="${win.y}" width="${win.w}" height="${win.h}" rx="6" fill="${accent}" opacity=".1"/><rect x="${win.x}" y="${win.y}" width="${win.w}" height="${win.h}" rx="6" fill="none" stroke="${accent}" stroke-opacity=".5" stroke-width="3"/>${panes}` +
      `${pot}${leaves}`;
  },

  bookshelf(w, h, [bg, secondary, accent], side) {
    const rand = seeded(w * 31 + h);
    const colors = [accent, mix(accent, secondary, .5), secondary, mix(accent, '#ffffff', .25), mix(secondary, bg, .4)];
    const shelves = (x0: number, width: number) => {
      let out = '';
      const rows = 4, rowH = h / rows;
      for (let r = 0; r < rows; r++) {
        const base = (r + 1) * rowH - 8;
        let x = x0;
        while (x < x0 + width - 14) {
          const bw = 14 + rand() * 18, bh = rowH * (.5 + rand() * .38);
          if (x + bw > x0 + width) break;
          out += `<rect x="${num(x)}" y="${num(base - bh)}" width="${num(bw)}" height="${num(bh)}" rx="2" fill="${colors[Math.floor(rand() * colors.length)]}" opacity="${num(.42 + rand() * .3)}"/>`;
          x += bw + 2;
        }
        out += `<rect x="${x0}" y="${num(base)}" width="${width}" height="8" fill="${accent}" opacity=".45"/>`;
      }
      return out;
    };
    // One tall run of shelves on the side away from the details panel.
    const band = w * .22;
    return `<rect width="100%" height="100%" fill="${bg}"/>${shelves(side === 'right' ? 0 : w - band, band)}`;
  },

  skyline(w, h, [bg, secondary, accent]) {
    const rand = seeded(w * 17 + h * 3);
    const ground = h * .9;
    let towers = '';
    for (let x = 0; x < w;) {
      const centre = x > w * .3 && x < w * .7;   // behind the person: low towers and no lit windows
      const tw = w * (.03 + rand() * .045), th = h * (.12 + rand() * .3) * (centre ? .3 : 1);
      towers += `<rect x="${num(x)}" y="${num(ground - th)}" width="${num(tw)}" height="${num(th)}" fill="${mix(bg, secondary, .4 + rand() * .3)}"/>`;
      for (let wy = ground - th + 12; wy < ground - 14; wy += 22) for (let wx = x + 8; wx < x + tw - 10; wx += 16)
        if (!centre && rand() > .62) towers += `<rect x="${num(wx)}" y="${num(wy)}" width="6" height="9" fill="${accent}" opacity="${num(.3 + rand() * .45)}"/>`;
      x += tw + 2;
    }
    return `<defs><linearGradient id="sc-sky" x1="0" y1="0" x2="0" y2="1">${stop(0, bg)}${stop(1, mix(secondary, accent, .25))}</linearGradient></defs>` +
      `<rect width="100%" height="100%" fill="url(#sc-sky)"/>${towers}<rect y="${ground}" width="${w}" height="${h - ground}" fill="${bg}"/><rect y="${ground}" width="${w}" height="3" fill="${accent}" opacity=".6"/>`;
  },

  stage(w, h, [bg, secondary, accent]) {
    const fold = (x0: number, width: number, flip: boolean) => {
      let out = '';
      const n = 6;
      for (let i = 0; i < n; i++) out += `<rect x="${num(x0 + (width / n) * i)}" y="0" width="${num(width / n)}" height="${h}" fill="${i % 2 ? secondary : mix(secondary, bg, .5)}" opacity="${num(flip ? .95 - i * .04 : .75 + i * .04)}"/>`;
      return out;
    };
    return `<defs><linearGradient id="sc-cone" x1="0" y1="0" x2="0" y2="1">${stop(0, accent, .28)}${stop(1, accent, 0)}</linearGradient></defs>` +
      `<rect width="100%" height="100%" fill="${bg}"/><polygon points="${w * .42},0 ${w * .58},0 ${w * .74},${h} ${w * .26},${h}" fill="url(#sc-cone)"/>` +
      `${fold(0, w * .18, false)}${fold(w * .82, w * .18, true)}<rect y="${h * .92}" width="${w}" height="${h * .08}" fill="${mix(bg, '#000000', .35)}"/><rect y="${h * .92}" width="${w}" height="3" fill="${accent}" opacity=".7"/>`;
  },

  waves(w, h, [bg, secondary, accent]) {
    const wave = (base: number, amp: number, phase: number, color: string, opacity: number) => {
      const pts: string[] = [];
      for (let x = 0; x <= w; x += w / 24) pts.push(`${num(x)},${num(h * base + Math.sin(x / w * Math.PI * 2 + phase) * h * amp)}`);
      return `<polygon points="0,${h} ${pts.join(' ')} ${w},${h}" fill="${color}" opacity="${opacity}"/>`;
    };
    return `<rect width="100%" height="100%" fill="${bg}"/>${wave(.8, .035, 0, secondary, .9)}${wave(.86, .03, 1.7, mix(secondary, accent, .35), .8)}${wave(.92, .025, 3.1, accent, .55)}`;
  },

  grid(w, h, [bg, secondary, accent]) {
    const step = Math.max(28, Math.round(w / 48));
    return `<defs><pattern id="sc-dots" width="${step}" height="${step}" patternUnits="userSpaceOnUse"><circle cx="${step / 2}" cy="${step / 2}" r="1.6" fill="${accent}" opacity=".35"/></pattern>` +
      `<radialGradient id="sc-fade" cx=".5" cy=".5" r=".7">${stop(0, bg, 1)}${stop(1, secondary, .0)}</radialGradient></defs>` +
      `<rect width="100%" height="100%" fill="${bg}"/><rect width="100%" height="100%" fill="url(#sc-dots)"/><rect width="100%" height="100%" fill="url(#sc-fade)" opacity=".75"/><rect y="${h - 10}" width="${w}" height="10" fill="${accent}" opacity=".85"/>`;
  },
};

/** The drawn background for a scene. Unknown scene ids fall back to the classic look. */
export function sceneSvg(scene: string, width: number, height: number, palette: Palette, side: 'left' | 'right' = 'right'): string {
  const draw = scenes[scene] ?? scenes.circles;
  return draw(Math.max(1, width), Math.max(1, height), palette, side);
}

// ── safe areas: where the person (or a profile photo) will be, so nothing important is drawn there ──────────────
export interface SafeZone { x: number; y: number; w: number; h: number; label: string }

/** Zones as fractions of the frame (0 to 1). Used for the on-screen guide, never exported into the image. */
export function safeZones(kind: 'meeting' | 'linkedin' | 'twitter', side: 'left' | 'right' = 'right'): SafeZone[] {
  if (kind === 'meeting') {
    const personX = side === 'right' ? .2 : .32;
    return [{ x: personX, y: .08, w: .48, h: .92, label: 'You sit here' }];
  }
  if (kind === 'linkedin') return [{ x: .02, y: .3, w: .24, h: .7, label: 'Profile photo covers this' }];
  return [{ x: .02, y: .4, w: .22, h: .6, label: 'Profile photo covers this' }, { x: 0, y: 0, w: 1, h: .12, label: 'May be cropped on phones' }];
}
