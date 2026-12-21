// The data the coaching views need. `packages/firebase` implements these; `memory/` implements them for tests and Storybook.
import type { ClientSummary, CoachProfile, Invitation, InvitationStatus } from "./model/records";

/** What an invitee sees before accepting (from `getInvitationPreview`). Public: no sign-in needed. */
export type InvitationPreview = {
  coachDisplayName: string;
  athleteLabel?: string;
  status: InvitationStatus;
  expiresAt: number;
};

export type AcceptedInvitation = { coachId: string; coachDisplayName: string; startedAt: number };

export type InvitationPort = {
  /** The invitation for this UUID, or null when there is none. Public. */
  preview(invitationId: string): Promise<InvitationPreview | null>;
  /** Any signed-in user. Creates the relationship and marks the invitation accepted. */
  accept(invitationId: string): Promise<AcceptedInvitation>;
  /** Coach. Creates a pending invitation valid for one day. */
  create(input: { athleteLabel?: string }): Promise<{ invitationId: string; expiresAt: number }>;
  /** Coach, for their own open invitation. */
  revoke(invitationId: string): Promise<void>;
  /** The coach's invitations, live. Returns the function that stops listening. */
  subscribe(coachId: string, onChange: (invitations: Invitation[]) => void, onError?: (error: Error) => void): () => void;
};

export type ClientSummaryPort = {
  /** The coach's athletes (their dashboard summaries), live. Returns the function that stops listening. */
  subscribe(coachId: string, onChange: (summaries: ClientSummary[]) => void, onError?: (error: Error) => void): () => void;
};

export type CoachProfilePort = {
  /** The profile, or null when none has been saved. Readable by any signed-in user (public fields). */
  get(coachId: string): Promise<CoachProfile | null>;
  /** The coach writes their own profile. */
  save(profile: CoachProfile): Promise<void>;
};

export type RelationshipPort = {
  /** Coach. Ends the coaching relationship with one of their athletes through `endRelationship` (FR-004). The athlete keeps their account and data. */
  end(athleteId: string): Promise<void>;
};

export type CoachingPorts = {
  invitations: InvitationPort;
  clients: ClientSummaryPort;
  profiles: CoachProfilePort;
  relationships: RelationshipPort;
};
