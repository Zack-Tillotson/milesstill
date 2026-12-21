// Callable contracts for coaching (apps/functions implements them, packages/firebase calls them).
import type { InvitationStatus } from "./model/records";

export type CoachingCallables = {
  /** Coach. Creates a pending invitation valid for one day. */
  createInvitation: { input: { athleteLabel?: string }; output: { invitationId: string; expiresAt: number } };
  /** Coach, for their own invitation. Only while it is still open. */
  revokeInvitation: { input: { invitationId: string }; output: { status: "revoked" } };
  /** Public (no sign-in needed). The invitee reads only by UUID and sees the coach's name and the status. */
  getInvitationPreview: {
    input: { invitationId: string };
    output: { coachDisplayName: string; athleteLabel?: string; status: InvitationStatus; expiresAt: number };
  };
  /** Any signed-in user. Creates the relationship, adds the athlete role, marks the invitation accepted. */
  acceptInvitation: { input: { invitationId: string }; output: { coachId: string; coachDisplayName: string; startedAt: number } };
};

export const coachingCallableNames = [
  "createInvitation",
  "revokeInvitation",
  "getInvitationPreview",
  "acceptInvitation",
] as const satisfies readonly (keyof CoachingCallables)[];
