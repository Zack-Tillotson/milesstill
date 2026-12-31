// The data the identity views need, as ports. The in-memory implementation (src/memory) serves Storybook,
// tests and demo mode. The Firebase implementation (packages/firebase/src/identity) reads the database and
// calls the callables in contracts.ts for every write. Views never see Firebase.
import type { IdentityCallables } from "./contracts";
import type { UserPreferences } from "./model/preferences";
import type { AgentKeySummary } from "./model/agentKeys";
import type { UserStatus } from "./model/records";
import type { Role } from "./roles";

export type Unsubscribe = () => void;

/**
 * A user as the identity views show them: the profile, the roles and the status, read together.
 * `status` is null for a new account (no status stored yet).
 */
export type UserSummary = {
  uid: string;
  displayName: string;
  email: string;
  roles: Role[];
  status: UserStatus | null;
};

/** Reads the signed-in user's own account. */
export type ProfilePort = {
  /** The account for `uid`, or null when no profile exists. Reads users/{uid}/profile, roles and status. */
  get(uid: string): Promise<UserSummary | null>;
};

/** The signed-in user's own choices, such as the unit for distances. Stored at users/{uid}/preferences. */
export type PreferencesPort = {
  /** Calls back with the stored preferences for `uid` (null when none are stored) now, and on each change. */
  subscribe(uid: string, onChange: (preferences: UserPreferences | null) => void, onError?: (error: unknown) => void): Unsubscribe;
  /** Saves the signed-in user's own preferences. The database rules refuse anyone else, and a suspended account. */
  save(uid: string, preferences: UserPreferences): Promise<void>;
};

/** The signed-in person's agent keys (D-124). The secret is in `create`'s result once, and nowhere else. */
export type AgentKeysPort = {
  list(): Promise<AgentKeySummary[]>;
  create(input: IdentityCallables["createAgentKey"]["input"]): Promise<IdentityCallables["createAgentKey"]["output"]>;
  revoke(keyId: string): Promise<void>;
};

export type IdentityPorts = {
  profiles: ProfilePort;
  preferences: PreferencesPort;
  agentKeys: AgentKeysPort;
};
