// The Cloud Functions for the summary triggers, the notification triggers, and the scheduled import. Each is a
// thin wrapper: it takes the event, builds the production deps, and calls a handler that tests can call directly.
import { onValueCreated, onValueWritten } from "firebase-functions/v2/database";
import { onSchedule } from "firebase-functions/v2/scheduler";
import { productionDeps } from "./lib/deps";
import { refreshClientSummary, removeClientSummary } from "./summary/refresh";
import { handleCommentCreated, handleInjuryUpdateCreated, handleMessageCreated, handleNoteWritten, type NoteValue } from "./notifications/handlers";
import { importConnectedAthletes } from "./garmin/importConnected";
import type { Relationship } from "@milesstill/coaching";

/** A relationship that is active gets its summary row (creation). One that ends, or is removed, loses it. */
export async function handleRelationshipWritten(
  params: { coachId: string; athleteId: string },
  after: Relationship | null,
  deps: Parameters<typeof refreshClientSummary>[0] & Parameters<typeof removeClientSummary>[0],
): Promise<void> {
  if (after?.status === "active") {
    await refreshClientSummary(deps, params.athleteId, params.coachId);
    return;
  }
  await removeClientSummary(deps, params.athleteId, params.coachId);
}

/** A log, workout, message or comment changed: the athlete's summary for their coach is recomputed. */
const refreshFor = (athleteId: string) => refreshClientSummary(productionDeps(), athleteId);

export const refreshSummaryOnLog = onValueWritten("/logs/{athleteId}/{date}/{logId}", (event) => refreshFor(event.params.athleteId));

export const refreshSummaryOnWorkout = onValueWritten("/workouts/{athleteId}/{date}/{workoutId}", (event) =>
  refreshFor(event.params.athleteId),
);

export const refreshSummaryOnMessage = onValueCreated("/conversations/{athleteId}/messages/{messageId}", (event) =>
  refreshFor(event.params.athleteId),
);

export const refreshSummaryOnComment = onValueCreated("/comments/{athleteId}/{logId}/{commentId}", (event) =>
  refreshFor(event.params.athleteId),
);

export const refreshSummaryOnInjury = onValueWritten("/injuries/{athleteId}/{injuryId}", (event) => refreshFor(event.params.athleteId));

export const refreshSummaryOnStrength = onValueWritten("/strengthSessions/{athleteId}/{date}/{sessionId}", (event) =>
  refreshFor(event.params.athleteId),
);

export const refreshSummaryOnRelationship = onValueWritten("/relationships/{coachId}/{athleteId}", (event) =>
  handleRelationshipWritten(event.params, (event.data.after.val() ?? null) as Relationship | null, productionDeps()),
);

export const notifyOnMessage = onValueCreated("/conversations/{athleteId}/messages/{messageId}", (event) =>
  handleMessageCreated(event.params, event.data.val(), productionDeps()),
);

export const notifyOnComment = onValueCreated("/comments/{athleteId}/{logId}/{commentId}", (event) =>
  handleCommentCreated(event.params, event.data.val(), productionDeps()),
);

export const notifyOnInjuryUpdate = onValueCreated("/injuryUpdates/{athleteId}/{injuryId}/{updateId}", (event) =>
  handleInjuryUpdateCreated(event.params, event.data.val(), productionDeps()),
);

export const notifyOnNote = onValueWritten("/reflections/{athleteId}/{date}", (event) =>
  handleNoteWritten(
    event.params,
    (event.data.before.val() ?? null) as NoteValue | null,
    (event.data.after.val() ?? null) as NoteValue | null,
    productionDeps(),
  ),
);

/** Every hour (ADR-009, OQ-16). Each connected athlete is imported in its own try/catch. */
export const importGarminActivities = onSchedule({ schedule: "every 60 minutes", timeoutSeconds: 540 }, () =>
  importConnectedAthletes(productionDeps()).then(() => undefined),
);
