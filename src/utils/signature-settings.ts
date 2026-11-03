import type { SignatureField, SignatureFont, SignatureSize, SignatureStyle } from './signature';

export const SIGNATURE_STORAGE_PREFIX = 'heyheyy.signature.';

export interface SignatureSettings {
  sigStyle: SignatureStyle;
  signatureSize: SignatureSize;
  font: SignatureFont;
  pickedAccent: string;
  visibleFields: Record<SignatureField, boolean>;
  saveLabel: string;
  includePromoBanner: boolean;
  promoText: string;
  promoUrl: string;
  promoBgColor: string;
}

export const DEFAULT_SIGNATURE_FIELDS: Record<SignatureField, boolean> = {
  phone: true,
  email: true,
  website: true,
  location: true,
  linkedin: true,
  instagram: true,
  whatsapp: true,
  calendar: true,
};

export const DEFAULT_SIGNATURE_SETTINGS: SignatureSettings = {
  sigStyle: 'executive_banner',
  signatureSize: 'medium',
  font: 'Arial',
  pickedAccent: '',
  visibleFields: DEFAULT_SIGNATURE_FIELDS,
  saveLabel: 'Save contact',
  includePromoBanner: false,
  promoText: 'See what we are building',
  promoUrl: '',
  promoBgColor: '#211915',
};

const styles: SignatureStyle[] = ['executive_banner', 'modern_compact', 'promo_strip'];
const sizes: SignatureSize[] = ['small', 'medium', 'large'];
const fonts: SignatureFont[] = ['Arial', 'Georgia', 'Trebuchet MS'];
const fields = Object.keys(DEFAULT_SIGNATURE_FIELDS) as SignatureField[];
const hex = /^#[0-9a-f]{6}$/i;

function text(value: unknown, fallback: string, max: number) {
  return typeof value === 'string' ? value.slice(0, max) : fallback;
}

function httpsUrl(value: unknown) {
  if (typeof value !== 'string' || !value.trim()) return '';
  try {
    const parsed = new URL(value.trim());
    return parsed.protocol === 'https:' ? parsed.href : '';
  } catch {
    return '';
  }
}

/**
 * Reads current and legacy browser settings defensively. Unknown keys are dropped
 * so the object sent to the database always matches the server-side allow-list.
 */
export function sanitizeSignatureSettings(value: unknown): SignatureSettings {
  const input = value && typeof value === 'object' && !Array.isArray(value)
    ? value as Record<string, unknown>
    : {};
  const rawFields = input.visibleFields && typeof input.visibleFields === 'object' && !Array.isArray(input.visibleFields)
    ? input.visibleFields as Record<string, unknown>
    : {};
  const visibleFields = { ...DEFAULT_SIGNATURE_FIELDS };
  for (const field of fields) {
    if (typeof rawFields[field] === 'boolean') visibleFields[field] = rawFields[field] as boolean;
  }
  const pickedAccent = typeof input.pickedAccent === 'string' && (input.pickedAccent === '' || hex.test(input.pickedAccent))
    ? input.pickedAccent
    : '';
  const promoBgColor = typeof input.promoBgColor === 'string' && hex.test(input.promoBgColor)
    ? input.promoBgColor
    : DEFAULT_SIGNATURE_SETTINGS.promoBgColor;

  return {
    sigStyle: styles.includes(input.sigStyle as SignatureStyle) ? input.sigStyle as SignatureStyle : DEFAULT_SIGNATURE_SETTINGS.sigStyle,
    signatureSize: sizes.includes(input.signatureSize as SignatureSize) ? input.signatureSize as SignatureSize : DEFAULT_SIGNATURE_SETTINGS.signatureSize,
    font: fonts.includes(input.font as SignatureFont) ? input.font as SignatureFont : DEFAULT_SIGNATURE_SETTINGS.font,
    pickedAccent,
    visibleFields,
    saveLabel: text(input.saveLabel, DEFAULT_SIGNATURE_SETTINGS.saveLabel, 40),
    includePromoBanner: input.includePromoBanner === true,
    promoText: text(input.promoText, DEFAULT_SIGNATURE_SETTINGS.promoText, 120),
    promoUrl: httpsUrl(input.promoUrl),
    promoBgColor,
  };
}

