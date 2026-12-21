// Pure helpers for invitation screens (FR-004). The rules themselves are in records.ts.
import { canRevokeInvitation, invitationStatusAt, type Invitation, type InvitationStatus } from "./records";

export const ATHLETE_LABEL_MAX = 100;

/** Trim a label for the invitation. Returns undefined for blank, and the trimmed text cut to the limit otherwise. */
export function cleanAthleteLabel(raw: string): string | undefined {
  const text = raw.trim().replace(/\s+/g, " ");
  return text === "" ? undefined : text.slice(0, ATHLETE_LABEL_MAX);
}

/** The invitation with its status as it is at `now` (a pending one past expiry reads as expired). */
export type InvitationRow = Invitation & { derivedStatus: InvitationStatus; revocable: boolean };

/** Newest first, each with the derived status and whether it can still be revoked. */
export function invitationRows(invitations: readonly Invitation[], now: number): InvitationRow[] {
  return [...invitations]
    .sort((a, b) => b.createdAt - a.createdAt || a.id.localeCompare(b.id))
    .map((invitation) => ({
      ...invitation,
      derivedStatus: invitationStatusAt(invitation, now),
      revocable: canRevokeInvitation(invitation, now),
    }));
}

/** What the invitee sees. */
export type PreviewState = "valid" | "expired" | "revoked" | "accepted";

export function previewState(preview: { status: InvitationStatus; expiresAt: number }, now: number): PreviewState {
  const status = invitationStatusAt(preview, now);
  return status === "pending" ? "valid" : status;
}
