// Garmin records (HLD sections 9.1, 10.2, 10.3). The connection status is readable by the athlete and
// their coach, so it holds no secrets. The encrypted key lives at `private/garmin/{athleteId}`, which
// only functions can read, and its type belongs to apps/functions, not to this package.

/** `garminStatus/{athleteId}`. Written by functions only (D-076). */
export const GARMIN_STATES = ["connected", "needs-reconnect", "disconnected"] as const;
export type GarminState = (typeof GARMIN_STATES)[number];

export type GarminStatus = {
  athleteId: string;
  state: GarminState;
  lastImportAt?: number;
  lastFailureAt?: number;
  /** A short, human-readable reason. Never a key, token, or response body. */
  lastFailureReason?: string;
  /** When the athlete's Personal API key expires, as Garmin reports it, if known. */
  keyExpiresAt?: number;
};

/** The events that change the connection state. A successful import changes only `lastImportAt`. */
export type GarminEvent = "connect" | "disconnect" | "auth-failed";

/**
 * The next state after an event (FR-014, FR-019). Connecting always connects. Disconnecting always
 * disconnects. A rejected key (`auth-failed`) moves a connected account to needs-reconnect and leaves
 * every other state as it is, so a late failure cannot reconnect a disconnected account.
 */
export function nextGarminState(current: GarminState, event: GarminEvent): GarminState {
  switch (event) {
    case "connect":
      return "connected";
    case "disconnect":
      return "disconnected";
    case "auth-failed":
      return current === "connected" ? "needs-reconnect" : current;
  }
}

/** Only a connected account is scheduled for import (ADR-009). */
export function canImport(state: GarminState): boolean {
  return state === "connected";
}

export const FAILURE_REASON_MAX_LENGTH = 200;

/** Keep a failure reason to one short line. The caller decides what text to pass in. */
export function safeFailureReason(message: string): string {
  return message.replace(/\s+/g, " ").trim().slice(0, FAILURE_REASON_MAX_LENGTH);
}
