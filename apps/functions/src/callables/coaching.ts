// Coaching callables (contract: packages/coaching/src/contracts.ts).
import { HttpsError } from "firebase-functions/https";
import {
  canRevokeInvitation,
  invitationAcceptBlock,
  invitationExpiresAt,
  invitationStatusAt,
  type AcceptBlock,
  type Invitation,
  type Relationship,
} from "@milesstill/coaching/model";
import type { CoachingCallables } from "@milesstill/coaching/contracts";
import { athleteCoachPath, clientSummaryPath, invitationPath, relationshipPath } from "@milesstill/firebase/paths";
import type { Role } from "@milesstill/identity/roles";
import type { UserStatus } from "@milesstill/identity/model/records";
import { syncClaims } from "../lib/claims";
import { transactFrom } from "../lib/transactions";
import { callableDefiner } from "../lib/callable";
import { clean, displayNameOf, readAccountState, uidOf, writeAccountState } from "../lib/accounts";
import type { RefLike } from "../lib/deps";
import { failedPrecondition, notFound, permissionDenied } from "../lib/errors";
import * as v from "../lib/validate";
import { access } from "../policy";

const define = callableDefiner<CoachingCallables>();

/** The refusal for an invitation that cannot be accepted. The text says why, and never shows other people's data. */
function acceptBlockError(block: AcceptBlock): HttpsError {
  switch (block) {
    case "revoked":
      return failedPrecondition("This invitation was revoked by the coach.");
    case "accepted":
      return failedPrecondition("This invitation has already been used.");
    case "expired":
      return failedPrecondition("This invitation has expired. Ask your coach for a new one.");
    case "already-has-coach":
      return failedPrecondition("You already have a coach.");
  }
}

export const createInvitation = define("createInvitation", {
  access: access.createInvitation,
  parse: (data) => {
    const input = v.requireObject(data);
    return { athleteLabel: v.optionalString(input, "athleteLabel", { max: 100 }) };
  },
  run: async ({ athleteLabel }, caller, deps) => {
    const coachId = uidOf(caller);
    const coachDisplayName = await displayNameOf(deps, coachId, "Coach");
    const createdAt = deps.now();
    const id = deps.newId();
    const invitation: Invitation = {
      id,
      coachId,
      coachDisplayName,
      athleteLabel: athleteLabel?.trim() || undefined,
      status: "pending",
      createdAt,
      expiresAt: invitationExpiresAt(createdAt),
    };
    await deps.db.ref(invitationPath(id)).set(clean(invitation));
    return { invitationId: id, expiresAt: invitation.expiresAt };
  },
});

export const revokeInvitation = define("revokeInvitation", {
  access: access.revokeInvitation,
  parse: (data) => ({ invitationId: v.requireUuid(v.requireObject(data), "invitationId") }),
  run: async ({ invitationId }, caller, deps) => {
    const coachId = uidOf(caller);
    const ref = deps.db.ref(invitationPath(invitationId));
    const existing = (await ref.get()).val() as Invitation | null;
    if (!existing) throw notFound("This invitation was not found.");
    if (existing.coachId !== coachId) throw permissionDenied("Only the coach who created this invitation can revoke it.");

    // The status check and the write are one transaction, so a revoke and an accept cannot both succeed.
    const now = deps.now();
    const result = await transactFrom(ref, existing, (current: Invitation | null) => {
      if (!current || !canRevokeInvitation(current, now)) return undefined;
      return { ...current, status: "revoked" as const };
    });
    if (!result.committed) {
      if (!result.snapshot.exists()) throw notFound("This invitation was not found.");
      throw failedPrecondition("Only a pending invitation can be revoked.");
    }
    return { status: "revoked" };
  },
});

export const getInvitationPreview = define("getInvitationPreview", {
  access: access.getInvitationPreview,
  parse: (data) => ({ invitationId: v.requireUuid(v.requireObject(data), "invitationId") }),
  run: async ({ invitationId }, _caller, deps) => {
    const invitation = (await deps.db.ref(invitationPath(invitationId)).get()).val() as Invitation | null;
    if (!invitation) throw notFound("This invitation was not found.");
    // Only these four fields leave the function. The coach's id and the athlete's details stay on the server.
    return {
      coachDisplayName: invitation.coachDisplayName,
      ...(invitation.athleteLabel ? { athleteLabel: invitation.athleteLabel } : {}),
      status: invitationStatusAt(invitation, deps.now()),
      expiresAt: invitation.expiresAt,
    };
  },
});

/** Releases a claim this call made, so a failed accept can be retried. Errors are ignored: the original error is the one to report. */
async function releaseCoachClaim(ref: RefLike, coachId: string): Promise<void> {
  await transactFrom(ref, coachId, (current) => (current === coachId ? null : undefined)).catch(() => undefined);
}

async function releaseInvitationClaim(ref: RefLike, athleteId: string): Promise<void> {
  await transactFrom(ref, null, (current: Invitation | null) => {
    if (!current || current.acceptedBy !== athleteId) return undefined;
    const { acceptedBy: _by, acceptedAt: _at, ...pending } = current;
    return { ...pending, status: "pending" as const };
  }).catch(() => undefined);
}

