import { publicCardUrl, resolveCardCompanyName, safeWebUrl } from './presentation';
import { Employee, CompanySettings } from '../types';

/**
 * Escapes characters according to vCard 3.0 specification (RFC 2426 / RFC 6350)
 */
function escapeVCard(text: string): string {
  if (!text) return '';
  return text
    .replace(/\\/g, '\\\\')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;')
    .replace(/\r\n|\r|\n/g, '\\n');
}

/**
 * Generates an RFC 3.0 compliant vCard (.vcf) formatted string
 */
export function generateVCardString(employee: Employee, company?: CompanySettings | null): string {
  const nameParts = (employee.full_name ?? '').trim().split(/\s+/);
  const firstName = nameParts[0] || '';
  const lastName = nameParts.length > 1 ? nameParts.slice(1).join(' ') : '';
  const resolvedCompany = resolveCardCompanyName(employee, company);

  const lines: string[] = [
    'BEGIN:VCARD',
    'VERSION:3.0',
    `N:${escapeVCard(lastName)};${escapeVCard(firstName)};;;`,
    `FN:${escapeVCard(employee.full_name)}`,
  ];

  if (resolvedCompany) {
    lines.push(`ORG:${escapeVCard(resolvedCompany)}`);
  }

  if (employee.job_title) {
    lines.push(`TITLE:${escapeVCard(employee.job_title)}`);
  }

  const vis = employee.channel_visibility || {};

  if (employee.department_name) {
    lines.push(`ROLE:${escapeVCard(employee.department_name)}`);
  }

  if (employee.email && vis.email !== false) {
    lines.push(`EMAIL;type=INTERNET;type=WORK:${escapeVCard(employee.email)}`);
  }

  if (employee.phone && vis.phone !== false && company?.card_settings?.showDirectCall !== false) {
    lines.push(`TEL;type=CELL;type=VOICE:${escapeVCard(employee.phone)}`);
  }

  if (employee.website_url && vis.website !== false) {
    const web = safeWebUrl(employee.website_url) || employee.website_url;
    lines.push(`URL;type=WORK:${escapeVCard(web)}`);
  }

  if (employee.linkedin_url && vis.linkedin !== false) {
    const li = safeWebUrl(employee.linkedin_url) || employee.linkedin_url;
    lines.push(`X-SOCIALPROFILE;type=linkedin:${escapeVCard(li)}`);
  }

  if (employee.location) {
    lines.push(`ADR;type=WORK:;;;${escapeVCard(employee.location)};;;`);
  }

  if (employee.bio) {
    lines.push(`NOTE:${escapeVCard(employee.bio)}`);
  }

  // Include card URL as a reference note
  const cardUrl = publicCardUrl(employee.slug);
  lines.push(`URL;type=CARD:${cardUrl}`);

  lines.push('REV:' + new Date().toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z');
  lines.push('END:VCARD');

  return lines.join('\r\n');
}

/**
 * Triggers native browser download of a .vcf file for import into Apple Contacts,
 * Google Contacts, Outlook, and Android.
 */
export function downloadVCard(employee: Employee, company?: CompanySettings | null): void {
  const vcardText = generateVCardString(employee, company);
  const blob = new Blob([vcardText], { type: 'text/vcard;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', `${employee.slug || 'contact'}.vcf`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
