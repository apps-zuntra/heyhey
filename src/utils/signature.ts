import { Employee, CompanySettings } from '../types';
import {
  escapeHtml as e,
  resolveCardCompanyName,
  safeMailtoUrl,
  safeTelUrl,
  safeWebUrl,
  safeWhatsappUrl,
} from './presentation';

export type SignatureStyle = 'executive_banner' | 'modern_compact' | 'promo_strip';
export type SignatureSize = 'small' | 'medium' | 'large';
export type SignatureFont = 'Arial' | 'Georgia' | 'Trebuchet MS';
export type SignatureField = 'phone' | 'email' | 'website' | 'location' | 'linkedin' | 'whatsapp';

export interface SignatureOptions {
  style: SignatureStyle;
  cardUrl: string;
  promo?: { text: string; url: string; color: string };
  accent?: string;
  font?: SignatureFont;
  size?: SignatureSize;
  visibleFields?: Partial<Record<SignatureField, boolean>>;
  saveLabel?: string;
}

const validHex = (value?: string) => Boolean(value && /^#[0-9a-f]{6}$/i.test(value));

function safeAssetUrl(value: string = '') {
  const trimmed = value.trim();
  const firstSegment = trimmed.replace(/^\.\//, '').split('/')[0];
  const looksLikeAppAsset = trimmed.startsWith('/') || trimmed.startsWith('./') || (trimmed.includes('/') && !firstSegment.includes('.'));
  if (looksLikeAppAsset) {
    if (typeof window === 'undefined') return '';
    try { return safeWebUrl(new URL(trimmed.replace(/^\.\//, '/'), window.location.origin).href); } catch { return ''; }
  }
  return safeWebUrl(trimmed);
}

function contactRow(symbol: string, label: string, href: string, accent: string, fontSize: number) {
  if (!label || !href) return '';
  return `<tr><td width="28" style="padding:3px 8px 3px 0;vertical-align:middle"><span style="display:block;width:22px;height:22px;line-height:22px;border-radius:50%;background:${accent};color:#ffffff;text-align:center;font-size:11px;font-weight:700">${symbol}</span></td><td style="padding:3px 0;vertical-align:middle"><a href="${e(href)}" style="color:#29231f;text-decoration:none;font-size:${fontSize}px">${e(label)}</a></td></tr>`;
}

/** Email-client-safe HTML. Uses tables and inline styles so copy/paste works in major clients. */
export function signatureHtml(employee: Employee, company: CompanySettings, options: SignatureOptions) {
  const accent = validHex(options.accent)
    ? options.accent!
    : validHex(company.primary_color)
      ? company.primary_color
      : '#c83c2c';
  const font = (['Arial', 'Georgia', 'Trebuchet MS'] as const).includes(options.font as SignatureFont)
    ? options.font!
    : 'Arial';
  const size: SignatureSize = ['small', 'medium', 'large'].includes(options.size || '')
    ? options.size!
    : 'medium';
  const metrics = {
    small: { photo: 72, name: 19, text: 11, gap: 16 },
    medium: { photo: 92, name: 23, text: 12, gap: 20 },
    large: { photo: 112, name: 27, text: 13, gap: 24 },
  }[size];
  const compact = options.style === 'modern_compact';
  const photo = safeAssetUrl(employee.profile_photo_url);
  const logo = safeAssetUrl(company.logo_url);
  const cardUrl = safeWebUrl(options.cardUrl);
  const visibility = employee.channel_visibility || {};
  const selected = options.visibleFields || {};
  const enabled = (field: SignatureField) => selected[field] !== false;
  const companyName = resolveCardCompanyName(employee, company);

  const emailHref = visibility.email !== false && enabled('email') ? safeMailtoUrl(employee.email) : '';
  const phoneHref = visibility.phone !== false && company.card_settings?.showDirectCall !== false && enabled('phone')
    ? safeTelUrl(employee.phone)
    : '';
  const websiteHref = visibility.website !== false && enabled('website') ? safeWebUrl(employee.website_url) : '';
  const linkedinHref = visibility.linkedin !== false && enabled('linkedin') ? safeWebUrl(employee.linkedin_url) : '';
  const whatsappHref = visibility.whatsapp !== false && company.card_settings?.showWhatsApp !== false && enabled('whatsapp')
    ? safeWhatsappUrl(employee.whatsapp_number)
    : '';

  const rows = [
    phoneHref ? contactRow('&#9742;', employee.phone, phoneHref, accent, metrics.text) : '',
    emailHref ? contactRow('&#9993;', employee.email, emailHref, accent, metrics.text) : '',
    websiteHref ? contactRow('&#8599;', employee.website_url.replace(/^https?:\/\//i, '').replace(/\/$/, ''), websiteHref, accent, metrics.text) : '',
    enabled('location') && employee.location
      ? `<tr><td width="28" style="padding:3px 8px 3px 0;vertical-align:middle"><span style="display:block;width:22px;height:22px;line-height:22px;border-radius:50%;background:${accent};color:#ffffff;text-align:center;font-size:10px">&#9679;</span></td><td style="padding:3px 0;color:#29231f;font-size:${metrics.text}px;vertical-align:middle">${e(employee.location)}</td></tr>`
      : '',
  ].filter(Boolean).join('');

  const social = [
    linkedinHref ? `<a href="${e(linkedinHref)}" style="display:inline-block;width:25px;height:25px;line-height:25px;border:1px solid ${accent};border-radius:50%;color:${accent};text-align:center;text-decoration:none;font-size:11px;font-weight:700;margin-right:7px">in</a>` : '',
    whatsappHref ? `<a href="${e(whatsappHref)}" style="display:inline-block;width:25px;height:25px;line-height:25px;border:1px solid ${accent};border-radius:50%;color:${accent};text-align:center;text-decoration:none;font-size:12px;font-weight:700;margin-right:7px">W</a>` : '',
  ].filter(Boolean).join('');

  const initials = e((employee.full_name || '').split(' ').filter(Boolean).slice(0, 2).map((name) => name[0]).join('').toUpperCase());
  const portrait = photo
    ? `<img src="${e(photo)}" width="${metrics.photo}" height="${metrics.photo}" alt="${e(employee.full_name)}" style="display:block;width:${metrics.photo}px;height:${metrics.photo}px;border-radius:${compact ? 14 : 18}px;object-fit:cover" />`
    : `<div style="width:${metrics.photo}px;height:${metrics.photo}px;line-height:${metrics.photo}px;text-align:center;background:${accent};color:white;border-radius:${compact ? 14 : 18}px;font-size:${Math.round(metrics.photo * .3)}px;font-weight:700">${initials}</div>`;
  const brandMark = logo
    ? `<img src="${e(logo)}" alt="${e(companyName || 'Company')}" style="display:block;max-width:${metrics.photo}px;max-height:28px;margin:10px auto 0;object-fit:contain" />`
    : '';
  const roleLine = [employee.job_title, companyName].filter(Boolean).map(e).join(' &nbsp;·&nbsp; ');
  const saveLabel = e(options.saveLabel?.trim() || 'Save contact');
  const saveButton = cardUrl
    ? `<a href="${e(cardUrl)}" style="display:inline-block;background:#211915;color:#ffffff;text-decoration:none;border-radius:7px;padding:8px 13px;font-size:${Math.max(10, metrics.text - 1)}px;font-weight:700">${saveLabel}</a>`
    : '';

  const identity = `<div style="font-family:${font},Arial,sans-serif;font-size:${metrics.name}px;line-height:1.1;font-weight:700;letter-spacing:-.45px;color:#211915">${e(employee.full_name)}</div><div style="margin-top:4px;color:#877f78;font-size:${metrics.text}px;line-height:1.35">${roleLine}</div>${rows ? `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin-top:10px">${rows}</table>` : ''}${social || saveButton ? `<div style="margin-top:10px;white-space:nowrap">${social}${saveButton ? `<span style="display:inline-block;margin-left:${social ? 5 : 0}px">${saveButton}</span>` : ''}</div>` : ''}`;

  const promo = options.promo;
  const promoColor = validHex(promo?.color) ? promo!.color : accent;
  const promoHref = safeWebUrl(promo?.url || '') || cardUrl;
  const promoRow = promo && promoHref
    ? `<tr><td colspan="2" style="padding-top:16px"><a href="${e(promoHref)}" style="display:block;background:${promoColor};color:#ffffff;text-decoration:none;border-radius:9px;padding:${options.style === 'promo_strip' ? '17px 20px' : '12px 16px'};font-size:${options.style === 'promo_strip' ? metrics.text + 2 : metrics.text}px;font-weight:700">${e(promo.text)} &nbsp;&#8594;</a></td></tr>`
    : '';

  if (compact) {
    return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="font-family:${font},Arial,sans-serif;font-size:${metrics.text}px;line-height:1.45;width:100%;max-width:520px"><tr><td style="vertical-align:top;border-left:3px solid ${accent};padding-left:${metrics.gap}px">${identity}</td></tr>${promoRow}</table>`;
  }

  return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="font-family:${font},Arial,sans-serif;font-size:${metrics.text}px;line-height:1.45;width:100%;max-width:560px"><tr><td width="${metrics.photo + metrics.gap}" style="vertical-align:top;padding-right:${metrics.gap}px">${portrait}${brandMark}</td><td style="vertical-align:top;border-bottom:1px solid #ded8d2;padding-bottom:8px">${identity}</td></tr>${promoRow}</table>`;
}
