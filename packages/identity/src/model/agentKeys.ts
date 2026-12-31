// Personal agent keys (D-124). A key lets an AI agent act for one person within the scopes the person chose, using
// the same access the person has in the app. Pure: shared by the server and the Account screen.
export type AgentScopeInfo = {
  /** Shown beside the checkbox when a key is created. */
  label: string;
  /** A scope that changes data. The others only read. */
  write: boolean;
};

export const AGENT_SCOPE_INFO = {
  "plan:read": { label: "Read your plan and your week", write: false },
  "plan:write": { label: "Write your plan and its workouts", write: true },
  "runs:read": { label: "Read your runs and progress", write: false },
  "runs:write": { label: "Log, change and delete runs you log by hand", write: true },
  "strength:read": { label: "Read your strength sessions", write: false },
  "strength:write": { label: "Log, change and delete strength sessions you log by hand", write: true },
  "notes:read": { label: "Read your check-in notes", write: false },
  "notes:write": { label: "Write your check-in notes", write: true },
  "injuries:read": { label: "Read your injuries", write: false },
  "injuries:write": { label: "Report, update and mark injuries healed", write: true },
  "race:read": { label: "Read your race events", write: false },
  "race:write": { label: "Create and change race events, and post race check-ins", write: true },
} as const satisfies Record<string, AgentScopeInfo>;

export type AgentScope = keyof typeof AGENT_SCOPE_INFO;
export const AGENT_SCOPES = Object.keys(AGENT_SCOPE_INFO) as AgentScope[];

export function isAgentScope(value: unknown): value is AgentScope {
  return typeof value === "string" && Object.prototype.hasOwnProperty.call(AGENT_SCOPE_INFO, value);
}

/** True when every scope is a real scope. Every scope belongs to the owner, so there is nothing else to check. */
export function scopesAreAllowed(scopes: readonly unknown[]): scopes is AgentScope[] {
  return scopes.every(isAgentScope);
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
