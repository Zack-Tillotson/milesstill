// Personal agent keys (D-124). A key lets an AI agent act for one person within the scopes the person chose, using
// the same access the person has in the app. Pure: shared by the server and the Account screen.
import type { Role } from "../roles";

export type AgentScopeInfo = {
  /** Shown beside the checkbox when a key is created. */
  label: string;
  /** The roles that may hold the scope. A key can never hold a scope the account's roles do not allow. */
  roles: readonly Role[];
  /** A scope that changes data. The others only read. */
  write: boolean;
};

const ATHLETE: readonly Role[] = ["athlete"];
const COACH: readonly Role[] = ["coach"];
const BOTH: readonly Role[] = ["athlete", "coach"];

export const AGENT_SCOPE_INFO = {
  "plan:read": { label: "Read your plan and your week", roles: ATHLETE, write: false },
  "runs:read": { label: "Read your runs and progress", roles: ATHLETE, write: false },
  "runs:write": { label: "Log, change and delete runs you log by hand", roles: ATHLETE, write: true },
  "strength:read": { label: "Read your strength sessions", roles: ATHLETE, write: false },
  "strength:write": { label: "Log, change and delete strength sessions you log by hand", roles: ATHLETE, write: true },
  "notes:read": { label: "Read your check-in notes", roles: ATHLETE, write: false },
  "notes:write": { label: "Write your check-in notes", roles: ATHLETE, write: true },
  "injuries:read": { label: "Read your injuries", roles: ATHLETE, write: false },
  "injuries:write": { label: "Report, update and mark injuries healed", roles: ATHLETE, write: true },
  "messages:read": { label: "Read messages and comments", roles: BOTH, write: false },
  "messages:write": { label: "Send messages and comments", roles: BOTH, write: true },
  "race:read": { label: "Read your race events", roles: ATHLETE, write: false },
  "race:write": { label: "Create and change race events, and post race check-ins", roles: ATHLETE, write: true },
  "roster:read": { label: "Read your roster of athletes", roles: COACH, write: false },
  "athletes:read": { label: "Read an athlete's week, runs, notes and injuries", roles: COACH, write: false },
  "plans:write": { label: "Write and assign plans", roles: COACH, write: true },
} as const satisfies Record<string, AgentScopeInfo>;

export type AgentScope = keyof typeof AGENT_SCOPE_INFO;
export const AGENT_SCOPES = Object.keys(AGENT_SCOPE_INFO) as AgentScope[];

export function isAgentScope(value: unknown): value is AgentScope {
  return typeof value === "string" && Object.prototype.hasOwnProperty.call(AGENT_SCOPE_INFO, value);
}

/** The scopes an account with these roles may put on a key. */
export function scopesAllowedFor(roles: readonly Role[]): AgentScope[] {
  return AGENT_SCOPES.filter((scope) => AGENT_SCOPE_INFO[scope].roles.some((role) => roles.includes(role)));
}

/** True when every scope is a real scope that the roles allow. */
export function scopesAreAllowed(scopes: readonly unknown[], roles: readonly Role[]): scopes is AgentScope[] {
  const allowed = scopesAllowedFor(roles);
  return scopes.every((scope) => isAgentScope(scope) && allowed.includes(scope));
}

/** Days a key lasts. A key cannot be made to last for ever. */
export const AGENT_KEY_LIFETIMES_DAYS = [30, 90, 365] as const;
export const DEFAULT_AGENT_KEY_LIFETIME_DAYS = 90;
export const AGENT_KEY_NAME_MAX = 60;
/** How many keys one account may hold at once, so a runaway script cannot fill the database. */
export const AGENT_KEYS_PER_ACCOUNT = 10;

/** What the account owner sees about a key. The secret is never part of it: it is shown once, when it is made. */
export type AgentKeySummary = {
  keyId: string;
  name: string;
  scopes: AgentScope[];
  createdAt: number;
  expiresAt: number;
  lastUsedAt?: number;
  revokedAt?: number;
};

export type AgentKeyStatus = "active" | "expired" | "revoked";

export function agentKeyStatus(key: Pick<AgentKeySummary, "expiresAt" | "revokedAt">, now: number): AgentKeyStatus {
  if (key.revokedAt !== undefined) return "revoked";
  return now >= key.expiresAt ? "expired" : "active";
}
