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

export const ACCEPT_GENERIC_ERROR = "We could not add you to this coach. Ask your coach for a new invitation, or try again.";

// The refusals the accept function makes on purpose. Each has a message written for the athlete.
const REFUSAL_CODE = /(^|\/)(failed-precondition|permission-denied|not-found|invalid-argument|resource-exhausted)$/;

/**
 * The message for a failed accept. A deliberate refusal from the server ("This invitation has expired.") is shown as
 * it is. Anything else, such as a network error or an unexpected server error, gets the generic text.
 */
export function acceptErrorMessage(error: unknown): string {
  const code = (error as { code?: unknown } | null)?.code;
  const message = (error as { message?: unknown } | null)?.message;
  const refusal = typeof code === "string" && REFUSAL_CODE.test(code);
  return refusal && typeof message === "string" && message.trim() !== "" ? message : ACCEPT_GENERIC_ERROR;
}

/** The message for a failed coach action. A deliberate refusal from the server is shown as it is; anything else gets `fallback`. */
export function actionErrorMessage(error: unknown, fallback: string): string {
  const code = (error as { code?: unknown } | null)?.code;
  const message = (error as { message?: unknown } | null)?.message;
  const refusal = typeof code === "string" && REFUSAL_CODE.test(code);
  return refusal && typeof message === "string" && message.trim() !== "" ? message : fallback;
}
