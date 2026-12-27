/**
 * Web Crypto PBKDF2-SHA256 helper for the custom Mode Admin passcode gate.
 * No plaintext password is ever stored in source code or Firestore.
 */

const DEFAULT_ITERATIONS = 120000;

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function hexToBytes(hex: string): Uint8Array {
  const clean = hex.trim().toLowerCase();
  const len = Math.floor(clean.length / 2);
  const out = new Uint8Array(len);
  for (let i = 0; i < len; i += 1) {
    out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

async function deriveHash(password: string, saltBytes: Uint8Array, iterations: number): Promise<string> {
  const enc = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    enc.encode(password),
    { name: 'PBKDF2' },
    false,
    ['deriveBits']
  );
  const safeSalt = new Uint8Array(saltBytes.length);
  safeSalt.set(saltBytes);
  const bits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: safeSalt.buffer as ArrayBuffer,
      iterations,
      hash: 'SHA-256',
    },
    keyMaterial,
    256
  );
  return bytesToHex(new Uint8Array(bits));
}

export async function hashAdminPassword(password: string): Promise<{
  passwordHash: string;
  salt: string;
  iterations: number;
}> {
  const saltBytes = crypto.getRandomValues(new Uint8Array(16));
  const passwordHash = await deriveHash(password, saltBytes, DEFAULT_ITERATIONS);
  return {
    passwordHash,
    salt: bytesToHex(saltBytes),
    iterations: DEFAULT_ITERATIONS,
  };
}

export async function verifyAdminPassword(
  password: string,
  stored: { passwordHash: string; salt: string; iterations: number }
): Promise<boolean> {
  if (!password || !stored.passwordHash || !stored.salt) return false;
  const saltBytes = hexToBytes(stored.salt);
  const derived = await deriveHash(password, saltBytes, stored.iterations || DEFAULT_ITERATIONS);
  return constantTimeEqual(derived, stored.passwordHash.toLowerCase());
}
