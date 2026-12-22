// The invitation port over the database and the coaching callables.
import type { FirebaseApp } from "firebase/app";
import { onValue, orderByChild, equalTo, query, ref, type Database } from "firebase/database";
import { callCoaching } from "../callables";
import { invitationsPath } from "../paths";
import { parseInvitation, type Invitation, type InvitationPort, type InvitationPreview } from "@milesstill/coaching";
import { isNotFound, toError } from "./errors";

export function createInvitationPort(app: FirebaseApp, db: Database): InvitationPort {
  return {
    async preview(invitationId) {
      try {
        return await callCoaching(app, "getInvitationPreview", { invitationId }) satisfies InvitationPreview;
      } catch (error) {
        if (isNotFound(error)) return null;
        throw toError(error);
      }
    },

    accept: (invitationId) => callCoaching(app, "acceptInvitation", { invitationId }).catch((error) => Promise.reject(toError(error))),

    create: (input) => callCoaching(app, "createInvitation", input).catch((error) => Promise.reject(toError(error))),

    revoke: async (invitationId) => {
      await callCoaching(app, "revokeInvitation", { invitationId }).catch((error) => Promise.reject(toError(error)));
    },

    subscribe(coachId, onChange, onError) {
      // The coach reads the invitations they created. The rules allow this query (see the coaching notes).
      const coachQuery = query(ref(db, invitationsPath), orderByChild("coachId"), equalTo(coachId));
      return onValue(
        coachQuery,
        (snapshot) => {
          const value = snapshot.val() as Record<string, unknown> | null;
          const list: Invitation[] = [];
          for (const [id, entry] of Object.entries(value ?? {})) {
            const invitation = parseInvitation(id, entry);
            if (invitation) list.push(invitation);
          }
          onChange(list);
        },
        (error) => onError?.(toError(error)),
      );
    },
  };
}
