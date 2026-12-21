// Pure helpers for showing the connection. No React, no I/O.
import { GARMIN_STATES, safeFailureReason, type GarminState, type GarminStatus } from "./records";

/** The state to show. A missing status record means the athlete has never connected, or has disconnected. */
export function stateOf(status: GarminStatus | null | undefined): GarminState {
  return status?.state ?? "disconnected";
}

/** The stored failure reason, kept to one short line whatever the writer sent. Undefined when there is none. */
export function reasonOf(status: GarminStatus | null | undefined): string | undefined {
  const reason = status?.lastFailureReason;
  if (typeof reason !== "string") return undefined;
  const cleaned = safeFailureReason(reason);
  return cleaned.length > 0 ? cleaned : undefined;
}

/** Warn this many days before the key expires. Garmin emails about a week before (docs/prd.md section 8). */
export const KEY_EXPIRY_WARNING_DAYS = 14;

const DAY_MS = 24 * 60 * 60 * 1000;

export type KeyExpiry = "none" | "ok" | "expiring" | "expired";

/** Whether the key's expiry is unknown, far off, close, or past. `now` is epoch milliseconds. */
export function keyExpiry(status: GarminStatus | null | undefined, now: number): KeyExpiry {
  if (status?.keyExpiresAt === undefined) return "none";
  if (status.keyExpiresAt <= now) return "expired";
  return status.keyExpiresAt - now <= KEY_EXPIRY_WARNING_DAYS * DAY_MS ? "expiring" : "ok";
}

/** A date and time for the athlete, in their own time zone, for example "19 Dec 2026, 07:00". */
export function formatWhen(epochMs: number): string {
  return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }).format(
    new Date(epochMs),
  );
}

/** A date for the athlete, for example "20 Mar 2027". */
export function formatDay(epochMs: number): string {
  return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric" }).format(new Date(epochMs));
}

/**
 * Reads a `garminStatus` record from the database. Throws when the value is not a status, so a broken record is
 * reported as an error rather than shown as "not connected". Returns null for a missing record.
 */
export function parseGarminStatus(value: unknown): GarminStatus | null {
  if (value === null || value === undefined) return null;
  if (typeof value !== "object") throw new Error("Garmin status is not an object.");
  const record = value as Record<string, unknown>;
  if (typeof record.athleteId !== "string" || !(GARMIN_STATES as readonly unknown[]).includes(record.state)) {
    throw new Error("Garmin status has no valid athlete or state.");
  }
  const optionalNumber = (name: "lastImportAt" | "lastFailureAt" | "keyExpiresAt") => {
    const field = record[name];
    if (field === undefined || field === null) return {};
    if (typeof field !== "number" || !Number.isFinite(field)) throw new Error(`Garmin status ${name} is not a number.`);
    return { [name]: field };
  };
  const reason = typeof record.lastFailureReason === "string" ? { lastFailureReason: record.lastFailureReason } : {};
  return {
    athleteId: record.athleteId,
    state: record.state as GarminStatus["state"],
    ...optionalNumber("lastImportAt"),
    ...optionalNumber("lastFailureAt"),
    ...optionalNumber("keyExpiresAt"),
    ...reason,
  };
}
