// Identity records (HLD section 9.1): the account status.
// Plain JSON-safe types. Timestamps are epoch milliseconds. No Firebase types here.
/** `users/{uid}/status`. Written by functions only. `pending` is set when a coach application is submitted. */
export const USER_STATUSES = ["active", "suspended", "pending"] as const;
export type UserStatus = (typeof USER_STATUSES)[number];

export function isUserStatus(value: unknown): value is UserStatus {
  return typeof value === "string" && (USER_STATUSES as readonly string[]).includes(value);
}

/**
 * The stored status, or null when the account has none. Null is a new account: it has not applied, or has
 * not been looked at yet. A value that is not a status is read the same way, so it grants nothing.
 */
export function parseUserStatus(value: unknown): UserStatus | null {
  return isUserStatus(value) ? value : null;
}

/** `applications/{uid}`. One per user. Written by the owner (create) and by functions (decision). */
