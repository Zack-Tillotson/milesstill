// The writes an agent makes for an athlete (D-124). Each one runs the same pure rules the app's form runs, and writes the same
// record to the same path. The database rules are not consulted (the Admin SDK), so each rule the rules leave out is checked
// here: the manual-only rule, the day, the relationship, and the field limits the rules are looser than.
import {
  checkComment,
  checkMessageText,
  messageRecord,
  metaAfterMessage,
} from "@milesstill/messaging/model";
import {
  type Feeling,
  type NotesForm,
  editRunLog,
  editStrengthSession,
  hasErrors,
  newManualStrengthSession,
  newRunLog,
  notesFromForm,
  validateNotes,
  validateRunLog,
  validateStrengthInput,
  type HeartRateZone,
  type RunLog,
  type StrengthSession,
} from "@milesstill/training/model";
import { MAX_CHECK_IN_NOTE_LENGTH, MAX_CHECK_IN_PLACE_LENGTH } from "@milesstill/race-day/model/checkInForm";
import { healInjury, isSeverity, reportInjury, updateInjury, validateReport, validateUpdate, type Injury, type InjuryUpdate, type Severity } from "@milesstill/wellbeing/model";
import type { DateKey } from "@milesstill/shared";
import { conversationMetaPath, injuryPath, injuryUpdatePath, logCommentPath, logPath, messagePath, raceCheckInPath, raceEventPath, reflectionPath, strengthSessionPath, userProfilePath } from "@milesstill/firebase/paths";
import type { Deps } from "../../lib/deps";
import { clean } from "../../lib/accounts";
import { ApiError, underRules } from "../errors";
import { latestAllowedDay, objectBody, requireActiveRelationship } from "./common";

const MAX_NAME = 80;

/** Form errors as one readable message, so an agent can show it. Field names are kept. */
function refuse(errors: Record<string, string | undefined>): never {
  const messages = Object.entries(errors)
    .filter(([, message]) => message)
    .map(([field, message]) => `${field}: ${message}`);
  throw new ApiError(422, "invalid", messages.join(" "));
}

function optionalNumber(value: unknown, name: string): number | undefined {
  if (value === undefined || value === null) return undefined;
  if (typeof value !== "number" || !Number.isFinite(value)) throw new ApiError(400, "invalid-argument", `${name} must be a number.`);
  return value;
}

function optionalText(value: unknown, name: string, max: number): string | undefined {
  if (value === undefined || value === null) return undefined;
  if (typeof value !== "string") throw new ApiError(400, "invalid-argument", `${name} must be text.`);
  return value.length > max ? value.slice(0, max) : value;
}

// ---- Runs ---------------------------------------------------------------------------------------------------------------

export async function createRun(deps: Deps, athleteId: string, body: unknown): Promise<RunLog> {
  const input = objectBody(body);
  const date = input.date as DateKey;
  const form = {
    date,
    distanceMetres: optionalNumber(input.distanceMetres, "distanceMetres") ?? null,
    durationSeconds: optionalNumber(input.durationSeconds, "durationSeconds") ?? null,
    zone: (optionalNumber(input.zone, "zone") ?? null) as HeartRateZone | null,
    feeling: (optionalNumber(input.feeling, "feeling") ?? null) as Feeling | null,
    comment: optionalText(input.comment, "comment", 2000) ?? null,
  };
  const errors = validateRunLog(form, latestAllowedDay(deps)) as Record<string, string | undefined>;
  if (hasErrors(errors as never)) refuse(errors);
  const id = deps.newId();
  const log = newRunLog(
    {
      athleteId,
      date,
      distanceMetres: form.distanceMetres as number,
      durationSeconds: form.durationSeconds as number,
      zone: form.zone ?? undefined,
      feeling: form.feeling ?? undefined,
      comment: form.comment?.trim() || undefined,
    },
    id,
    deps.now(),
  );
  await deps.db.ref(logPath(athleteId, date, id)).set(clean(log));
  return log;
}

/** A manual run, read at its path. An imported run is changed in Garmin, so it is refused here (D-118). */
async function manualRun(deps: Deps, athleteId: string, date: DateKey, id: string): Promise<RunLog> {
  const log = (await deps.db.ref(logPath(athleteId, date, id)).get()).val() as RunLog | null;
  if (!log) throw new ApiError(404, "not-found", "That run was not found.");
  if (log.source !== "manual") throw new ApiError(422, "rule-violation", "A run imported from Garmin is changed in Garmin.");
  return { ...log, id, date };
}

