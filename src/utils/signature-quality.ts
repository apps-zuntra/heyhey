export type SignatureQualityKey = 'html-size' | 'logo-width' | 'alt-text' | 'https-images' | 'contact-method' | 'text-size';

export interface SignatureQualityCheck {
  key: SignatureQualityKey;
  label: string;
  hint: string;
  passed: boolean;
}

export interface SignatureQualityInput {
  html: string;
  logoWidth?: number | null;
  imageSources?: string[];
  hasContactMethod: boolean;
  missingMeaningfulAlt?: boolean;
}

const isHttps = (value: string) => {
  try { return new URL(value).protocol === 'https:'; }
  catch { return false; }
};

/** A small, deterministic preflight for the HTML that will be copied. */
export function signatureQualityChecks(input: SignatureQualityInput): SignatureQualityCheck[] {
  const htmlBytes = new TextEncoder().encode(input.html).byteLength;
  const imageTags = input.html.match(/<img\b[^>]*>/gi) || [];
  const htmlSources = imageTags.flatMap((tag) => {
    const match = tag.match(/\bsrc=(?:"([^"]*)"|'([^']*)')/i);
    return match ? [match[1] || match[2] || ''] : [];
  });
  const rawAbsoluteSources = (input.imageSources || []).filter((source) => /^[a-z][a-z0-9+.-]*:/i.test(source));
  const sources = [...htmlSources, ...rawAbsoluteSources];
  const missingAlt = input.missingMeaningfulAlt === true || imageTags.some((tag) => !/\balt=(?:"[^"]*"|'[^']*')/i.test(tag));
  const fontSizes = [...input.html.matchAll(/font-size:\s*([0-9]+(?:\.[0-9]+)?)px/gi)].map((match) => Number(match[1]));
  const hasTinyText = fontSizes.some((size) => Number.isFinite(size) && size < 11);

  return [
    { key: 'html-size', label: 'HTML is under 100 KB', passed: htmlBytes <= 100 * 1024, hint: 'Remove extra links or images to keep the copied HTML under 100 KB.' },
    { key: 'logo-width', label: 'Logo is no wider than 600 px', passed: !input.logoWidth || input.logoWidth <= 600, hint: 'Upload a logo that is 600 px wide or smaller.' },
    { key: 'alt-text', label: 'Meaningful images have alt text', passed: !missingAlt, hint: 'Add a short description for each portrait, logo, or campaign image.' },
    { key: 'https-images', label: 'Images use HTTPS', passed: sources.every(isHttps), hint: 'Replace HTTP or local image addresses with public HTTPS URLs.' },
    { key: 'contact-method', label: 'At least one contact method is shown', passed: input.hasContactMethod, hint: 'Turn on email, phone, website, WhatsApp, or booking.' },
    { key: 'text-size', label: 'Text is at least 11 px', passed: !hasTinyText, hint: 'Choose a larger signature size or remove text styled below 11 px.' },
  ];
}
