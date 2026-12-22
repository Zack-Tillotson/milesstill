// What an import failure does to the connection status (FR-019, HLD 10.3 step 6). Pure. The reasons are fixed
// sentences: they never include a key, a token, or Garmin's response body (RISK-007).
import { GarminAuthError, GarminHttpError, GarminNetworkError, GarminRateLimitError } from "@milesstill/garmin/client";

export const AUTH_FAILURE_REASON = "Garmin rejected the key. Connect Garmin again with a new key.";
export const KEY_FAILURE_REASON = "The stored Garmin key could not be read. Connect Garmin again with a new key.";
export const NETWORK_FAILURE_REASON = "Garmin could not be reached. The import will try again in an hour.";
export const OTHER_FAILURE_REASON = "The import failed. It will try again in an hour.";

/** Thrown by the import when the stored key is missing or does not decrypt. */
export class StoredKeyError extends Error {
  constructor() {
    super("The stored Garmin key could not be read.");
    this.name = "StoredKeyError";
  }
}

export type FailureKind =
  /** Garmin refused the key: the connection needs a new key, and the import stops. */
  | { action: "needs-reconnect"; reason: string }
  /** Garmin asked us to slow down: nothing is recorded, and the athlete waits for the next run. */
  | { action: "rate-limited" }
  /** Anything else: recorded, and the connection stays connected for the next run. */
  | { action: "record"; reason: string; logCode: string };

export function failureKindOf(error: unknown): FailureKind {
  if (error instanceof GarminAuthError) return { action: "needs-reconnect", reason: AUTH_FAILURE_REASON };
  if (error instanceof StoredKeyError) return { action: "needs-reconnect", reason: KEY_FAILURE_REASON };
  if (error instanceof GarminRateLimitError) return { action: "rate-limited" };
  if (error instanceof GarminNetworkError) return { action: "record", reason: NETWORK_FAILURE_REASON, logCode: "network" };
  if (error instanceof GarminHttpError) {
    return { action: "record", reason: `Garmin answered with HTTP ${error.status}. The import will try again in an hour.`, logCode: `http-${error.status}` };
  }
  return { action: "record", reason: OTHER_FAILURE_REASON, logCode: errorNameOf(error) };
}

/** The class name only. Messages can carry more than a name, so they are not logged. */
export function errorNameOf(error: unknown): string {
  return error instanceof Error ? error.name : "unknown";
}
