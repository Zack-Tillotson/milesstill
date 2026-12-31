// Who is calling the API (D-124). A key is looked up by its id, compared by the hash of its secret, and checked for
// revocation and expiry. The owner claim is read fresh on every request, so a key stops working once the owner is no longer
// the owner.
import { AGENT_SCOPE_INFO, agentKeyStatus, isAgentScope, type AgentScope } from "@milesstill/identity/model/agentKeys";
import { agentKeyIndexPath, agentKeyPath } from "@milesstill/firebase/paths";
import type { Deps } from "../lib/deps";
import type { StoredAgentKey } from "../callables/agentKeys";
import { ApiError } from "./errors";
import { parseAgentKey, secretMatches } from "./keyCrypto";

export type Principal = { uid: string; keyId: string; scopes: AgentScope[] };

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

  const owner = await deps.auth.getUser(uid).then((user) => user.customClaims?.owner === true, () => false);
  if (!owner) throw new ApiError(403, "not-owner", "Only the owner of this site can use the API.");
  const scopes = (Array.isArray(record.scopes) ? record.scopes : []).filter((scope): scope is AgentScope => isAgentScope(scope));

  if (record.lastUsedAt === undefined || now - record.lastUsedAt > LAST_USED_EVERY_MS) {
    await deps.db.ref(agentKeyPath(uid, parsed.keyId)).update({ lastUsedAt: now });
  }
  return { uid, keyId: parsed.keyId, scopes };
}

/** Throws when the key lacks the scope. */
export function requireScope(principal: Principal, scope: AgentScope): void {
  if (!principal.scopes.includes(scope)) {
    throw new ApiError(403, "missing-scope", `This key does not have the "${scope}" scope.`);
  }
}

export { AGENT_SCOPE_INFO };
