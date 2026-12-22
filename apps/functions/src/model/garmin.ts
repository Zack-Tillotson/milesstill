// The stored Garmin key (`private/garmin/{athleteId}`, ADR-007). Functions only: no client rule grants
// read access, and this type is not exported from any shared package. The key itself is never stored
// in clear, and never appears in a log, a response, or client state.

/** Envelope encryption: a data key from Cloud KMS wraps the key the athlete entered. */
export type GarminKeyRecord = {
  athleteId: string;
  /** The version of this record's format, so a later change can be read alongside this one. */
  version: 1;
  /** Name of the Cloud KMS key that wrapped the data key. */
  kmsKeyName: string;
  /** The data key, encrypted by KMS. Base64. */
  wrappedDataKey: string;
  /** AES-256-GCM initialization vector, base64. */
  iv: string;
  /** The encrypted Personal API key, base64. */
  ciphertext: string;
  /** The GCM authentication tag, base64. */
  authTag: string;
  createdAt: number;
  updatedAt: number;
};
