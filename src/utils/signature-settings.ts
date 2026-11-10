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
  campaignImageUrl: string;
  campaignLinkUrl: string;
  campaignAltText: string;
  campaignStartDate: string;
  campaignEndDate: string;
}

export type SignatureOverrideGroup = 'layout' | 'brand' | 'fields' | 'button' | 'campaign';

export interface TeamSignatureTemplate {
  enabled: boolean;
  settings: SignatureSettings;
  allowedOverrides: SignatureOverrideGroup[];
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
  campaignImageUrl: '',
  campaignLinkUrl: '',
  campaignAltText: '',
  campaignStartDate: '',
  campaignEndDate: '',
};

export const SIGNATURE_OVERRIDE_GROUPS: { id: SignatureOverrideGroup; label: string; hint: string }[] = [
  { id: 'layout', label: 'Layout and size', hint: 'Cardholders can choose the layout, font, and scale.' },
  { id: 'brand', label: 'Brand colour', hint: 'Cardholders can choose their own accent.' },
  { id: 'fields', label: 'Contact fields', hint: 'Cardholders can hide or show available contact methods.' },
  { id: 'button', label: 'Card button', hint: 'Cardholders can change the button label.' },
  { id: 'campaign', label: 'Campaign banner', hint: 'Cardholders can use their own campaign call to action.' },
];

export const DEFAULT_TEAM_SIGNATURE_TEMPLATE: TeamSignatureTemplate = {
  enabled: false,
  settings: DEFAULT_SIGNATURE_SETTINGS,
  allowedOverrides: [],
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

function dateOnly(value: unknown) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return '';
  const parsed = new Date(`${value}T00:00:00Z`);
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value ? value : '';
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

  const campaignStartDate = dateOnly(input.campaignStartDate);
  const rawEndDate = dateOnly(input.campaignEndDate);
  const campaignEndDate = campaignStartDate && rawEndDate && rawEndDate < campaignStartDate ? '' : rawEndDate;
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
    campaignImageUrl: httpsUrl(input.campaignImageUrl),
    campaignLinkUrl: httpsUrl(input.campaignLinkUrl),
    campaignAltText: text(input.campaignAltText, '', 160),
    campaignStartDate,
    campaignEndDate,
  };
}

export function sanitizeTeamSignatureTemplate(value: unknown): TeamSignatureTemplate {
  const input = value && typeof value === 'object' && !Array.isArray(value)
    ? value as Record<string, unknown>
    : {};
  const knownGroups = new Set(SIGNATURE_OVERRIDE_GROUPS.map((group) => group.id));
  const allowedOverrides = Array.isArray(input.allowedOverrides)
    ? [...new Set(input.allowedOverrides.filter((group): group is SignatureOverrideGroup => typeof group === 'string' && knownGroups.has(group as SignatureOverrideGroup)))]
    : [];
  return {
    enabled: input.enabled === true,
    settings: sanitizeSignatureSettings(input.settings),
    allowedOverrides,
  };
}

const GROUP_KEYS: Record<SignatureOverrideGroup, (keyof SignatureSettings)[]> = {
  layout: ['sigStyle', 'signatureSize', 'font'],
  brand: ['pickedAccent'],
  fields: ['visibleFields'],
  button: ['saveLabel'],
  campaign: ['includePromoBanner', 'promoText', 'promoUrl', 'promoBgColor', 'campaignImageUrl', 'campaignLinkUrl', 'campaignAltText', 'campaignStartDate', 'campaignEndDate'],
};

/** Team choices are the base. Personal settings are layered only for groups the admin unlocked. */
export function mergeSignatureSettings(personal: SignatureSettings, team?: TeamSignatureTemplate | null): SignatureSettings {
  if (!team?.enabled) return sanitizeSignatureSettings(personal);
  const merged = sanitizeSignatureSettings(team.settings);
  for (const group of team.allowedOverrides) {
    for (const key of GROUP_KEYS[group]) {
      Object.assign(merged, { [key]: personal[key] });
    }
  }
  return sanitizeSignatureSettings(merged);
}