export async function changeRun(deps: Deps, athleteId: string, date: DateKey, id: string, body: unknown): Promise<RunLog> {
  const patch = objectBody(body);
  const current = await manualRun(deps, athleteId, date, id);
  const next = underRules(() =>
    editRunLog(
      current,
      {
        distanceMetres: optionalNumber(patch.distanceMetres, "distanceMetres"),
        durationSeconds: optionalNumber(patch.durationSeconds, "durationSeconds"),
        zone: patch.zone === null ? null : (optionalNumber(patch.zone, "zone") as HeartRateZone | undefined),
        feeling: patch.feeling === null ? null : (optionalNumber(patch.feeling, "feeling") as Feeling | undefined),
        comment: patch.comment === null ? null : optionalText(patch.comment, "comment", 2000),
      },
      deps.now(),
    ),
  );
  const errors = validateRunLog(
    { date, distanceMetres: next.distanceMetres, durationSeconds: next.durationSeconds, zone: next.zone ?? null, feeling: next.feeling ?? null, comment: next.comment ?? null },
    latestAllowedDay(deps),
  ) as Record<string, string | undefined>;
  if (hasErrors(errors as never)) refuse(errors);
  await deps.db.ref(logPath(athleteId, date, id)).set(clean(next));
  return next;
}

export async function removeRun(deps: Deps, athleteId: string, date: DateKey, id: string): Promise<void> {
  await manualRun(deps, athleteId, date, id);
  await deps.db.ref(logPath(athleteId, date, id)).remove();
}

// ---- Strength -----------------------------------------------------------------------------------------------------------

export async function createStrength(deps: Deps, athleteId: string, body: unknown): Promise<StrengthSession> {
  const input = objectBody(body);
  const form = strengthForm(input);
  const errors = validateStrengthInput(form);
  if (!errors.ok) refuse(errors.errors as Record<string, string | undefined>);
  const id = deps.newId();
  const session = newManualStrengthSession({ ...form, durationSeconds: form.durationSeconds as number }, { id, athleteId }, deps.now());
  await deps.db.ref(strengthSessionPath(athleteId, form.date, id)).set(clean(session));
  return session;
}

function strengthForm(input: Record<string, unknown>) {
  return {
    date: input.date as DateKey,
    durationSeconds: optionalNumber(input.durationSeconds, "durationSeconds") ?? null,
    name: optionalText(input.name, "name", MAX_NAME),
    zone: (optionalNumber(input.zone, "zone") ?? null) as HeartRateZone | null,
    totalSets: optionalNumber(input.totalSets, "totalSets") ?? null,
    totalReps: optionalNumber(input.totalReps, "totalReps") ?? null,
  };
}

async function manualSession(deps: Deps, athleteId: string, date: DateKey, id: string): Promise<StrengthSession> {
  const session = (await deps.db.ref(strengthSessionPath(athleteId, date, id)).get()).val() as StrengthSession | null;
  if (!session) throw new ApiError(404, "not-found", "That session was not found.");
  if (session.source !== "manual") throw new ApiError(422, "rule-violation", "A session imported from Garmin is changed in Garmin.");
  return { ...session, id, date };
}

export async function changeStrength(deps: Deps, athleteId: string, date: DateKey, id: string, body: unknown): Promise<StrengthSession> {
  const patch = objectBody(body);
  const current = await manualSession(deps, athleteId, date, id);
  const next = underRules(() =>
    editStrengthSession(
      current,
      {
        durationSeconds: optionalNumber(patch.durationSeconds, "durationSeconds"),
        name: patch.name === null ? null : optionalText(patch.name, "name", MAX_NAME),
        zone: patch.zone === null ? null : (optionalNumber(patch.zone, "zone") as HeartRateZone | undefined),
        totalSets: patch.totalSets === null ? null : optionalNumber(patch.totalSets, "totalSets"),
        totalReps: patch.totalReps === null ? null : optionalNumber(patch.totalReps, "totalReps"),
        date: typeof patch.date === "string" ? (patch.date as DateKey) : undefined,
      },
      deps.now(),
    ),
  );
  const check = validateStrengthInput({
    date: next.date,
    durationSeconds: next.durationSeconds,
    name: next.name,
    zone: next.zone ?? null,
    totalSets: next.totalSets ?? null,
    totalReps: next.totalReps ?? null,
  });
  if (!check.ok) refuse(check.errors as Record<string, string | undefined>);
  // A changed day moves the record: the new day and the old one in one update.
  const writes: Record<string, unknown> = { [strengthSessionPath(athleteId, next.date, id)]: clean(next) };
  if (next.date !== date) writes[strengthSessionPath(athleteId, date, id)] = null;
  await deps.db.ref().update(writes);
  return next;
}

