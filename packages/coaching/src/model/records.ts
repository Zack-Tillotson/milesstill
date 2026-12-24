// Coaching records (HLD section 9.1 and 9.2). Plain JSON-safe types. Timestamps are epoch milliseconds.
import type { DateKey } from "@milesstill/shared";

/** `coachProfiles/{coachId}`. Readable by any signed-in user (public fields only). Written by the coach. */
export type Offering = {
  id: string;
  name: string;
  description: string;
  /** Display text only. The platform processes no payments (ADR-006). */
  priceText: string;
};

export type CoachProfile = {
  coachId: string;
  displayName: string;
  bio: string;
  photoURL?: string;
  qualifications: string[];
  offerings: Offering[];
  updatedAt: number;
};

/** `invitations/{uuid}`. Single use, valid for one day (OQ-20). `expired` is derived from expiresAt when stored state is still pending. */
export const INVITATION_STATUSES = ["pending", "accepted", "revoked", "expired"] as const;
export type InvitationStatus = (typeof INVITATION_STATUSES)[number];

export const INVITATION_LIFETIME_MS = 24 * 60 * 60 * 1000;

export type Invitation = {
  id: string;
  coachId: string;
  coachDisplayName: string;
  athleteLabel?: string;
  status: InvitationStatus;
  createdAt: number;
  expiresAt: number;
  acceptedBy?: string;
  acceptedAt?: number;
};

/** `relationships/{coachId}/{athleteId}`. One coach per athlete. `athleteCoach/{athleteId}` holds the coach id. */
export const RELATIONSHIP_STATUSES = ["active", "ended"] as const;
export type RelationshipStatus = (typeof RELATIONSHIP_STATUSES)[number];

export type Relationship = {
  coachId: string;
  athleteId: string;
  athleteDisplayName: string;
  status: RelationshipStatus;
  startedAt: number;
  /** Set when the coach ends the relationship (FR-004). Not in the first storage shape; optional. */
  endedAt?: number;
};

/**
 * How serious an athlete's worst open injury is. The same three steps as the wellbeing package, written out here because
 * coaching does not import it: the dashboard row is written by a function, and this is the part the coach's list needs.
 */
export const INJURY_SEVERITIES = ["noticed", "managing", "needs-attention"] as const;
export type InjurySeverity = (typeof INJURY_SEVERITIES)[number];

export function isInjurySeverity(value: unknown): value is InjurySeverity {
  return typeof value === "string" && (INJURY_SEVERITIES as readonly string[]).includes(value);
}

/** `coachDashboards/{coachId}/{athleteId}`. Written by a function, read by the coach in one subscription. */
export type ClientSummary = {
  athleteId: string;
  displayName: string;
  lastLogDate?: DateKey;
  missedRuns7d: number;
  plannedRuns7d: number;
  completedRuns7d: number;
  unreadMessages: number;
  unreadComments: number;
  /** Strength sessions in the last 7 days, and strength workouts planned for them (D-123). Never a missed run. Absent when none. */
  strengthSessions7d?: number;
  strengthPlanned7d?: number;
  /** How many injuries are open. Absent from a row written before injuries existed, which reads as none. */
  openInjuries?: number;
  /** The worst severity among the open injuries. Absent when none are open. */
  worstInjury?: InjurySeverity;
  updatedAt: number;
};

/** The expiry for an invitation created at `createdAt`. */
export function invitationExpiresAt(createdAt: number): number {
  return createdAt + INVITATION_LIFETIME_MS;
}

/** The status an invitation has at `now`: a pending invitation past its expiry is expired. */
export function invitationStatusAt(invitation: Pick<Invitation, "status" | "expiresAt">, now: number): InvitationStatus {
  if (invitation.status === "pending" && now >= invitation.expiresAt) return "expired";
  return invitation.status;
}

/** Why an athlete may not accept an invitation, or null when they may. */
export type AcceptBlock = "revoked" | "accepted" | "expired" | "already-has-coach";

export function invitationAcceptBlock(
  invitation: Pick<Invitation, "status" | "expiresAt">,
  now: number,
  athleteHasCoach: boolean,
): AcceptBlock | null {
  if (invitation.status === "revoked") return "revoked";
  if (invitation.status === "accepted") return "accepted";
  if (invitationStatusAt(invitation, now) === "expired") return "expired";
  if (athleteHasCoach) return "already-has-coach";
  return null;
}

/** A coach may revoke only an invitation that is still open. */
export function canRevokeInvitation(invitation: Pick<Invitation, "status" | "expiresAt">, now: number): boolean {
  return invitationStatusAt(invitation, now) === "pending";
}
