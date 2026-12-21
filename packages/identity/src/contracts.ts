// Callable contracts for identity (apps/functions implements them, packages/firebase calls them).
// Input and output are plain JSON-safe types. Access rules are in apps/functions, not here.
import type { Role } from "./roles";
import type { ApplicationStatus, UserStatus } from "./model/records";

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
};

export const identityCallableNames = [
  "submitApplication",
  "decideApplication",
  "setRoles",
  "setStatus",
] as const satisfies readonly (keyof IdentityCallables)[];
