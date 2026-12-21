// Rules for the admin user list. The admin views call these to decide what to offer; the callables
// (apps/functions) check the same rules again on the server.
import type { Role } from "../roles";
import type { UserStatus } from "./records";
import type { UserSummary } from "../ports";

export type AccountChange = { roles?: readonly Role[]; status?: UserStatus };

const isActiveAdmin = (user: UserSummary) => user.status === "active" && user.roles.includes("admin");

/**
 * True when the change would leave no active admin. The last active admin may not lose the admin role
 * or be suspended, because nobody could make that change back. A change to a user who is not an active
 * admin is never blocked by this rule.
 */
export function wouldLeaveNoActiveAdmin(users: readonly UserSummary[], uid: string, change: AccountChange): boolean {
  const target = users.find((user) => user.uid === uid);
  if (!target || !isActiveAdmin(target)) return false;

  const nextRoles = change.roles ?? target.roles;
  const nextStatus = change.status ?? target.status;
  if (nextRoles.includes("admin") && nextStatus === "active") return false;

  return !users.some((user) => user.uid !== uid && isActiveAdmin(user));
}

/** Roles with `role` switched on or off. Keeps the order of ROLES so the stored list reads the same. */
export function toggleRole(roles: readonly Role[], role: Role, on: boolean): Role[] {
  const order: Role[] = ["admin", "coach", "athlete"];
  const next = new Set(roles);
  if (on) next.add(role);
  else next.delete(role);
  return order.filter((r) => next.has(r));
}

/** Alphabetical by name, then email, so the list does not move when a user changes. */
export function sortUsers(users: readonly UserSummary[]): UserSummary[] {
  return [...users].sort((a, b) => {
    const byName = (a.displayName || a.email).localeCompare(b.displayName || b.email, "en-GB");
    return byName || a.uid.localeCompare(b.uid);
  });
}
