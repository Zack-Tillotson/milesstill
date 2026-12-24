// Callable contracts for identity (apps/functions implements them, packages/firebase calls them).
// Input and output are plain JSON-safe types. Access rules are in apps/functions, not here.
import type { Role } from "./roles";
import type { ApplicationStatus, UserStatus } from "./model/records";
import type { AgentKeySummary, AgentScope } from "./model/agentKeys";

export type IdentityCallables = {
  /** Any signed-in user. Creates `applications/{uid}` as pending and sets `users/{uid}/status` to pending. */
  submitApplication: { input: { reason: string }; output: { status: "pending"; createdAt: number } };
  /** Admin. Approving grants the coach role (ROLE_GRANTED_ON_APPROVAL). */
  decideApplication: {
    input: { uid: string; decision: "approved" | "rejected"; note?: string };
    output: { status: ApplicationStatus; decidedAt: number };
  };
  /** Admin. Replaces `users/{uid}/roles` and the role claims. */
  setRoles: { input: { uid: string; roles: Role[] }; output: { roles: Role[] } };
  /** Admin. Moves an account between active and suspended (not from pending). */
  setStatus: { input: { uid: string; status: "active" | "suspended" }; output: { status: UserStatus } };
  /**
   * An active athlete or coach. Makes a personal agent key for the caller, limited to scopes their roles allow (D-124).
   * The key is in the output once and is never stored or shown again.
   */
  createAgentKey: {
    input: { name: string; scopes: AgentScope[]; lifetimeDays?: number };
    output: { keyId: string; key: string; expiresAt: number };
  };
  /** An active athlete or coach. The caller's keys, newest first, without their secrets. */
  listAgentKeys: { input: Record<string, never>; output: { keys: AgentKeySummary[] } };
  /** An active athlete or coach. Revokes one of the caller's keys. It stops working on the next request. */
  revokeAgentKey: { input: { keyId: string }; output: { revokedAt: number } };
};

export const identityCallableNames = [
  "submitApplication",
  "decideApplication",
  "setRoles",
  "setStatus",
  "createAgentKey",
  "listAgentKeys",
  "revokeAgentKey",
] as const satisfies readonly (keyof IdentityCallables)[];
