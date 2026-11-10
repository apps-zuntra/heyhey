// Google Wallet "Generic" pass for a HeyHeyy card. Pure helpers (no Deno globals) so they can be unit tested.

export interface WalletCard {
  id?: string;
  slug: string;
  full_name?: string;
  job_title?: string;
  company_name?: string;
  email?: string;
  phone?: string;
  website?: string;
  avatar_url?: string;
  accent_color?: string;
}

const b64url = (input: ArrayBuffer | string) => {
  const bytes = typeof input === 'string' ? new TextEncoder().encode(input) : new Uint8Array(input);
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};

const clean = (value: unknown, max = 120) => String(value ?? '').replace(/\s+/g, ' ').trim().slice(0, max);

/** Google only fetches public https images, never data: URLs or http. */
export function publicImageUrl(value: unknown): string {
  try {
    const url = new URL(String(value || ''));
    return url.protocol === 'https:' ? url.toString() : '';
  } catch { return ''; }
}

export function hexColor(value: unknown, fallback = '#2563eb'): string {
  const text = String(value || '').trim().toLowerCase();
  return /^#[0-9a-f]{6}$/.test(text) ? text : fallback;
}

/** Wallet ids allow letters, digits, '.', '_' and '-'. */
export function walletObjectId(issuerId: string, card: Pick<WalletCard, 'id' | 'slug'>) {
  const key = String(card.id || card.slug).replace(/[^A-Za-z0-9._-]/g, '_');
  return `${issuerId}.card_${key}`;
}

export function walletClassId(issuerId: string) { return `${issuerId}.heyheyy_card`; }

export function buildPass(card: WalletCard, options: { issuerId: string; siteUrl: string }) {
  const site = options.siteUrl.replace(/\/$/, '');
  const cardUrl = `${site}/card/${encodeURIComponent(card.slug)}`;
  const classId = walletClassId(options.issuerId);
  const name = clean(card.full_name, 80) || 'HeyHeyy card';
  const company = clean(card.company_name, 80);
  const logoUri = publicImageUrl(card.avatar_url) || `${site}/icons/heyheyy-512.png`;

  const textModulesData = [
    clean(card.job_title) && { id: 'title', header: 'Title', body: clean(card.job_title) },
    company && { id: 'company', header: 'Company', body: company },
    clean(card.email, 160) && { id: 'email', header: 'Email', body: clean(card.email, 160) },
    clean(card.phone, 40) && { id: 'phone', header: 'Phone', body: clean(card.phone, 40) },
  ].filter(Boolean);

  const uris: Array<{ id: string; description: string; uri: string }> = [
    { id: 'card', description: 'Open my card', uri: cardUrl },
  ];
  const website = publicWebsite(card.website);
  if (website) uris.push({ id: 'website', description: 'Website', uri: website });
  const email = clean(card.email, 160);
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) uris.push({ id: 'email', description: 'Email me', uri: `mailto:${email}` });
  const phone = clean(card.phone, 40).replace(/[^\d+]/g, '');
  if (phone.length >= 5) uris.push({ id: 'phone', description: 'Call me', uri: `tel:${phone}` });

  const genericClass = { id: classId };
  const genericObject = {
    id: walletObjectId(options.issuerId, card),
    classId,
    state: 'ACTIVE',
    hexBackgroundColor: hexColor(card.accent_color),
    logo: { sourceUri: { uri: logoUri }, contentDescription: { defaultValue: { language: 'en', value: name } } },
    cardTitle: { defaultValue: { language: 'en', value: company || 'HeyHeyy' } },
    header: { defaultValue: { language: 'en', value: name } },
    ...(clean(card.job_title) ? { subheader: { defaultValue: { language: 'en', value: clean(card.job_title) } } } : {}),
    textModulesData,
    linksModuleData: { uris },
    barcode: { type: 'QR_CODE', value: cardUrl, alternateText: card.slug },
  };
  return { genericClass, genericObject, cardUrl };
}

function publicWebsite(value: unknown): string {
  const text = clean(value, 200);
  if (!text) return '';
  try {
    const url = new URL(/^https?:\/\//i.test(text) ? text : `https://${text}`);
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.toString() : '';
  } catch { return ''; }
}

function pemToDer(pem: string): ArrayBuffer {
  const body = pem.replace(/-----(BEGIN|END) [A-Z ]+-----/g, '').replace(/\s+/g, '');
  const binary = atob(body);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes.buffer;
}

/** Signs the "Save to Google Wallet" JWT (RS256) with the service-account key. */
export async function signSaveJwt(
  pass: ReturnType<typeof buildPass>,
  account: { client_email: string; private_key: string },
  origins: string[],
  nowSeconds = Math.floor(Date.now() / 1000),
) {
  const header = { alg: 'RS256', typ: 'JWT' };
  const claims = {
    iss: account.client_email,
    aud: 'google',
    typ: 'savetowallet',
    iat: nowSeconds,
    origins,
    // The class rides along in the JWT, so no Wallet API call or extra OAuth step is needed.
    payload: { genericClasses: [pass.genericClass], genericObjects: [pass.genericObject] },
  };
  const unsigned = `${b64url(JSON.stringify(header))}.${b64url(JSON.stringify(claims))}`;
  const key = await crypto.subtle.importKey('pkcs8', pemToDer(account.private_key), { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['sign']);
  const signature = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key, new TextEncoder().encode(unsigned));
  return `${unsigned}.${b64url(signature)}`;
}

export function parseServiceAccount(raw: string): { client_email: string; private_key: string } {
  const text = raw.trim();
  const json = text.startsWith('{') ? text : atob(text);
  const parsed = JSON.parse(json);
  if (!parsed.client_email || !parsed.private_key) throw new Error('GOOGLE_SERVICE_ACCOUNT_KEY is missing client_email or private_key.');
  return { client_email: parsed.client_email, private_key: String(parsed.private_key).replace(/\\n/g, '\n') };
}