export const acceptInvitation = define("acceptInvitation", {
  access: access.acceptInvitation,
  parse: (data) => ({ invitationId: v.requireUuid(v.requireObject(data), "invitationId") }),
  run: async ({ invitationId }, caller, deps) => {
    const athleteId = uidOf(caller);
    const now = deps.now();
    const invitationRef = deps.db.ref(invitationPath(invitationId));
    const coachRef = deps.db.ref(athleteCoachPath(athleteId));

    const invitation = (await invitationRef.get()).val() as Invitation | null;
    if (!invitation) throw notFound("This invitation was not found.");
    if (invitation.coachId === athleteId) throw failedPrecondition("You cannot accept your own invitation.");
    // A coach link only counts while its relationship is active. A link left behind by an accept that failed
    // part way has no relationship, so it is stale and does not block a new accept.
    const staleCoachId = ((await coachRef.get()).val() as string | null) ?? null;
    if (staleCoachId) {
      const link = (await deps.db.ref(relationshipPath(staleCoachId, athleteId)).get()).val() as Relationship | null;
      if (link?.status === "active") throw acceptBlockError("already-has-coach");
    }
    const early = invitationAcceptBlock(invitation, now, false);
    if (early) throw acceptBlockError(early);

    // Database transactions work on one path at a time, so the atomic step is two claims, each a
    // transaction: the athlete's coach slot (one coach per athlete) and the invitation (single use).
    // The relationship and the role are then one multi-location update.
    const coachClaim = await coachRef.transaction((current) =>
      current === null || current === undefined || current === staleCoachId ? invitation.coachId : undefined,
    );
    if (!coachClaim.committed) throw acceptBlockError("already-has-coach");

    const invitationClaim = await transactFrom(invitationRef, invitation, (current: Invitation | null) => {
      if (!current || invitationAcceptBlock(current, now, false) !== null) return undefined;
      return clean({ ...current, status: "accepted", acceptedBy: athleteId, acceptedAt: now });
    });
    if (!invitationClaim.committed) {
      await releaseCoachClaim(coachRef, invitation.coachId);
      const latest = invitationClaim.snapshot.val() as Invitation | null;
      if (!latest) throw notFound("This invitation was not found.");
      throw acceptBlockError(invitationAcceptBlock(latest, now, false) ?? "accepted");
    }

    let roles: Role[];
    let status: UserStatus;
    try {
      // Everything after the claims is inside the try, so any failure releases both claims and leaves no half-accepted link.
      const account = await readAccountState(deps.db, athleteId);
      // The athlete role is added. A new account with no status becomes active. Pending and active stay as they are.
      roles = [...new Set([...account.roles, "athlete" as const])];
      status = account.status ?? "active";
      const relationship: Relationship = {
        coachId: invitation.coachId,
        athleteId,
        athleteDisplayName: await displayNameOf(deps, athleteId, "Athlete"),
        status: "active",
        startedAt: now,
      };
      await writeAccountState({ db: deps.db }, athleteId, { roles, status }, { [relationshipPath(invitation.coachId, athleteId)]: relationship });
    } catch (error) {
      await releaseInvitationClaim(invitationRef, athleteId);
      await releaseCoachClaim(coachRef, invitation.coachId);
      throw error;
    }
    // The database is written. A failure here leaves the claims behind the database until the next
    // role or status change; the athlete can sign out and back in once an admin repairs it.
    await syncClaims(deps.auth, athleteId, roles, status);

    return { coachId: invitation.coachId, coachDisplayName: invitation.coachDisplayName, startedAt: now };
  },
});

export const endRelationship = define("endRelationship", {
  access: access.endRelationship,
  parse: (data) => ({ athleteId: v.requireId(v.requireObject(data), "athleteId") }),
  run: async ({ athleteId }, caller, deps) => {
    const coachId = uidOf(caller);
    const relationship = (await deps.db.ref(relationshipPath(coachId, athleteId)).get()).val() as Relationship | null;
    if (!relationship) throw permissionDenied("This athlete is not on your roster.");
    if (relationship.status !== "active") throw failedPrecondition("This coaching relationship has already ended.");

    // Roles are per account, not per relationship, so no claim changes. The athlete keeps their account and data.
    const endedAt = deps.now();
    const updates: Record<string, unknown> = {
      [relationshipPath(coachId, athleteId)]: { ...relationship, status: "ended", endedAt },
    };
    if ((await deps.db.ref(athleteCoachPath(athleteId)).get()).val() === coachId) {
      updates[athleteCoachPath(athleteId)] = null;
    }
    // The coach's dashboard row goes with the relationship, so the athlete leaves the coach's list (HLD 9.1).
    updates[clientSummaryPath(coachId, athleteId)] = null;
    await deps.db.ref().update(clean(updates));
    return { status: "ended", endedAt };
  },
});
