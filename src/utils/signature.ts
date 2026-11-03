import { Employee, CompanySettings } from '../types';
import {
  escapeHtml as e,
  resolveCardCompanyName,
  safeMailtoUrl,
  safeTelUrl,
  safeWebUrl,
  safeWhatsappUrl,
} from './presentation';
import { contrastRatio, normalizeAccent } from './accent';
import { cleanCustomLinks } from './custom-links';

export type SignatureStyle = 'executive_banner' | 'modern_compact' | 'promo_strip';
export type SignatureSize = 'small' | 'medium' | 'large';
export type SignatureFont = 'Arial' | 'Georgia' | 'Trebuchet MS';
export type SignatureField = 'phone' | 'email' | 'website' | 'location' | 'linkedin' | 'instagram' | 'whatsapp' | 'calendar';

export interface SignatureCampaignBanner {
  imageUrl: string;
  linkUrl?: string;
  altText?: string;
  startDate?: string;
  endDate?: string;
}

export interface SignatureOptions {
  style: SignatureStyle;
  cardUrl: string;
  promo?: { text: string; url: string; color: string };
  campaign?: SignatureCampaignBanner;
  accent?: string;
  font?: SignatureFont;
  size?: SignatureSize;
  visibleFields?: Partial<Record<SignatureField, boolean>>;
  saveLabel?: string;
  /** Show the card's own custom links (e.g. "Book an appointment") as buttons. Defaults to true. */
  showCustomLinks?: boolean;
  /** Public origin that serves /email-icons/*.png. Email clients load icons from here, so use the live site when copying. */
  assetBase?: string;
  /** Local editor previews may use the development server. Exported HTML must leave this false. */
  allowInsecurePreview?: boolean;
  /** Test hook for date-gated campaign rendering. Defaults to the current local date. */
  now?: Date | string;
}

export const SIGNATURE_ICON_PATH = '/email-icons';
type IconName = 'phone' | 'mail' | 'globe' | 'pin' | 'linkedin' | 'instagram' | 'calendar' | 'link' | 'whatsapp';

