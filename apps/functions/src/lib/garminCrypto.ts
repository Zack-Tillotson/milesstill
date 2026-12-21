// Encryption for the Garmin Personal API key (ADR-007, HLD 10.2). AES-256-GCM with a 32-byte data key.
//
// Until Cloud KMS is in use, the data key comes from the environment variable GARMIN_KEY_ENCRYPTION_KEY
// (base64, 32 bytes). It is never hard-coded and never logged. The record keeps `kmsKeyName` set to
// LOCAL_KEY_SOURCE and `wrappedDataKey` empty, so the record says which key was used. When KMS is added,
// a new record version wraps a KMS data key here, and the import reads both versions.
//
// The athlete id is bound as additional authenticated data. A ciphertext copied to another athlete's
// path then fails to decrypt.
import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
import { HttpsError } from "firebase-functions/https";
import type { GarminKeyRecord } from "../model/garmin";

export const GARMIN_KEY_ENV = "GARMIN_KEY_ENCRYPTION_KEY";
export const LOCAL_KEY_SOURCE = `env:${GARMIN_KEY_ENV}`;
const KEY_BYTES = 32;
const IV_BYTES = 12;

/** Reads and checks the data key. The error never includes the value. */
export function parseDataKey(encoded: string | undefined): Buffer {
  if (!encoded) throw new HttpsError("internal", "Garmin key storage is not configured.");
  const key = Buffer.from(encoded.trim(), "base64");
  if (key.length !== KEY_BYTES) throw new HttpsError("internal", "Garmin key storage is not configured correctly.");
  return key;
}

export function garminDataKeyFromEnv(): Buffer {
  return parseDataKey(process.env[GARMIN_KEY_ENV]);
}

function aad(athleteId: string): Buffer {
  return Buffer.from(`garmin-key:${athleteId}`, "utf8");
}

export type SealedKey = Pick<GarminKeyRecord, "kmsKeyName" | "wrappedDataKey" | "iv" | "ciphertext" | "authTag">;

/** Encrypts the key the athlete entered. A fresh random IV is used for every call. */
export function sealGarminKey(apiKey: string, athleteId: string, dataKey: Buffer): SealedKey {
  const iv = randomBytes(IV_BYTES);
  const cipher = createCipheriv("aes-256-gcm", dataKey, iv);
  cipher.setAAD(aad(athleteId));
  const ciphertext = Buffer.concat([cipher.update(apiKey, "utf8"), cipher.final()]);
  return {
    kmsKeyName: LOCAL_KEY_SOURCE,
    wrappedDataKey: "",
    iv: iv.toString("base64"),
    ciphertext: ciphertext.toString("base64"),
    authTag: cipher.getAuthTag().toString("base64"),
  };
}

/** Decrypts a sealed key. Throws if the data key, the athlete id, or any stored part is wrong. */
export function openGarminKey(sealed: SealedKey, athleteId: string, dataKey: Buffer): string {
  const decipher = createDecipheriv("aes-256-gcm", dataKey, Buffer.from(sealed.iv, "base64"));
  decipher.setAAD(aad(athleteId));
  decipher.setAuthTag(Buffer.from(sealed.authTag, "base64"));
  return Buffer.concat([decipher.update(Buffer.from(sealed.ciphertext, "base64")), decipher.final()]).toString("utf8");
}
