// Public API of @milestill/coaching. See README.md for what this package owns.
export {
  INVITATION_LIFETIME_MS,
  INVITATION_STATUSES,
  RELATIONSHIP_STATUSES,
  canRevokeInvitation,
  invitationAcceptBlock,
  invitationExpiresAt,
  invitationStatusAt,
  type AcceptBlock,
  type ClientSummary,
  type CoachProfile,
  type Invitation,
  type InvitationStatus,
  type Offering,
  type Relationship,
  type RelationshipStatus,
} from "./model/records";
export { coachingCallableNames, type CoachingCallables } from "./contracts";
