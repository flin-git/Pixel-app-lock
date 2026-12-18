// Real Web Crypto API utilities for salted PBKDF2-SHA256 hashing and AES-GCM 256-bit vault encryption.
// Plaintext PINs, patterns, and vault contents are never stored unencrypted in localStorage.

const encoder = new TextEncoder();
const decoder = new TextDecoder();

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function base64ToBytes(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export function generateSalt(byteLength = 16): string {
  const buf = new Uint8Array(byteLength);
  crypto.getRandomValues(buf);
  return bytesToBase64(buf);
}

export function generateRecoveryKey(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const buf = new Uint8Array(16);
  crypto.getRandomValues(buf);
  const chars = Array.from(buf).map((b) => alphabet[b % alphabet.length]);
  return `${chars.slice(0, 4).join('')}-${chars.slice(4, 8).join('')}-${chars.slice(8, 12).join('')}-${chars.slice(12, 16).join('')}`;
}

export async function hashSecret(secret: string, saltBase64?: string): Promise<{ hash: string; salt: string }> {
  const salt = saltBase64 ?? generateSalt(16);
  const saltBytes = base64ToBytes(salt);
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    encoder.encode(secret.trim()),
    { name: 'PBKDF2' },
    false,
    ['deriveBits']
  );
  const derived = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: saltBytes.buffer as ArrayBuffer,
      iterations: 60000,
      hash: 'SHA-256',
    },
    keyMaterial,
    256
  );
  return {
    hash: bytesToBase64(new Uint8Array(derived)),
    salt,
  };
}

export async function verifySecret(input: string, storedHash: string, storedSalt: string): Promise<boolean> {
  if (!storedHash || !storedSalt) return false;
  const candidate = await hashSecret(input, storedSalt);
  // Constant-time string comparison
  if (candidate.hash.length !== storedHash.length) return false;
  let mismatch = 0;
  for (let i = 0; i < storedHash.length; i++) {
    mismatch |= candidate.hash.charCodeAt(i) ^ storedHash.charCodeAt(i);
  }
  return mismatch === 0;
}

async function deriveAesKey(passphraseHash: string, saltBase64: string): Promise<CryptoKey> {
  const material = await crypto.subtle.importKey(
    'raw',
    encoder.encode(passphraseHash),
    { name: 'PBKDF2' },
    false,
    ['deriveKey']
  );
  const saltBytes = base64ToBytes(saltBase64);
  return crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: saltBytes.buffer as ArrayBuffer,
      iterations: 40000,
      hash: 'SHA-256',
    },
    material,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

export async function encryptVaultText(
  plaintext: string,
  passphraseHash: string,
  saltBase64: string
): Promise<{ iv: string; ciphertext: string }> {
  const key = await deriveAesKey(passphraseHash, saltBase64);
  const ivBytes = new Uint8Array(12);
  crypto.getRandomValues(ivBytes);
  const encrypted = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv: ivBytes.buffer as ArrayBuffer },
    key,
    encoder.encode(plaintext)
  );
  return {
    iv: bytesToBase64(ivBytes),
    ciphertext: bytesToBase64(new Uint8Array(encrypted)),
  };
}

export async function decryptVaultText(
  ciphertextBase64: string,
  ivBase64: string,
  passphraseHash: string,
  saltBase64: string
): Promise<string> {
  const key = await deriveAesKey(passphraseHash, saltBase64);
  const ivBytes = base64ToBytes(ivBase64);
  const cipherBytes = base64ToBytes(ciphertextBase64);
  const decrypted = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: ivBytes.buffer as ArrayBuffer },
    key,
    cipherBytes.buffer as ArrayBuffer
  );
  return decoder.decode(decrypted);
}

export function patternToString(nodes: number[]): string {
  return nodes.join('-');
}

export function shortDigestPreview(hashBase64: string): string {
  return hashBase64.replace(/[^a-zA-Z0-9]/g, '').slice(0, 12).toUpperCase();
}