export async function removeStrength(deps: Deps, athleteId: string, date: DateKey, id: string): Promise<void> {
  await manualSession(deps, athleteId, date, id);
  await deps.db.ref(strengthSessionPath(athleteId, date, id)).remove();
}

// ---- Check-in notes -----------------------------------------------------------------------------------------------------

export async function writeNotes(deps: Deps, athleteId: string, date: DateKey, body: unknown): Promise<{ notes: object | null }> {
  const input = objectBody(body);
  const feeling = (optionalNumber(input.feeling, "feeling") ?? null) as Feeling | null;
  const comment = optionalText(input.comment, "comment", 2000) ?? "";
  const form: NotesForm = { feeling, comment, attachments: [] };
  const errors = validateNotes(form);
  if (Object.values(errors).some(Boolean)) refuse(errors as Record<string, string | undefined>);
  const notes = notesFromForm(form);
  if (!notes) {
    await deps.db.ref(reflectionPath(athleteId, date)).remove();
    return { notes: null };
  }
  const record = { ...notes, updatedAt: deps.now() };
  await deps.db.ref(reflectionPath(athleteId, date)).set(clean(record));
  return { notes: record };
}

// ---- Injuries -----------------------------------------------------------------------------------------------------------

function injuryRecord(injury: Injury): Record<string, unknown> {
  const { id: _id, athleteId: _athleteId, ...rest } = injury;
  return clean(rest) as Record<string, unknown>;
}

function updateRecord(update: InjuryUpdate): Record<string, unknown> {
  const { id: _id, injuryId: _injuryId, ...rest } = update;
  return clean(rest) as Record<string, unknown>;
}

export async function reportInjuryFor(deps: Deps, athleteId: string, body: unknown): Promise<Injury> {
  const input = objectBody(body);
  const severity = input.severity;
  const form = {
    title: typeof input.title === "string" ? input.title : "",
    severity: isSeverity(severity) ? severity : null,
    startedOn: typeof input.startedOn === "string" ? input.startedOn : "",
    note: optionalText(input.note, "note", 2000) ?? "",
    attachments: [] as never[],
  };
  const errors = validateReport(form, latestAllowedDay(deps));
  if (Object.values(errors).some(Boolean)) refuse(errors as Record<string, string | undefined>);
  const injuryId = deps.newId();
  const updateId = deps.newId();
  const { injury, update } = reportInjury(
    { title: form.title.trim(), severity: form.severity as Severity, startedOn: form.startedOn as DateKey, note: form.note || undefined },
    { injuryId, updateId },
    athleteId,
    deps.now(),
  );
  await deps.db.ref().update({
    [injuryPath(athleteId, injuryId)]: injuryRecord(injury),
    [injuryUpdatePath(athleteId, injuryId, updateId)]: updateRecord(update),
  });
  return injury;
}

async function openInjury(deps: Deps, athleteId: string, injuryId: string): Promise<Injury> {
  const injury = (await deps.db.ref(injuryPath(athleteId, injuryId)).get()).val() as Injury | null;
  if (!injury) throw new ApiError(404, "not-found", "That injury was not found.");
  return { ...injury, id: injuryId, athleteId };
}

export async function addInjuryUpdate(deps: Deps, athleteId: string, injuryId: string, body: unknown): Promise<InjuryUpdate> {
  const input = objectBody(body);
  const form = {
    severity: isSeverity(input.severity) ? input.severity : null,
    note: optionalText(input.note, "note", 2000) ?? "",
    attachments: [] as never[],
  };
  const errors = validateUpdate(form);
  if (Object.values(errors).some(Boolean)) refuse(errors as Record<string, string | undefined>);
  const updateId = deps.newId();
  const current = await openInjury(deps, athleteId, injuryId);
  const { injury, update } = underRules(() => updateInjury(current, { severity: form.severity as Severity, note: form.note || undefined }, updateId, deps.now()));
  const base = injuryPath(athleteId, injuryId);
  await deps.db.ref().update({
    [`${base}/severity`]: injury.severity,
    [`${base}/trend`]: injury.trend ?? null,
    [`${base}/updatedAt`]: injury.updatedAt,
    [injuryUpdatePath(athleteId, injuryId, updateId)]: updateRecord(update),
  });
  return update;
}

