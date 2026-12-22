// Pure helpers for scripts/grantRole.ts: read the command line, and say what the account should hold.
import { ROLES, parseRoles, type Role } from "@milesstill/identity/roles";

export type GrantRequest = { email: string; roles: Role[] };

export const GRANT_USAGE = "Usage: grant-role -- <email> <roles, comma separated, e.g. admin,coach,athlete>";

/** Read `<email> <roles>` from the arguments after the script name. Unknown roles are an error, not dropped. */
export function parseGrantArgs(args: readonly string[]): GrantRequest {
  // pnpm can pass a literal "--" through to the script. It is not an argument.
  const [rawEmail, rawRoles] = args.filter((arg) => arg !== "--");
  const email = rawEmail?.trim().toLowerCase() ?? "";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error(`The first argument must be an email address. ${GRANT_USAGE}`);
  if (!rawRoles) throw new Error(`Give at least one role. ${GRANT_USAGE}`);

  const requested = rawRoles
    .split(",")
    .map((role) => role.trim())
    .filter((role) => role.length > 0);
  const unknown = requested.filter((role) => !(ROLES as readonly string[]).includes(role));
  if (unknown.length > 0) throw new Error(`Unknown role(s): ${unknown.join(", ")}. Use ${ROLES.join(", ")}.`);

  const roles = parseRoles(requested);
  if (roles.length === 0) throw new Error(`Give at least one role. ${GRANT_USAGE}`);
  return { email, roles };
}

/** What the account is set to: the roles, and an active status. Written to the database and the claims. */
export function grantedAccount(roles: readonly Role[]): { roles: Role[]; status: "active" } {
  return { roles: [...roles], status: "active" };
}