const validHex = (value?: string) => Boolean(value && /^#[0-9a-f]{6}$/i.test(value));
const TABLE = 'role="presentation" cellpadding="0" cellspacing="0" border="0"';
const TABLE_STYLE = 'border:0;border-collapse:collapse;mso-table-lspace:0;mso-table-rspace:0';

function safeExternalUrl(value: string = '', allowHttp = false) {
  const safe = safeWebUrl(value);
  if (!safe) return '';
  try {
    const protocol = new URL(safe).protocol;
    return protocol === 'https:' || (allowHttp && protocol === 'http:') ? safe : '';
  } catch {
    return '';
  }
}

function safeAssetUrl(value: string = '', base = '', allowHttp = false) {
  const trimmed = value.trim();
  const firstSegment = trimmed.replace(/^\.\//, '').split('/')[0];
  const looksLikeAppAsset = trimmed.startsWith('/') || trimmed.startsWith('./') || (trimmed.includes('/') && !firstSegment.includes('.'));
  if (looksLikeAppAsset) {
    if (!base) return '';
    try { return safeExternalUrl(new URL(trimmed.replace(/^\.\//, '/'), base).href, allowHttp); } catch { return ''; }
  }
  return safeExternalUrl(trimmed, allowHttp);
}

function localDate(value: Date | string | undefined) {
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  const date = value instanceof Date ? value : value ? new Date(value) : new Date();
  if (!Number.isFinite(date.getTime())) return '';
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function isSignatureCampaignActive(campaign?: SignatureCampaignBanner, now?: Date | string) {
  if (!campaign?.imageUrl) return false;
  const today = localDate(now);
  return Boolean(today)
    && (!campaign.startDate || campaign.startDate <= today)
    && (!campaign.endDate || campaign.endDate >= today);
}

/** Icons are real images (white glyph) on a coloured circle: unicode symbols render as emoji or boxes in many email clients. */
function iconImage(base: string, name: IconName, bg: string, size: number) {
  if (!base) return '';
  return `<img src="${e(`${base}${SIGNATURE_ICON_PATH}/${name}.png`)}" width="${size}" height="${size}" alt="" style="display:block;width:${size}px;height:${size}px;border:0;border-radius:50%;background-color:${bg}" />`;
}

function contactRow(base: string, icon: IconName, label: string, href: string, bg: string, fontSize: number) {
  if (!label || !href) return '';
  return `<td width="30" style="padding:4px 8px 4px 0;vertical-align:middle;border:0">${iconImage(base, icon, bg, 22)}</td><td style="padding:4px 14px 4px 0;vertical-align:middle;border:0"><a href="${e(href)}" style="color:#29231f;text-decoration:none;font-size:${fontSize}px">${e(label)}</a></td>`;
}

/** Email-client-safe HTML. Uses tables and inline styles so copy/paste works in major clients. */
export function signatureHtml(employee: Employee, company: CompanySettings, options: SignatureOptions) {
  const chosen = normalizeAccent(options.accent) || normalizeAccent(employee.accent_color) || (validHex(company.primary_color) ? company.primary_color : '#2966cc');
  // White glyphs need a dark enough circle; fall back to ink for light accents such as Lime.
  const accent = contrastRatio('#ffffff', chosen) >= 3 ? chosen : '#1f2937';
  const font = (['Arial', 'Georgia', 'Trebuchet MS'] as const).includes(options.font as SignatureFont)
    ? options.font!
    : 'Arial';
  const size: SignatureSize = ['small', 'medium', 'large'].includes(options.size || '')
    ? options.size!
    : 'medium';
  const metrics = {
    small: { photo: 80, name: 19, text: 12, gap: 16 },
    medium: { photo: 100, name: 22, text: 13, gap: 20 },
    large: { photo: 112, name: 27, text: 13, gap: 24 },
  }[size];
  const compact = options.style === 'modern_compact';
  const allowHttp = options.allowInsecurePreview === true;
  const base = safeExternalUrl(options.assetBase || '', allowHttp).replace(/\/$/, '');
  const photo = safeAssetUrl(employee.profile_photo_url, base, allowHttp);
  const logo = safeAssetUrl(company.logo_url, base, allowHttp);
  const cardUrl = safeExternalUrl(options.cardUrl, allowHttp);
  const visibility = employee.channel_visibility || {};
  const selected = options.visibleFields || {};
  const enabled = (field: SignatureField) => selected[field] !== false;
  const companyName = resolveCardCompanyName(employee, company);

  const emailHref = visibility.email !== false && enabled('email') ? safeMailtoUrl(employee.email) : '';
  const phoneHref = visibility.phone !== false && company.card_settings?.showDirectCall !== false && enabled('phone')
    ? safeTelUrl(employee.phone)
    : '';
  const websiteHref = visibility.website !== false && enabled('website') ? safeExternalUrl(employee.website_url, allowHttp) : '';
  const linkedinHref = visibility.linkedin !== false && enabled('linkedin') ? safeExternalUrl(employee.linkedin_url, allowHttp) : '';
  const instagramHref = enabled('instagram') ? safeExternalUrl(employee.instagram_url, allowHttp) : '';
  const calendarHref = visibility.calendar !== false && enabled('calendar') ? safeExternalUrl(employee.calendar_url, allowHttp) : '';
  const whatsappHref = visibility.whatsapp !== false && company.card_settings?.showWhatsApp !== false && enabled('whatsapp')
    ? safeWhatsappUrl(employee.whatsapp_number)
    : '';

  const rows = [
    phoneHref ? contactRow(base, 'phone', employee.phone, phoneHref, accent, metrics.text) : '',
    emailHref ? contactRow(base, 'mail', employee.email, emailHref, accent, metrics.text) : '',
    websiteHref ? contactRow(base, 'globe', employee.website_url.replace(/^https?:\/\//i, '').replace(/\/$/, ''), websiteHref, accent, metrics.text) : '',
    calendarHref ? contactRow(base, 'calendar', 'Book a meeting', calendarHref, accent, metrics.text) : '',
    enabled('location') && employee.location
      ? `<td width="30" style="padding:4px 8px 4px 0;vertical-align:middle;border:0">${iconImage(base, 'pin', accent, 22)}</td><td style="padding:4px 14px 4px 0;color:#29231f;font-size:${metrics.text}px;vertical-align:middle;border:0">${e(employee.location)}</td>`
      : '',
  ].filter(Boolean);
  // Two columns when there is enough to show, like a business card; one column otherwise.
  const perRow = !compact && rows.length > 2 ? 2 : 1;
  const rowsHtml = Array.from({ length: Math.ceil(rows.length / perRow) }, (_, i) => `<tr>${rows.slice(i * perRow, i * perRow + perRow).join('')}</tr>`).join('');

  const socialIcon = (href: string, icon: IconName, label: string) => href && base
    ? `<a href="${e(href)}" title="${e(label)}" style="display:inline-block;margin-right:7px;text-decoration:none">${iconImage(base, icon, accent, 26).replace('display:block;', 'display:inline-block;')}</a>`
    : '';
  const social = [
    socialIcon(linkedinHref, 'linkedin', 'LinkedIn'),
    socialIcon(instagramHref, 'instagram', 'Instagram'),
    socialIcon(whatsappHref, 'whatsapp', 'WhatsApp'),
  ].filter(Boolean).join('');

  const initials = e((employee.full_name || '').split(' ').filter(Boolean).slice(0, 2).map((name) => name[0]).join('').toUpperCase());
  const portrait = photo
    ? `<img src="${e(photo)}" width="${metrics.photo}" height="${metrics.photo}" alt="${e(employee.full_name)}" style="display:block;width:${metrics.photo}px;height:${metrics.photo}px;border:0;border-radius:${compact ? 14 : 18}px;object-fit:cover" />`
    : `<div style="width:${metrics.photo}px;height:${metrics.photo}px;line-height:${metrics.photo}px;text-align:center;background:${accent};color:white;border-radius:${compact ? 14 : 18}px;font-size:${Math.round(metrics.photo * .3)}px;font-weight:700">${initials}</div>`;
  const brandMark = logo
    ? `<img src="${e(logo)}" alt="${e(companyName || 'Company')}" style="display:block;max-width:${metrics.photo}px;max-height:40px;margin:10px auto 0;border:0;object-fit:contain" />`
    : '';
  const roleLine = [employee.job_title, companyName].filter(Boolean).map(e).join(' &nbsp;·&nbsp; ');
  const saveLabel = e(options.saveLabel?.trim() || 'Save contact');
  const buttonStyle = `display:inline-block;background:${accent};color:#ffffff;text-decoration:none;border-radius:7px;padding:8px 13px;font-size:${Math.max(10, metrics.text - 1)}px;font-weight:700`;
  const saveButton = cardUrl ? `<a href="${e(cardUrl)}" style="${buttonStyle}">${saveLabel}</a>` : '';
  const customLinks = options.showCustomLinks === false ? [] : cleanCustomLinks(employee.custom_links)
    .map((link) => ({ ...link, url: safeExternalUrl(link.url, allowHttp) }))
    .filter((link) => link.url)
    .slice(0, 3);
  const customButtons = customLinks
    .map((link) => `<a href="${e(link.url)}" style="display:inline-block;margin:6px 6px 0 0;border:1px solid ${accent};color:${accent};text-decoration:none;border-radius:7px;padding:6px 11px;font-size:${Math.max(10, metrics.text - 1)}px;font-weight:700">${e(link.label)}</a>`)
    .join('');

  const rule = `<div style="height:1px;line-height:1px;font-size:1px;background:#e4dfd9;margin:10px 0 6px">&nbsp;</div>`;
  const footer = social || saveButton
    ? `<table ${TABLE} style="${TABLE_STYLE};width:100%;margin-top:6px"><tr><td style="vertical-align:middle;border:0;padding:0;white-space:nowrap">${social}</td><td align="right" style="vertical-align:middle;border:0;padding:0;text-align:right">${saveButton}</td></tr></table>`
    : '';
  const identity = `<div style="font-family:${font},Arial,sans-serif;font-size:${metrics.name}px;line-height:1.15;font-weight:700;letter-spacing:-.45px;color:#211915">${e(employee.full_name)}</div><div style="margin-top:4px;color:#7a736d;font-size:${metrics.text}px;line-height:1.35">${roleLine}</div>${rowsHtml ? `${rule}<table ${TABLE} style="${TABLE_STYLE}">${rowsHtml}</table>` : ''}${footer ? `${rule}${footer}` : ''}${customButtons ? `<div>${customButtons}</div>` : ''}`;

  const promo = options.promo;
  const promoColor = validHex(promo?.color) ? promo!.color : accent;
  const promoHref = safeExternalUrl(promo?.url || '', allowHttp) || cardUrl;
  const promoRow = promo && promoHref
    ? `<tr><td colspan="2" style="padding-top:16px;border:0"><a href="${e(promoHref)}" style="display:block;background:${promoColor};color:#ffffff;text-decoration:none;border-radius:9px;padding:${options.style === 'promo_strip' ? '17px 20px' : '12px 16px'};font-size:${options.style === 'promo_strip' ? metrics.text + 2 : metrics.text}px;font-weight:700">${e(promo.text)} &nbsp;&#8594;</a></td></tr>`
    : '';
  const campaign = options.campaign;
  const campaignImage = isSignatureCampaignActive(campaign, options.now)
    ? safeAssetUrl(campaign!.imageUrl, base, allowHttp)
    : '';
  const campaignHref = safeExternalUrl(campaign?.linkUrl || '', allowHttp);
  const campaignImageHtml = campaignImage
    ? `<img src="${e(campaignImage)}" width="600" alt="${e(campaign?.altText || '')}" style="display:block;width:100%;max-width:600px;height:auto;border:0" />`
    : '';
  const campaignRow = campaignImageHtml
    ? `<tr><td colspan="2" style="padding-top:14px;border:0">${campaignHref ? `<a href="${e(campaignHref)}" style="display:block;text-decoration:none;border:0">${campaignImageHtml}</a>` : campaignImageHtml}</td></tr>`
    : '';

  if (compact) {
    // Minimal: one quiet contact line with no icons, then socials and the save link.
    const linkStyle = `color:#29231f;text-decoration:none;font-size:${metrics.text}px`;
    const parts = [
      phoneHref ? `<a href="${e(phoneHref)}" style="${linkStyle}">${e(employee.phone)}</a>` : '',
      emailHref ? `<a href="${e(emailHref)}" style="${linkStyle}">${e(employee.email)}</a>` : '',
      websiteHref ? `<a href="${e(websiteHref)}" style="${linkStyle}">${e(employee.website_url.replace(/^https?:\/\//i, '').replace(/\/$/, ''))}</a>` : '',
      calendarHref ? `<a href="${e(calendarHref)}" style="${linkStyle}">Book a meeting</a>` : '',
    ].filter(Boolean);
    const line = parts.length ? `<div style="margin-top:8px;line-height:1.7">${parts.join(`<span style="color:${accent};padding:0 7px">&#124;</span>`)}</div>` : '';
    const where = enabled('location') && employee.location ? `<div style="color:#7a736d;font-size:${metrics.text}px;line-height:1.5">${e(employee.location)}</div>` : '';
    const tail = social || saveButton ? `<div style="margin-top:10px;white-space:nowrap">${social}${saveButton ? `<span style="display:inline-block;vertical-align:top;margin-left:${social ? 5 : 0}px">${saveButton}</span>` : ''}</div>` : '';
    const minimal = `<div style="font-family:${font},Arial,sans-serif;font-size:${metrics.name}px;line-height:1.15;font-weight:700;letter-spacing:-.45px;color:#211915">${e(employee.full_name)}</div><div style="margin-top:4px;color:#7a736d;font-size:${metrics.text}px;line-height:1.35">${roleLine}</div>${line}${where}${tail}${customButtons ? `<div>${customButtons}</div>` : ''}`;
    return `<table ${TABLE} style="${TABLE_STYLE};font-family:${font},Arial,sans-serif;font-size:${metrics.text}px;line-height:1.45;width:100%;max-width:520px"><tr><td style="vertical-align:top;border:0;border-left:3px solid ${accent};padding-left:${metrics.gap}px">${minimal}</td></tr>${promoRow}${campaignRow}</table>`;
  }

  return `<table ${TABLE} style="${TABLE_STYLE};font-family:${font},Arial,sans-serif;font-size:${metrics.text}px;line-height:1.45;width:100%;max-width:600px"><tr><td width="${metrics.photo + metrics.gap}" style="vertical-align:top;padding-right:${metrics.gap}px;border:0">${portrait}${brandMark}</td><td style="vertical-align:top;border:0">${identity}</td></tr>${promoRow}${campaignRow}</table>`;
}