export async function healInjuryFor(deps: Deps, athleteId: string, injuryId: string, body: unknown): Promise<InjuryUpdate> {
  const input = objectBody(body);
  const updateId = deps.newId();
  const note = optionalText(input.note, "note", 2000);
  const current = await openInjury(deps, athleteId, injuryId);
  const { injury, update } = underRules(() => healInjury(current, { note }, updateId, deps.now()));
  const base = injuryPath(athleteId, injuryId);
  await deps.db.ref().update({
    [`${base}/status`]: injury.status,
    [`${base}/healedAt`]: injury.healedAt,
    [`${base}/updatedAt`]: injury.updatedAt,
    [injuryUpdatePath(athleteId, injuryId, updateId)]: updateRecord(update),
  });
  return update;
}

// ---- Messages and comments ----------------------------------------------------------------------------------------------

/** Sends a message in the athlete's conversation with their coach. The sender is the athlete or the coach. */
export async function sendMessage(deps: Deps, athleteId: string, senderId: string, body: unknown): Promise<{ id: string; sentAt: number }> {
  const input = objectBody(body);
  const check = checkMessageText(typeof input.text === "string" ? input.text : "");
  if (!check.ok) throw new ApiError(422, "invalid", check.reason === "empty" ? "text: Write a message first." : "text: That message is too long.");
  const coachId = (await deps.db.ref(`athleteCoach/${athleteId}`).get()).val();
  if (typeof coachId !== "string") throw new ApiError(403, "no-coach", "This athlete has no coach yet.");
  await requireActiveRelationship(deps, coachId, athleteId);
  const id = deps.newId();
  const sentAt = deps.now();
  const message = messageRecord({ id, senderId, text: check.text, sentAt });
  await deps.db.ref().update({
    [messagePath(athleteId, id)]: clean(message),
    [conversationMetaPath(athleteId)]: metaAfterMessage({ athleteId, coachId }, senderId, sentAt),
  });
  return { id, sentAt };
}

/** Comments on one of the athlete's runs. The author is the athlete or the coach, with an active relationship. */
export async function commentOnRun(deps: Deps, athleteId: string, logId: string, authorId: string, body: unknown): Promise<{ id: string; createdAt: number }> {
  const input = objectBody(body);
  const check = checkComment(typeof input.text === "string" ? input.text : "", []);
  if (!check.ok) throw new ApiError(422, "invalid", check.reason === "empty" ? "text: Write a comment first." : "text: That comment is too long.");
  const coachId = (await deps.db.ref(`athleteCoach/${athleteId}`).get()).val();
  if (typeof coachId !== "string") throw new ApiError(403, "no-coach", "This athlete has no coach yet.");
  await requireActiveRelationship(deps, coachId, athleteId);
  const profile = (await deps.db.ref(userProfilePath(authorId)).get()).val() as { displayName?: string } | null;
  const id = deps.newId();
  const createdAt = deps.now();
  await deps.db.ref(logCommentPath(athleteId, logId, id)).set({
    authorId,
    authorDisplayName: (profile?.displayName ?? "Member").slice(0, 100),
    text: check.text,
    createdAt,
  });
  return { id, createdAt };
}

// ---- Race check-ins -----------------------------------------------------------------------------------------------------

export async function addRaceCheckIn(deps: Deps, athleteId: string, eventId: string, body: unknown): Promise<{ id: string; time: number }> {
  const input = objectBody(body);
  const note = typeof input.note === "string" ? input.note.trim() : "";
  if (note.length < 1 || note.length > MAX_CHECK_IN_NOTE_LENGTH) throw new ApiError(422, "invalid", `note: Write what is happening, up to ${MAX_CHECK_IN_NOTE_LENGTH} characters.`);
  if (input.place !== undefined && typeof input.place !== "string") throw new ApiError(422, "invalid", "place: Use text, such as Mile 18.");
  const place = typeof input.place === "string" ? input.place.trim() : "";
  if (place.length > MAX_CHECK_IN_PLACE_LENGTH) throw new ApiError(422, "invalid", `place: Use ${MAX_CHECK_IN_PLACE_LENGTH} characters or fewer.`);
  const event = (await deps.db.ref(raceEventPath(athleteId, eventId)).get()).val();
  if (!event) throw new ApiError(404, "not-found", "That race event was not found.");
  const id = deps.newId();
  const time = deps.now();
  await deps.db.ref(raceCheckInPath(athleteId, eventId, id)).set({ id, time, note, ...(place ? { place } : {}), source: "manual" });
  return { id, time };
}

