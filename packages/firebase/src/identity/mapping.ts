// Turns what the database holds into the identity records the views use. Pure: no database here, so the
// tests need no emulator. A value that does not have the right shape is dropped, so bad data grants nothing.
import { parseRoles, parseUserStatus, type UserSummary } from "@milesstill/identity";

export type RawUserNode = { profile?: unknown; roles?: unknown; status?: unknown } | null | undefined;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const text = (value: unknown): string => (typeof value === "string" ? value : "");

/**
 * A user from the three places the database keeps them: the profile, the roles and the status.
 * A missing status is a new account (null), not a pending one. Either way it has no access to role callables.
 */
export function toUserSummary(uid: string, node: RawUserNode): UserSummary {
  const profile = isRecord(node?.profile) ? node.profile : {};
  return {
    uid,
    displayName: text(profile.displayName),
    email: text(profile.email),
    roles: parseRoles(node?.roles),
    status: parseUserStatus(node?.status),
  };
}

/** Every user under `users/`. Entries that are not objects are skipped. */
/**
 * One application from `applications/{uid}`. Returns null when a required field is missing or malformed,
 * so a broken record is never shown as if it were valid.
 */
