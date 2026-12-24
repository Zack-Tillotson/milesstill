// Who is calling the API (D-124). A key is looked up by its id, compared by the hash of its secret, and checked for
// revocation and expiry. The account's status and roles are read fresh on every request, so a suspension or a lost role
// applies at once, and a key never holds a scope its person no longer may hold.
import { parseRoles, type Role } from "@milesstill/identity/roles";
import { AGENT_SCOPE_INFO, agentKeyStatus, isAgentScope, scopesAllowedFor, type AgentScope } from "@milesstill/identity/model/agentKeys";
import { agentKeyIndexPath, agentKeyPath, userRolesPath, userStatusPath } from "@milesstill/firebase/paths";
import type { Deps } from "../lib/deps";
import type { StoredAgentKey } from "../callables/agentKeys";
import { ApiError } from "./errors";
import { parseAgentKey, secretMatches } from "./keyCrypto";

export type Principal = { uid: string; keyId: string; roles: Role[]; scopes: AgentScope[] };

/** How often `lastUsedAt` is written. Each request would otherwise write to the database. */
const LAST_USED_EVERY_MS = 10 * 60 * 1000;

const invalid = () => new ApiError(401, "invalid-key", "This key is not valid.");

/** Reads the bearer token from the Authorization header. */
export function bearerToken(header: string | undefined): string | undefined {
  const match = /^Bearer\s+(\S+)$/i.exec(header ?? "");
  return match?.[1];
}

export async function authenticate(header: string | undefined, deps: Deps): Promise<Principal> {
  const parsed = parseAgentKey(bearerToken(header));
  if (!parsed) throw invalid();

  // Every failure before the account is known looks the same, so a probe learns nothing about which keys exist.
  const uid = (await deps.db.ref(agentKeyIndexPath(parsed.keyId)).get()).val();
  if (typeof uid !== "string") throw invalid();
  const record = (await deps.db.ref(agentKeyPath(uid, parsed.keyId)).get()).val() as StoredAgentKey | null;
  if (!record || !secretMatches(parsed.secret, record.secretHash)) throw invalid();
  const now = deps.now();
  if (agentKeyStatus(record, now) !== "active") throw invalid();

  const [roleValue, status] = await Promise.all([deps.db.ref(userRolesPath(uid)).get(), deps.db.ref(userStatusPath(uid)).get()]);
  if (status.val() !== "active") throw new ApiError(403, "account-not-active", "This account cannot use the API.");
  const roles = parseRoles(roleValue.val());
  // Only the scopes the person's roles still allow.
  const allowed = new Set(scopesAllowedFor(roles));
  const scopes = (Array.isArray(record.scopes) ? record.scopes : []).filter((scope): scope is AgentScope => isAgentScope(scope) && allowed.has(scope));

  if (record.lastUsedAt === undefined || now - record.lastUsedAt > LAST_USED_EVERY_MS) {
    await deps.db.ref(agentKeyPath(uid, parsed.keyId)).update({ lastUsedAt: now });
  }
  return { uid, keyId: parsed.keyId, roles, scopes };
}

/** Throws when the key lacks the scope. */
export function requireScope(principal: Principal, scope: AgentScope): void {
  if (!principal.scopes.includes(scope)) {
    throw new ApiError(403, "missing-scope", `This key does not have the "${scope}" scope.`);
  }
}

export { AGENT_SCOPE_INFO };
