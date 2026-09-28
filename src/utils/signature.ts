import { Employee, CompanySettings } from '../types';
import { escapeHtml as e, safeWebUrl, resolveCardCompanyName } from './presentation';
export type SignatureStyle = 'executive_banner' | 'modern_compact' | 'promo_strip';
export function signatureHtml(employee: Employee, company: CompanySettings, options: {style: SignatureStyle; cardUrl: string; promo?: {text: string; url: string; color: string}}) {
  const accent = /^#[0-9a-f]{6}$/i.test(company.primary_color) ? company.primary_color : '#315b48';
  const compact = options.style === 'modern_compact';
  const photo = safeWebUrl(employee.profile_photo_url);
  const vis = employee.channel_visibility || {};
  const contact = [vis.email !== false && employee.email ? `<a style="color:#414b47;text-decoration:none" href="mailto:${e(employee.email)}">${e(employee.email)}</a>` : '', vis.phone !== false && company.card_settings?.showDirectCall !== false && employee.phone ? `<a style="color:#414b47;text-decoration:none" href="tel:${e(employee.phone)}">${e(employee.phone)}</a>` : ''].filter(Boolean).join(' &nbsp;·&nbsp; ');
  const companyName = resolveCardCompanyName(employee, company);
  const companyBlock = companyName ? `<div style="margin-top:4px;font-size:11px;font-weight:700;letter-spacing:1px;color:${accent}">${e(companyName.toUpperCase())}</div>` : '';
  const identity = `<div style="font-size:${compact ? 18 : 23}px;font-weight:700;letter-spacing:-.6px;color:#18251f">${e(employee.full_name)}</div><div style="margin-top:4px;color:#526059">${e(employee.job_title)}</div>${companyBlock}<div style="margin-top:12px;font-size:12px">${contact}</div><div style="margin-top:14px"><a href="${e(safeWebUrl(options.cardUrl))}" style="color:${accent};font-size:12px;font-weight:700;text-decoration:underline">Connect with me &rarr;</a></div>`;
  const portrait = photo ? `<img src="${e(photo)}" width="80" height="80" alt="${e(employee.full_name)}" style="display:block;border-radius:16px;object-fit:cover" />` : `<div style="width:80px;height:80px;line-height:80px;text-align:center;background:${accent};color:white;border-radius:16px;font-size:28px;font-weight:700">${e((employee.full_name??'').split(' ').filter(Boolean).slice(0,2).map(n=>n[0]).join(''))}</div>`;
  const promo = options.promo;
  const color = promo && /^#[0-9a-f]{6}$/i.test(promo.color) ? promo.color : accent;
  return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="font-family:Arial,Helvetica,sans-serif;font-size:13px;line-height:1.5;width:100%;max-width:500px"><tr>${compact ? '' : `<td width="100" style="vertical-align:top;padding-right:20px">${portrait}</td>`}<td style="vertical-align:top;${compact ? `border-left:3px solid ${accent};padding-left:16px` : ''}">${identity}</td></tr>${promo ? `<tr><td colspan="2" style="padding-top:20px"><table role="presentation" cellpadding="0" cellspacing="0" width="100%"><tr><td style="background:${color};padding:${options.style === 'promo_strip' ? '24px' : '14px 18px'};border-radius:8px"><a href="${e(safeWebUrl(promo.url) || safeWebUrl(options.cardUrl))}" style="color:white;text-decoration:none;font-size:${options.style === 'promo_strip' ? 17 : 12}px;font-weight:700">${e(promo.text)} &rarr;</a></td></tr></table></td></tr>` : ''}</table>`;
}
