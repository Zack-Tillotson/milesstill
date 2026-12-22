// The custom claims the database rules read (HLD section 8, A7). The claim shape is fixed here:
//   roles:  a map with only the roles the account holds, e.g. { coach: true, athlete: true }
//   status: "active" | "suspended" | "pending", when the account has one
// `setCustomUserClaims` replaces every claim, so each write sends the whole account state.
import { ROLES, type Role } from "@milesstill/identity/roles";
import type { UserStatus } from "@milesstill/identity/model/records";
import type { AuthLike } from "./deps";

export type RoleClaims = { admin?: true; coach?: true; athlete?: true };
export type AccountClaims = { roles: RoleClaims; status?: UserStatus };

export function roleClaims(roles: readonly Role[]): RoleClaims {
  const claims: RoleClaims = {};
  for (const role of ROLES) {
    if (roles.includes(role)) claims[role] = true;
  }
  return claims;
}

export function accountClaims(roles: readonly Role[], status: UserStatus | undefined): AccountClaims {
  return status === undefined ? { roles: roleClaims(roles) } : { roles: roleClaims(roles), status };
}

/** Sets the claims for an account. A suspended account's sessions are revoked, so the claim takes effect now. */
export async function syncClaims(
  auth: Pick<AuthLike, "setCustomUserClaims" | "revokeRefreshTokens">,
  uid: string,
  roles: readonly Role[],
  status: UserStatus | undefined,
): Promise<void> {
  await auth.setCustomUserClaims(uid, accountClaims(roles, status));
  if (status === "suspended") await auth.revokeRefreshTokens(uid);
}
