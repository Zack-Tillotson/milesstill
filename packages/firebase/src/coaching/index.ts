// The coaching adapter: implements the coaching ports over the database and the coaching callables.
import type { FirebaseApp } from "firebase/app";
import { getDatabase } from "firebase/database";
import type { CoachingPorts, RelationshipPort } from "@milesstill/coaching";
import type { DataDeps } from "../data";
import { callCoaching } from "../callables";
import { createClientSummaryPort } from "./clientSummaryPort";
import { createCoachProfilePort } from "./coachProfilePort";
import { createInvitationPort } from "./invitationPort";
import { toError } from "./errors";

/** The ports for a signed-in user. Used by the signed-in pages (`DataProviders`). */
export function createCoachingPorts(deps: DataDeps): CoachingPorts {
  return {
    invitations: createInvitationPort(deps.app, deps.db),
    clients: createClientSummaryPort(deps.app, deps.db),
    profiles: createCoachProfilePort(deps.app, deps.db),
    relationships: createRelationshipPort(deps.app),
  };
}

/** Coach. Ends a relationship through the `endRelationship` callable; the function checks the coach. */
function createRelationshipPort(app: FirebaseApp): RelationshipPort {
  return {
    async end(athleteId) {
      await callCoaching(app, "endRelationship", { athleteId }).catch((error) => Promise.reject(toError(error)));
    },
  };
}

const signedInOnly = (): Error => new Error("Sign in to use this.");

/**
 * The ports for public pages (invitation preview and the public profile), with no signed-in user.
 * Signed-in operations fail with a message rather than reaching the database.
 */
export function createCoachingPublicPorts(app: FirebaseApp): CoachingPorts {
  const db = getDatabase(app);
  const invitations = createInvitationPort(app, db);
  return {
    invitations: {
      preview: invitations.preview,
      accept: invitations.accept,
      create: () => Promise.reject(signedInOnly()),
      revoke: () => Promise.reject(signedInOnly()),
      subscribe: (_coachId, _onChange, onError) => {
        onError?.(signedInOnly());
        return () => undefined;
      },
    },
    clients: {
      subscribe: (_coachId, _onChange, onError) => {
        onError?.(toError(signedInOnly()));
        return () => undefined;
      },
    },
    profiles: createCoachProfilePort(app, db),
    relationships: {
      end: () => Promise.reject(signedInOnly()),
    },
  };
}
