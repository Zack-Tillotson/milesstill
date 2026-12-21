// Identity records (HLD section 9.1): the account status and the coach application.
// Plain JSON-safe types. Timestamps are epoch milliseconds. No Firebase types here.
import type { Role } from "../roles";

/** `users/{uid}/status`. Written by functions only. `pending` is set when a coach application is submitted. */
export const USER_STATUSES = ["active", "suspended", "pending"] as const;
export type UserStatus = (typeof USER_STATUSES)[number];

export function isUserStatus(value: unknown): value is UserStatus {
  return typeof value === "string" && (USER_STATUSES as readonly string[]).includes(value);
}

/** `applications/{uid}`. One per user. Written by the owner (create) and by functions (decision). */
export const APPLICATION_STATUSES = ["pending", "approved", "rejected"] as const;
export type ApplicationStatus = (typeof APPLICATION_STATUSES)[number];

export type ApplicationDecision = Exclude<ApplicationStatus, "pending">;

export type CoachApplication = {
  uid: string;
  displayName: string;
  email: string;
  reason: string;
  status: ApplicationStatus;
  createdAt: number;
  decidedAt?: number;
  decidedBy?: string;
  note?: string;
};

/** The role an approved application grants (FR-002, FR-012). */
export const ROLE_GRANTED_ON_APPROVAL: Role = "coach";

/** Only a pending application can be decided. A decision is final in the MVP. */
export function canDecideApplication(current: ApplicationStatus): boolean {
  return current === "pending";
}

/**
 * An admin may set an account to active or suspended, but only once it has left `pending`.
 * A pending account becomes active through a decision on its application, never by a status change.
 */
export function canSetUserStatus(current: UserStatus, next: Exclude<UserStatus, "pending">): boolean {
  return current !== "pending" && current !== next;
}
