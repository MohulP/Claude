import crypto from "crypto";
import { env } from "@/env";

/**
 * AES-256-GCM encryption helpers for protecting sensitive data at rest
 * (Plaid access tokens, MFA secrets). GCM provides both confidentiality
 * and integrity (authentication tag), so ciphertext cannot be tampered
 * with undetected.
 *
 * TOKEN_ENCRYPTION_KEY must be a 64-character hex string (32 raw bytes),
 * e.g. generated with: `openssl rand -hex 32`
 */

const ALGORITHM = "aes-256-gcm";
const IV_LENGTH_BYTES = 12; // 96-bit IV recommended for GCM
const ENCRYPTION_KEY = Buffer.from(env.TOKEN_ENCRYPTION_KEY, "hex");

export interface EncryptedPayload {
  ciphertext: string; // base64
  iv: string; // base64
  authTag: string; // base64
}

/**
 * Encrypts a UTF-8 string and returns the ciphertext, IV, and auth tag
 * each base64-encoded for safe storage in text database columns.
 */
export function encryptSecret(plaintext: string): EncryptedPayload {
  const iv = crypto.randomBytes(IV_LENGTH_BYTES);
  const cipher = crypto.createCipheriv(ALGORITHM, ENCRYPTION_KEY, iv);

  const ciphertext = Buffer.concat([
    cipher.update(plaintext, "utf8"),
    cipher.final(),
  ]);
  const authTag = cipher.getAuthTag();

  return {
    ciphertext: ciphertext.toString("base64"),
    iv: iv.toString("base64"),
    authTag: authTag.toString("base64"),
  };
}

/**
 * Decrypts a payload produced by encryptSecret. Throws if the auth tag
 * does not match, indicating the ciphertext was tampered with or the
 * wrong key was used.
 */
export function decryptSecret(payload: EncryptedPayload): string {
  const decipher = crypto.createDecipheriv(
    ALGORITHM,
    ENCRYPTION_KEY,
    Buffer.from(payload.iv, "base64")
  );
  decipher.setAuthTag(Buffer.from(payload.authTag, "base64"));

  const plaintext = Buffer.concat([
    decipher.update(Buffer.from(payload.ciphertext, "base64")),
    decipher.final(),
  ]);

  return plaintext.toString("utf8");
}

/**
 * Masks an account number / mask for display or email content, e.g. "1234" -> "****1234".
 * Never include full account numbers in UI or email output.
 */
export function maskAccountNumber(last4: string | null | undefined): string {
  if (!last4) return "****";
  return `****${last4.slice(-4)}`;
}
