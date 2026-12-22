// Who is calling, and whether they may. Roles come from `users/{uid}/roles` through the Admin SDK
// (HLD section 8). The database is the source the functions trust. Each check reads the account fresh,
// so a revoked role or a suspension applies on the next call.
import { hasAccess, parseRoles, type Role } from "@milesstill/identity/roles";
import { userRolesPath, userStatusPath } from "@milesstill/firebase/paths";
import type { DatabaseLike } from "./deps";
import { permissionDenied, unauthenticated } from "./errors";

/** Who may call a callable: anyone, any signed-in account that is not suspended, or holders of a role. */
export type Access = "public" | "signed-in" | readonly Role[];

/** The caller once checked. `uid` is absent for a public callable. */
export type Caller = { uid?: string; roles: Role[] };

/** The stored account fields a check needs. Values are unknown until parsed. */
export type AccountRecord = { roles: unknown; status: unknown };

export type ReadAccount = (uid: string) => Promise<AccountRecord>;

/** The part of a callable request the checks read. The real request has more fields; this is all they use. */
export type AuthRequest = { auth?: { uid: string } };

/** Reads an account's roles and status from the database. */
export function readAccountFrom(db: DatabaseLike): ReadAccount {
  return async (uid) => {
    const [roles, status] = await Promise.all([db.ref(userRolesPath(uid)).get(), db.ref(userStatusPath(uid)).get()]);
    return { roles: roles.val(), status: status.val() };
  };
}

/** The signed-in user's uid. Throws unauthenticated when there is none. */
export function requireAuth(request: AuthRequest): string {
  const uid = request.auth?.uid;
  if (!uid) throw unauthenticated();
  return uid;
}

/** A signed-in account that is not suspended. A new account with no status yet is allowed (it may apply). */
export async function requireSignedIn(request: AuthRequest, readAccount: ReadAccount): Promise<Caller> {
  const uid = requireAuth(request);
  const account = await readAccount(uid);
  if (account.status === "suspended") throw permissionDenied("This account is suspended.");
  return { uid, roles: parseRoles(account.roles) };
}

/**
 * A signed-in account whose status is active and which holds one of the required roles. An account
 * that is pending or has no status cannot use role-only callables, even if a role is present.
 */
export async function requireRole(request: AuthRequest, required: readonly Role[], readAccount: ReadAccount): Promise<Caller> {
  const uid = requireAuth(request);
  const account = await readAccount(uid);
  if (account.status !== "active") throw permissionDenied("This account is not active.");
  const roles = parseRoles(account.roles);
  if (!hasAccess(roles, required)) throw permissionDenied();
  return { uid, roles };
}

/** Check a callable's access rule. The rule is the one each callable declares in policy.ts. */
export async function authorize(request: AuthRequest, access: Access, readAccount: ReadAccount): Promise<Caller> {
  if (access === "public") return { uid: request.auth?.uid, roles: [] };
  if (access === "signed-in") return requireSignedIn(request, readAccount);
  return requireRole(request, access, readAccount);
}
