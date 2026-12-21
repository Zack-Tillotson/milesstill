// Turns what the database holds into the identity records the views use. Pure: no database here, so the
// tests need no emulator. A value that does not have the right shape is dropped, so bad data grants nothing.
import {
  APPLICATION_STATUSES,
  isUserStatus,
  parseRoles,
  type ApplicationStatus,
  type CoachApplication,
  type UserSummary,
} from "@milestill/identity";

export type RawUserNode = { profile?: unknown; roles?: unknown; status?: unknown } | null | undefined;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const text = (value: unknown): string => (typeof value === "string" ? value : "");

/**
 * A user from the three places the database keeps them: the profile, the roles and the status.
 * A missing status counts as pending: the account is not yet active (no status means no access to role callables).
 */
export function toUserSummary(uid: string, node: RawUserNode): UserSummary {
  const profile = isRecord(node?.profile) ? node.profile : {};
  return {
    uid,
    displayName: text(profile.displayName),
    email: text(profile.email),
    roles: parseRoles(node?.roles),
    status: isUserStatus(node?.status) ? node.status : "pending",
  };
}

/** Every user under `users/`. Entries that are not objects are skipped. */
export function toUserSummaries(root: unknown): UserSummary[] {
  if (!isRecord(root)) return [];
  return Object.entries(root)
    .filter(([, node]) => isRecord(node))
    .map(([uid, node]) => toUserSummary(uid, node as RawUserNode));
}

/**
 * One application from `applications/{uid}`. Returns null when a required field is missing or malformed,
 * so a broken record is never shown as if it were valid.
 */
export function toApplication(uid: string, value: unknown): CoachApplication | null {
  if (!isRecord(value)) return null;
  const status = value.status;
  if (typeof status !== "string" || !(APPLICATION_STATUSES as readonly string[]).includes(status)) return null;
  if (typeof value.reason !== "string" || typeof value.createdAt !== "number") return null;

  const application: CoachApplication = {
    uid,
    displayName: text(value.displayName),
    email: text(value.email),
    reason: value.reason,
    status: status as ApplicationStatus,
    createdAt: value.createdAt,
  };
  if (typeof value.decidedAt === "number") application.decidedAt = value.decidedAt;
  if (typeof value.decidedBy === "string") application.decidedBy = value.decidedBy;
  if (typeof value.note === "string") application.note = value.note;
  return application;
}

/** Every application under `applications/`. Malformed entries are dropped. */
export function toApplications(root: unknown): CoachApplication[] {
  if (!isRecord(root)) return [];
  return Object.entries(root)
    .map(([uid, value]) => toApplication(uid, value))
    .filter((application): application is CoachApplication => application !== null);
}
