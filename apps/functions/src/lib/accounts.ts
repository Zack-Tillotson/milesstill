// Reads and writes an account's roles and status. Every change goes to two places in one step: the
// database mirror (`users/{uid}/roles`, `users/{uid}/status`, which the browser reads) and the claims
// (which the rules read). The database is the check the functions make (HLD section 8, A7).
import { isUserStatus, type UserStatus } from "@milesstill/identity/model/records";
import type { UserSummary } from "@milesstill/identity";
import { parseRoles, type Role } from "@milesstill/identity/roles";
import { userProfilePath, userRolesPath, userStatusPath } from "@milesstill/firebase/paths";
import { syncClaims } from "./claims";
import type { AuthUser, DatabaseLike, Deps } from "./deps";
import { notFound } from "./errors";
import type { Caller } from "./auth";

export type AccountState = { roles: Role[]; status?: UserStatus };

/** Drops `undefined` fields, which the database rejects. `null` stays, and removes a field in an update. */
export function clean<T>(value: T): T {
  if (Array.isArray(value)) return value.map((entry) => clean(entry)) as T;
  if (value !== null && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [key, entry] of Object.entries(value)) {
      if (entry !== undefined) out[key] = clean(entry);
    }
    return out as T;
  }
  return value;
}

/** The signed-in caller's uid. Handlers that need a signed-in caller call this; the access check has already run. */
export function uidOf(caller: Caller): string {
  if (!caller.uid) throw notFound("No signed-in account.");
  return caller.uid;
}

export async function readPath(db: DatabaseLike, path: string): Promise<any> {
  return (await db.ref(path).get()).val() ?? null;
}

export async function readAccountState(db: DatabaseLike, uid: string): Promise<AccountState> {
  const [roles, status] = await Promise.all([readPath(db, userRolesPath(uid)), readPath(db, userStatusPath(uid))]);
  return { roles: parseRoles(roles), status: isUserStatus(status) ? status : undefined };
}

/** The database mirror and any extra writes, in one multi-location update. */
export async function writeAccountState(
  deps: Pick<Deps, "db">,
  uid: string,
  next: AccountState,
  extra: Record<string, unknown> = {},
): Promise<void> {
  await deps.db.ref().update(
    clean({
      ...extra,
      [userRolesPath(uid)]: next.roles.length > 0 ? next.roles : null,
      [userStatusPath(uid)]: next.status ?? null,
    }),
  );
}

/** Writes the mirror, then sets the claims. A suspended account's sessions are revoked by `syncClaims`. */
export async function commitAccount(
  deps: Pick<Deps, "db" | "auth">,
  uid: string,
  next: AccountState,
  extra: Record<string, unknown> = {},
): Promise<void> {
  await writeAccountState(deps, uid, next, extra);
  await syncClaims(deps.auth, uid, next.roles, next.status);
}

/** The Auth record. An unknown uid is not-found, not an internal error. */
export async function authUser(deps: Pick<Deps, "auth">, uid: string): Promise<AuthUser> {
  try {
    return await deps.auth.getUser(uid);
  } catch (error) {
    if ((error as { code?: string }).code === "auth/user-not-found") throw notFound("No account for this user.");
    throw error;
  }
}

/**
 * A name to show for a user: the profile's display name, then the Auth display name, then a fallback.
 * Never returns an empty string, because the coach and athlete views show it as is.
 */
export async function displayNameOf(deps: Pick<Deps, "db" | "auth">, uid: string, fallback: string): Promise<string> {
  const profile = await readPath(deps.db, userProfilePath(uid));
  const fromProfile = typeof profile?.displayName === "string" ? profile.displayName.trim() : "";
  if (fromProfile) return fromProfile.slice(0, 100);
  const fromAuth = await deps.auth
    .getUser(uid)
    .then((user) => user.displayName?.trim() ?? "")
    .catch(() => "");
  return (fromAuth || fallback).slice(0, 100);
}

/**
 * Every account as the admin rules see it (`wouldLeaveNoActiveAdmin`). Reads the whole `users` tree, which is
 * fine at MVP scale; revisit with an admin index when the user count grows. An account with no status counts
 * as pending, which is not active.
 */
export async function readUserSummaries(db: DatabaseLike): Promise<UserSummary[]> {
  const users = ((await readPath(db, "users")) ?? {}) as Record<string, { roles?: unknown; status?: unknown; profile?: { displayName?: unknown; email?: unknown } }>;
  return Object.entries(users).map(([uid, account]) => ({
    uid,
    displayName: typeof account.profile?.displayName === "string" ? account.profile.displayName : "",
    email: typeof account.profile?.email === "string" ? account.profile.email : "",
    roles: parseRoles(account.roles),
    status: isUserStatus(account.status) ? account.status : "pending",
  }));
}
