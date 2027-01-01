// Every database path the app uses, in one place. Adapters, Cloud Functions, and the rules tests all
// build paths with these functions, so a path is spelled once (HLD section 9.1, and the storage shapes
// agreed for the data model). The user's own roles and profile paths are in roles.ts and profile.ts.
import { isDateKey, type DateKey } from "@milesstill/shared";

// The user's roles and profile live in their own files. They are re-exported here so every path is
// available from one module, for functions that import only this subpath.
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

// users as a whole list, for the admin views only. The rules decide who may read it.
export const usersPath = "users";

/** The user's own choices, such as the unit for distances (D-120). */
export const userPreferencesPath = (uid: string) => `users/${id(uid, "uid")}/preferences`;

// plan/{uid}: the owner's one plan (ADR-027). Written by the savePlan callable only.
export const planPath = (uid: string) => `plan/${id(uid, "uid")}`;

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

// The athlete's diary entry for a day: how it felt, what they wrote, and photos. One record per day, kept apart from the logs so
// it can be written before the run is imported (D-111). The path predates the diary, and is kept so no data moves.
export const reflectionsPath = (athleteId: string) => `reflections/${id(athleteId, "athleteId")}`;
export const reflectionPath = (athleteId: string, day: DateKey) => `${reflectionsPath(athleteId)}/${date(day)}`;

// injuries/{athleteId}/{injuryId}: an injury as it stands. injuryUpdates/{athleteId}/{injuryId}/{updateId}: its history (D-116).
export const injuriesPath = (athleteId: string) => `injuries/${id(athleteId, "athleteId")}`;
export const injuryPath = (athleteId: string, injuryId: string) => `${injuriesPath(athleteId)}/${id(injuryId, "injuryId")}`;
export const injuryUpdatesPath = (athleteId: string, injuryId: string) =>
  `injuryUpdates/${id(athleteId, "athleteId")}/${id(injuryId, "injuryId")}`;
export const injuryUpdatePath = (athleteId: string, injuryId: string, updateId: string) =>
  `${injuryUpdatesPath(athleteId, injuryId)}/${id(updateId, "updateId")}`;

// drinks/{athleteId}/{date}: the drinks logged for a day, for the drinks chart in the diary. Written by the athlete.
export const drinksPath = (athleteId: string) => `drinks/${id(athleteId, "athleteId")}`;
export const drinkPath = (athleteId: string, day: DateKey) => `${drinksPath(athleteId)}/${date(day)}`;

// weights/{athleteId}/{date}: the weight on a day, in kilograms (the weight check-in in the diary). Written by the athlete.
export const weightsPath = (athleteId: string) => `weights/${id(athleteId, "athleteId")}`;
export const weightPath = (athleteId: string, day: DateKey) => `${weightsPath(athleteId)}/${date(day)}`;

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

// garminStatus/{athleteId} (readable by the owner; no secrets)
export const garminStatusPath = (athleteId: string) => `garminStatus/${id(athleteId, "athleteId")}`;

// private/garmin/{athleteId}: the encrypted key. Functions only. No client rule may grant read access.
export const privateGarminPath = (athleteId: string) => `private/garmin/${id(athleteId, "athleteId")}`;

// race/{uid}: the owner's one race (ADR-027). Written by the saveRaceEvent callable only. Its checkIns/{checkInId} child is
// the owner's manual check-ins.
export const racePath = (uid: string) => `race/${id(uid, "uid")}`;
export const raceCheckInsPath = (uid: string) => `${racePath(uid)}/checkIns`;
export const raceCheckInPath = (uid: string, checkInId: string) => `${raceCheckInsPath(uid)}/${id(checkInId, "checkInId")}`;

// raceLinks/{uuid} = { athleteId }: functions only. It maps a follower's link to the owner's race.
export const raceLinkPath = (linkId: string) => `raceLinks/${id(linkId, "linkId")}`;

// raceComments/{uid}/{commentId}: follower comments on the owner's race. Functions write them; the owner reads them.
export const raceCommentsPath = (uid: string) => `raceComments/${id(uid, "uid")}`;
export const raceCommentPath = (uid: string, commentId: string) => `${raceCommentsPath(uid)}/${id(commentId, "commentId")}`;

// raceCommentLimits/{linkId}: the rate-limit window for follower comments. Functions only (RISK-008).
export const raceCommentLimitPath = (linkId: string) => `raceCommentLimits/${id(linkId, "linkId")}`;
