// The data the identity views need, as ports. The in-memory implementation (src/memory) serves Storybook,
// tests and demo mode. The Firebase implementation (packages/firebase/src/identity) reads the database and
// calls the callables in contracts.ts for every write. Views never see Firebase.
import type { IdentityCallables } from "./contracts";
import type { UserPreferences } from "./model/preferences";
import type { AgentKeySummary } from "./model/agentKeys";
import type { CoachApplication, UserStatus } from "./model/records";
import type { Role } from "./roles";

export type Unsubscribe = () => void;

/**
 * A user as the identity views show them: the profile, the roles and the status, read together.
 * `status` is null for a new account (no status stored yet). It is not the same as `pending`, which
 * means a coach application is waiting.
 */
export type UserSummary = {
  uid: string;
  displayName: string;
  email: string;
  roles: Role[];
  status: UserStatus | null;
};

export type SubmitApplicationInput = IdentityCallables["submitApplication"]["input"];
export type SubmitApplicationOutput = IdentityCallables["submitApplication"]["output"];
export type DecideApplicationInput = IdentityCallables["decideApplication"]["input"];
export type DecideApplicationOutput = IdentityCallables["decideApplication"]["output"];
export type SetRolesInput = IdentityCallables["setRoles"]["input"];
export type SetRolesOutput = IdentityCallables["setRoles"]["output"];
export type SetStatusInput = IdentityCallables["setStatus"]["input"];
export type SetStatusOutput = IdentityCallables["setStatus"]["output"];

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

export type ApplicationPort = {
  /** The application for `uid`, or null. Reads applications/{uid}. */
  get(uid: string): Promise<CoachApplication | null>;
  /** The signed-in user applies to coach. The uid is the signed-in user the ports were created for. Callable. */
  submit(input: SubmitApplicationInput): Promise<SubmitApplicationOutput>;
  /** Admin. Every application, in no particular order. Reads applications/. */
  list(): Promise<CoachApplication[]>;
  /** Admin. Calls back with every application now, and again on each change. Returns the function that stops it. */
  subscribe(onChange: (applications: CoachApplication[]) => void, onError?: (error: unknown) => void): Unsubscribe;
};

export type AdminPort = {
  /** Admin. Every user with roles and status. Reads users/. */
  listUsers(): Promise<UserSummary[]>;
  /** Admin. Calls back with every user now, and again on each change. Returns the function that stops it. */
  subscribeUsers(onChange: (users: UserSummary[]) => void, onError?: (error: unknown) => void): Unsubscribe;
  /** Admin. Callable. Approving grants the coach role. */
  decideApplication(input: DecideApplicationInput): Promise<DecideApplicationOutput>;
  /** Admin. Callable. Replaces the user's roles. */
  setRoles(input: SetRolesInput): Promise<SetRolesOutput>;
  /** Admin. Callable. Moves an account between active and suspended. */
  setStatus(input: SetStatusInput): Promise<SetStatusOutput>;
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
  applications: ApplicationPort;
  admin: AdminPort;
};
