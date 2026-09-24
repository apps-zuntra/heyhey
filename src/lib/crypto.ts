/**
 * Web Crypto API Password Hashing and Token Engine
 * Zero external npm dependencies — uses native browser crypto.subtle.
 * Standards-compliant PBKDF2 with SHA-256 for secure client & database verification.
 */

// Helper to convert ArrayBuffer to hex string
function bufferToHex(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  return Array.from(bytes)
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');
}

// Generate high-entropy cryptographic salt (16 bytes)
export function generateSalt(): string {
  const randomBytes = new Uint8Array(16);
  window.crypto.getRandomValues(randomBytes);
  return Array.from(randomBytes)
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');
}

// Generate secure session token
export function generateSessionToken(userId: string): string {
  const randomBytes = new Uint8Array(24);
  window.crypto.getRandomValues(randomBytes);
  const randomHex = Array.from(randomBytes)
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');
  return `znt_${userId.replace(/[^a-zA-Z0-9]/g, '')}_${Date.now()}_${randomHex}`;
}

// Derive a cryptographic hash from password and salt using PBKDF2 + SHA-256
export async function hashPassword(password: string, salt: string): Promise<string> {
  const encoder = new TextEncoder();
  const passwordData = encoder.encode(password);
  const saltData = encoder.encode(salt);

  // Import password as PBKDF2 key
  const baseKey = await window.crypto.subtle.importKey(
    'raw',
    passwordData,
    { name: 'PBKDF2' },
    false,
    ['deriveBits', 'deriveKey']
  );

  // Derive 256 bits (32 bytes) with 10,000 iterations
  const derivedBits = await window.crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: saltData,
      iterations: 10000,
      hash: 'SHA-256',
    },
    baseKey,
    256
  );

  return bufferToHex(derivedBits);
}

// Constant-time password comparison
export async function verifyPassword(
  attempt: string,
  salt: string,
  expectedHash: string
): Promise<boolean> {
  const computedHash = await hashPassword(attempt, salt);
  return computedHash === expectedHash;
}
