import { parsePreferences, type UserPreferences } from "../model/preferences";
import {
  AGENT_KEYS_PER_ACCOUNT,
  AGENT_KEY_LIFETIMES_DAYS,
  AGENT_KEY_NAME_MAX,
  DEFAULT_AGENT_KEY_LIFETIME_DAYS,
  agentKeyStatus,
  scopesAreAllowed,
  type AgentKeySummary,
} from "../model/agentKeys";
import type { IdentityPorts, UserSummary, Unsubscribe } from "../ports";
import { demoIdentity, type IdentitySeed } from "./demoIdentity";

/**
 * In-memory identity ports. Every call resolves as a promise, as the database would. A write checks the
 * same rules the callables check, so a story shows the same refusals the app would.
 */
export function createMemoryIdentityPorts(seed: IdentitySeed = demoIdentity): IdentityPorts {
  const users = new Map<string, UserSummary>(seed.users.map((u) => [u.uid, { ...u, roles: [...u.roles] }]));
  const preferences = new Map<string, UserPreferences>(Object.entries(seed.preferences ?? {}).map(([uid, p]) => [uid, { ...p }]));
  const preferenceListeners = new Map<string, Set<() => void>>();
  const agentKeys = new Map<string, AgentKeySummary[]>(Object.entries(seed.agentKeys ?? {}).map(([uid, keys]) => [uid, keys.map((k) => ({ ...k }))]));

  const copyUser = (u: UserSummary): UserSummary => ({ ...u, roles: [...u.roles] });

  // Each subscriber is called once with the current value, then on every change.
  function subscribe<T>(listeners: Set<() => void>, read: () => T, onChange: (value: T) => void): Unsubscribe {
    const notify = () => onChange(read());
    listeners.add(notify);
    queueMicrotask(notify);
    return () => {
      listeners.delete(notify);
    };
  }
  const changed = (listeners: Set<() => void>) => listeners.forEach((notify) => notify());

  const ownKeys = (uid: string) => [...(agentKeys.get(uid) ?? [])].sort((a, b) => b.createdAt - a.createdAt).map((k) => ({ ...k, scopes: [...k.scopes] }));

  function requireUser(uid: string): UserSummary {
    const found = users.get(uid);
    if (!found) throw new Error(`No user ${uid}.`);
    return found;
  }

  return {
    profiles: {
      async get(uid) {
        const found = users.get(uid);
        return found ? copyUser(found) : null;
      },
    },

    preferences: {
      subscribe(uid, onChange) {
        const listeners = preferenceListeners.get(uid) ?? new Set<() => void>();
        preferenceListeners.set(uid, listeners);
        return subscribe(listeners, () => preferences.get(uid) ?? null, onChange);
      },
      async save(uid, next) {
        const checked = parsePreferences(next);
        if (!checked) throw new Error("Choose miles or kilometers.");
        preferences.set(uid, checked);
        changed(preferenceListeners.get(uid) ?? new Set());
      },
    },

    agentKeys: {
      async list() {
        return ownKeys(seed.currentUid);
      },

      async create({ name, scopes, lifetimeDays }) {
        const owner = requireUser(seed.currentUid);
        const trimmed = name.trim();
        if (!trimmed) throw new Error("Give the key a name.");
        if (trimmed.length > AGENT_KEY_NAME_MAX) throw new Error(`Keep the name to ${AGENT_KEY_NAME_MAX} characters.`);
        if (scopes.length === 0) throw new Error("Choose at least one scope.");
        if (!scopesAreAllowed(scopes, owner.roles)) throw new Error("Your account cannot give a key one of those scopes.");
        const lifetime = lifetimeDays ?? DEFAULT_AGENT_KEY_LIFETIME_DAYS;
        if (!(AGENT_KEY_LIFETIMES_DAYS as readonly number[]).includes(lifetime)) throw new Error("Choose a lifetime from the list.");
        const now = Date.now();
        const existing = agentKeys.get(seed.currentUid) ?? [];
        if (existing.filter((k) => agentKeyStatus(k, now) === "active").length >= AGENT_KEYS_PER_ACCOUNT) {
          throw new Error(`An account can hold ${AGENT_KEYS_PER_ACCOUNT} keys at once. Revoke one first.`);
        }
        const keyId = `demo-${now.toString(16)}-${Math.random().toString(16).slice(2, 10)}`;
        const expiresAt = now + lifetime * 24 * 60 * 60 * 1000;
        agentKeys.set(seed.currentUid, [{ keyId, name: trimmed, scopes: [...new Set(scopes)], createdAt: now, expiresAt }, ...existing]);
        // The demo never issues a working key: the token only shows the shape the app shows once.
        return { keyId, key: `msk_${keyId}_demo-not-a-real-secret`, expiresAt };
      },

      async revoke(keyId) {
        const keys = agentKeys.get(seed.currentUid) ?? [];
        const target = keys.find((k) => k.keyId === keyId);
        if (!target) throw new Error("That key was not found.");
        if (target.revokedAt === undefined) target.revokedAt = Date.now();
      },
    },
  };
}
