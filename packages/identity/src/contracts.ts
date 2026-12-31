// Callable contracts for identity (apps/functions implements them, packages/firebase calls them).
// Input and output are plain JSON-safe types. Access rules are in apps/functions, not here.
import type { AgentKeySummary, AgentScope } from "./model/agentKeys";

export type IdentityCallables = {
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

export const identityCallableNames = ["createAgentKey", "listAgentKeys", "revokeAgentKey"] as const satisfies readonly (keyof IdentityCallables)[];
