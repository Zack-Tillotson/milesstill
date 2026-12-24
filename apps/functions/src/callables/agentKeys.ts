// Agent key callables (contract: packages/identity/src/contracts.ts, D-124). A person makes, lists and revokes their own keys.
// The key is shown once, in the output of createAgentKey. Only its hash is stored (api/keyCrypto.ts).
import type { IdentityCallables } from "@milesstill/identity";
import {
  AGENT_KEYS_PER_ACCOUNT,
  AGENT_KEY_LIFETIMES_DAYS,
  AGENT_KEY_NAME_MAX,
  DEFAULT_AGENT_KEY_LIFETIME_DAYS,
  agentKeyStatus,
  isAgentScope,
  scopesAreAllowed,
  type AgentKeySummary,
} from "@milesstill/identity/model/agentKeys";
import { agentKeyIndexPath, agentKeyPath, agentKeysPath } from "@milesstill/firebase/paths";
import { newAgentKey } from "../api/keyCrypto";
import { clean, uidOf } from "../lib/accounts";
import { callableDefiner } from "../lib/callable";
import { failedPrecondition, invalidArgument, notFound, permissionDenied } from "../lib/errors";
import * as v from "../lib/validate";
import { access } from "../policy";

const define = callableDefiner<IdentityCallables>();
const DAY_MS = 24 * 60 * 60 * 1000;

/** What a stored key record holds. The hash is never sent to a client. */
export type StoredAgentKey = Omit<AgentKeySummary, "keyId"> & { secretHash: string };

function summaryOf(keyId: string, stored: StoredAgentKey): AgentKeySummary {
  const { secretHash: _hash, ...rest } = stored;
  return clean({ keyId, ...rest });
}

export const createAgentKey = define("createAgentKey", {
  access: access.createAgentKey,
  parse: (data) => {
    const input = v.requireObject(data);
    const name = v.requireString(input, "name", { max: AGENT_KEY_NAME_MAX });
    const scopes = v.requireArray(input, "scopes", { max: 30 }, (entry) => {
      if (!isAgentScope(entry)) throw invalidArgument("A scope is not one this app knows.");
      return entry;
    });
    if (scopes.length === 0) throw invalidArgument("Choose at least one scope.");
    const lifetime = v.optionalNumber(input, "lifetimeDays", { min: 1, max: 365 });
    if (lifetime !== undefined && !(AGENT_KEY_LIFETIMES_DAYS as readonly number[]).includes(lifetime)) {
      throw invalidArgument(`lifetimeDays must be one of: ${AGENT_KEY_LIFETIMES_DAYS.join(", ")}.`);
    }
    return { name, scopes: [...new Set(scopes)], lifetimeDays: lifetime };
  },
  run: async ({ name, scopes, lifetimeDays }, caller, deps) => {
    const uid = uidOf(caller);
    // A key can only hold what the account's roles allow, so a key can never be wider than the person.
    if (!scopesAreAllowed(scopes, caller.roles)) throw permissionDenied("Your account cannot give a key one of those scopes.");

    const now = deps.now();
    const existing = ((await deps.db.ref(agentKeysPath(uid)).get()).val() ?? {}) as Record<string, StoredAgentKey>;
    const live = Object.values(existing).filter((key) => agentKeyStatus(key, now) === "active").length;
    if (live >= AGENT_KEYS_PER_ACCOUNT) throw failedPrecondition(`An account can hold ${AGENT_KEYS_PER_ACCOUNT} keys at once. Revoke one first.`);

    const key = newAgentKey();
    const expiresAt = now + (lifetimeDays ?? DEFAULT_AGENT_KEY_LIFETIME_DAYS) * DAY_MS;
    const stored: StoredAgentKey = { name, scopes, createdAt: now, expiresAt, secretHash: key.secretHash };
    // The key and its index entry in one update, so a key is never findable without its record.
    await deps.db.ref().update({
      [agentKeyPath(uid, key.keyId)]: stored,
      [agentKeyIndexPath(key.keyId)]: uid,
    });
    return { keyId: key.keyId, key: key.token, expiresAt };
  },
});

export const listAgentKeys = define("listAgentKeys", {
  access: access.listAgentKeys,
  parse: (data) => {
    v.requireNoInput(data);
    return {};
  },
  run: async (_input, caller, deps) => {
    const uid = uidOf(caller);
    const stored = ((await deps.db.ref(agentKeysPath(uid)).get()).val() ?? {}) as Record<string, StoredAgentKey>;
    const keys = Object.entries(stored)
      .map(([keyId, record]) => summaryOf(keyId, record))
      .sort((a, b) => b.createdAt - a.createdAt);
    return { keys };
  },
});

export const revokeAgentKey = define("revokeAgentKey", {
  access: access.revokeAgentKey,
  parse: (data) => {
    const input = v.requireObject(data);
    return { keyId: v.requireId(input, "keyId") };
  },
  run: async ({ keyId }, caller, deps) => {
    const uid = uidOf(caller);
    const path = agentKeyPath(uid, keyId);
    const stored = (await deps.db.ref(path).get()).val() as StoredAgentKey | null;
    if (!stored) throw notFound("That key was not found.");
    // A key already revoked keeps its first revocation time.
    const revokedAt = stored.revokedAt ?? deps.now();
    await deps.db.ref(path).update({ revokedAt });
    return { revokedAt };
  },
});
