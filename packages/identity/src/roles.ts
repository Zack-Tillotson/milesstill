// A user may hold more than one role (HLD ADR-014): the owner holds coach and athlete.
// Roles are written by the server only. The browser reads them and never trusts its own copy for
// anything but showing the right screens; the database rules and functions are what enforce access.

export const ROLES = ["admin", "coach", "athlete"] as const;
export type Role = (typeof ROLES)[number];

/** Read roles from stored data. Anything unknown or malformed is dropped, so bad data grants nothing. */
export function parseRoles(value: unknown): Role[] {
  if (!Array.isArray(value)) return [];
  const known = new Set<string>(ROLES);
  const roles = value.filter((r): r is Role => typeof r === "string" && known.has(r));
  return [...new Set(roles)];
}

/**
 * May a user holding `held` use something that needs `required`? Any one required role is enough.
 * An empty `required` list means any signed-in user.
 */
export function hasAccess(held: readonly Role[], required: readonly Role[]): boolean {
  return required.length === 0 || required.some((role) => held.includes(role));
}
