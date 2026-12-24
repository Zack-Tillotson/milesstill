// Agent keys (D-124): the format, the hash, and the comparison. A key is `msk_<keyId>_<secret>`. The keyId is a lookup handle
// and the secret is 256 random bits. Only the SHA-256 of the secret is stored, so a database read cannot recover a key.
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";

const PREFIX = "msk_";
const KEY_ID_BYTES = 9;
const SECRET_BYTES = 32;

export type NewAgentKey = { keyId: string; token: string; secretHash: string };

export function newAgentKey(): NewAgentKey {
  // Hex only: the token is split at the first underscore after the prefix, so the id must never contain one.
  const keyId = randomBytes(KEY_ID_BYTES).toString("hex");
  const secret = randomBytes(SECRET_BYTES).toString("base64url");
  return { keyId, token: `${PREFIX}${keyId}_${secret}`, secretHash: hashSecret(secret) };
}

export function hashSecret(secret: string): string {
  return createHash("sha256").update(secret, "utf8").digest("hex");
}

/** The key id and the secret from a presented token, or null when the token is not in the key format. */
export function parseAgentKey(token: unknown): { keyId: string; secret: string } | null {
  if (typeof token !== "string" || !token.startsWith(PREFIX)) return null;
  const body = token.slice(PREFIX.length);
  const cut = body.indexOf("_");
  if (cut < 1) return null;
  const keyId = body.slice(0, cut);
  const secret = body.slice(cut + 1);
  if (!/^[A-Za-z0-9_-]+$/.test(keyId) || !/^[A-Za-z0-9_-]+$/.test(secret)) return null;
  return { keyId, secret };
}

/** Compares a secret with a stored hash in constant time. */
export function secretMatches(secret: string, storedHash: unknown): boolean {
  if (typeof storedHash !== "string") return false;
  const a = Buffer.from(hashSecret(secret), "hex");
  const b = Buffer.from(storedHash, "hex");
  return a.length === b.length && timingSafeEqual(a, b);
}
