// Every database path the app uses, in one place. Adapters, Cloud Functions, and the rules tests all
// build paths with these functions, so a path is spelled once (HLD section 9.1, and the storage shapes
// agreed for the data model). The user's own roles and profile paths are in roles.ts and profile.ts.
import { isDateKey, type DateKey } from "@milesstill/shared";

// The user's roles and profile live in their own files. They are re-exported here so every path is
// available from one module, for functions that import only this subpath.
export { userRolesPath } from "./roles";
export { userProfilePath } from "./profile";

// Characters Realtime Database forbids in a key, and the path separator.
const FORBIDDEN_KEY_CHARACTERS = /[.#$[\]/]/;

/** A path segment from an id. Throws on an empty id or one that would change the path. */
function id(value: string, label: string): string {
  if (typeof value !== "string" || value.length === 0 || FORBIDDEN_KEY_CHARACTERS.test(value)) {
    throw new Error(`Invalid ${label} for a database path: ${JSON.stringify(value)}`);
  }
  return value;
}

/** A path segment from a calendar date. Throws on anything that is not a real YYYY-MM-DD date. */
function date(value: DateKey): string {
  if (!isDateKey(value)) throw new Error(`Invalid date for a database path: ${JSON.stringify(value)}`);
  return value;
}

// users and applications as whole lists, for the admin views only. The rules decide who may read them.
export const usersPath = "users";
export const applicationsPath = "applications";

// users/{uid}/status: written by functions only.
export const userStatusPath = (uid: string) => `users/${id(uid, "uid")}/status`;
/** The user's own choices, such as the unit for distances (D-120). */
export const userPreferencesPath = (uid: string) => `users/${id(uid, "uid")}/preferences`;

// applications/{uid}
export const applicationPath = (uid: string) => `applications/${id(uid, "uid")}`;

// coachProfiles/{coachId}
export const coachProfilePath = (coachId: string) => `coachProfiles/${id(coachId, "coachId")}`;

// invitations (the collection, for the coach's own list query) and invitations/{uuid}
export const invitationsPath = "invitations";
export const invitationPath = (invitationId: string) => `invitations/${id(invitationId, "invitationId")}`;

// relationships/{coachId}/{athleteId}, and the reverse index athleteCoach/{athleteId} (a coach id string)
export const relationshipsOfCoachPath = (coachId: string) => `relationships/${id(coachId, "coachId")}`;
export const relationshipPath = (coachId: string, athleteId: string) =>
  `${relationshipsOfCoachPath(coachId)}/${id(athleteId, "athleteId")}`;
export const athleteCoachPath = (athleteId: string) => `athleteCoach/${id(athleteId, "athleteId")}`;

// coachDashboards/{coachId}/{athleteId}: the ClientSummary a function writes
export const coachDashboardPath = (coachId: string) => `coachDashboards/${id(coachId, "coachId")}`;
export const clientSummaryPath = (coachId: string, athleteId: string) =>
  `${coachDashboardPath(coachId)}/${id(athleteId, "athleteId")}`;

// plans/{athleteId}/{planId}: assigned plans only
export const plansPath = (athleteId: string) => `plans/${id(athleteId, "athleteId")}`;
export const planPath = (athleteId: string, planId: string) => `${plansPath(athleteId)}/${id(planId, "planId")}`;

// planDrafts/{coachId}/{planId}: a coach's unassigned plan, visible to that coach only
export const planDraftsPath = (coachId: string) => `planDrafts/${id(coachId, "coachId")}`;
export const planDraftPath = (coachId: string, planId: string) => `${planDraftsPath(coachId)}/${id(planId, "planId")}`;

// workouts/{athleteId}/{date}/{workoutId}: keyed by date so a range is one ordered read
export const workoutsPath = (athleteId: string) => `workouts/${id(athleteId, "athleteId")}`;
export const workoutsDayPath = (athleteId: string, day: DateKey) => `${workoutsPath(athleteId)}/${date(day)}`;
export const workoutPath = (athleteId: string, day: DateKey, workoutId: string) =>
  `${workoutsDayPath(athleteId, day)}/${id(workoutId, "workoutId")}`;

// logs/{athleteId}/{date}/{logId}
export const logsPath = (athleteId: string) => `logs/${id(athleteId, "athleteId")}`;
export const logsDayPath = (athleteId: string, day: DateKey) => `${logsPath(athleteId)}/${date(day)}`;
export const logPath = (athleteId: string, day: DateKey, logId: string) => `${logsDayPath(athleteId, day)}/${id(logId, "logId")}`;
// Strength sessions sit beside runs, never inside `logs` (D-123).
export const strengthSessionsPath = (athleteId: string) => `strengthSessions/${id(athleteId, "athleteId")}`;
export const strengthSessionsDayPath = (athleteId: string, day: DateKey) => `${strengthSessionsPath(athleteId)}/${date(day)}`;
export const strengthSessionPath = (athleteId: string, day: DateKey, sessionId: string) =>
  `${strengthSessionsDayPath(athleteId, day)}/${id(sessionId, "sessionId")}`;

// The athlete's notes on a day's run: how it felt, and a comment. One record per day, kept apart from the logs so it can
// be written before the run is imported (D-111).
export const reflectionsPath = (athleteId: string) => `reflections/${id(athleteId, "athleteId")}`;
export const reflectionPath = (athleteId: string, day: DateKey) => `${reflectionsPath(athleteId)}/${date(day)}`;

// injuries/{athleteId}/{injuryId}: an injury as it stands. injuryUpdates/{athleteId}/{injuryId}/{updateId}: its history (D-116).
export const injuriesPath = (athleteId: string) => `injuries/${id(athleteId, "athleteId")}`;
export const injuryPath = (athleteId: string, injuryId: string) => `${injuriesPath(athleteId)}/${id(injuryId, "injuryId")}`;
export const injuryUpdatesPath = (athleteId: string, injuryId: string) =>
  `injuryUpdates/${id(athleteId, "athleteId")}/${id(injuryId, "injuryId")}`;
export const injuryUpdatePath = (athleteId: string, injuryId: string, updateId: string) =>
  `${injuryUpdatesPath(athleteId, injuryId)}/${id(updateId, "updateId")}`;

// conversations/{athleteId}/meta and conversations/{athleteId}/messages/{messageId}
export const conversationMetaPath = (athleteId: string) => `conversations/${id(athleteId, "athleteId")}/meta`;
export const conversationMessagesPath = (athleteId: string) => `conversations/${id(athleteId, "athleteId")}/messages`;
export const messagePath = (athleteId: string, messageId: string) =>
  `${conversationMessagesPath(athleteId)}/${id(messageId, "messageId")}`;

// comments/{athleteId}/{logId}/{commentId}
export const logCommentsPath = (athleteId: string, logId: string) =>
  `comments/${id(athleteId, "athleteId")}/${id(logId, "logId")}`;
export const logCommentPath = (athleteId: string, logId: string, commentId: string) =>
  `${logCommentsPath(athleteId, logId)}/${id(commentId, "commentId")}`;

// notifications/{uid}/{notificationId}
export const notificationsPath = (uid: string) => `notifications/${id(uid, "uid")}`;

// Agent keys (D-124). Functions only: the `private` tree and the bookkeeping below have no client rule, so they are denied.
export const agentKeysPath = (uid: string) => `private/agentKeys/${id(uid, "uid")}`;
export const agentKeyPath = (uid: string, keyId: string) => `${agentKeysPath(uid)}/${id(keyId, "keyId")}`;
export const agentKeyIndexPath = (keyId: string) => `private/agentKeyIndex/${id(keyId, "keyId")}`;
export const agentAuditPath = (uid: string) => `auditLog/${id(uid, "uid")}`;
export const agentIdempotencyPath = (uid: string, key: string) => `idempotency/${id(uid, "uid")}/${id(key, "idempotencyKey")}`;
export const agentRateLimitPath = (keyId: string, window: string) => `rateLimits/${id(keyId, "keyId")}/${id(window, "window")}`;
export const notificationPath = (uid: string, notificationId: string) =>
  `${notificationsPath(uid)}/${id(notificationId, "notificationId")}`;

// garminStatus/{athleteId} (readable by the athlete and their coach; no secrets)
export const garminStatusPath = (athleteId: string) => `garminStatus/${id(athleteId, "athleteId")}`;

// private/garmin/{athleteId}: the encrypted key. Functions only. No client rule may grant read access.
export const privateGarminPath = (athleteId: string) => `private/garmin/${id(athleteId, "athleteId")}`;

// raceEvents/{athleteId}/{eventId} and its checkIns/{checkInId} child path
export const raceEventsPath = (athleteId: string) => `raceEvents/${id(athleteId, "athleteId")}`;
export const raceEventPath = (athleteId: string, eventId: string) => `${raceEventsPath(athleteId)}/${id(eventId, "eventId")}`;
export const raceCheckInsPath = (athleteId: string, eventId: string) => `${raceEventPath(athleteId, eventId)}/checkIns`;
export const raceCheckInPath = (athleteId: string, eventId: string, checkInId: string) =>
  `${raceCheckInsPath(athleteId, eventId)}/${id(checkInId, "checkInId")}`;

// raceEventOwner/{eventId}: the athlete id, so the rules can find an event's athlete. Functions write it on create.
export const raceEventOwnerPath = (eventId: string) => `raceEventOwner/${id(eventId, "eventId")}`;

// raceLinks/{uuid}: functions only
export const raceLinkPath = (linkId: string) => `raceLinks/${id(linkId, "linkId")}`;

// raceComments/{eventId}/{commentId}
export const raceCommentsPath = (eventId: string) => `raceComments/${id(eventId, "eventId")}`;
export const raceCommentPath = (eventId: string, commentId: string) =>
  `${raceCommentsPath(eventId)}/${id(commentId, "commentId")}`;

// raceCommentLimits/{linkId}: the rate-limit window for follower comments. Functions only (RISK-008).
export const raceCommentLimitPath = (linkId: string) => `raceCommentLimits/${id(linkId, "linkId")}`;
