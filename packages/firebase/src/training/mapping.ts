// Reads what the database holds into the training records. The database is not trusted: a value that does not
// have the right shape is left out, so bad data shows as missing, never as a crash or a wrong figure.
import { isDateKey, type DateKey } from "@milesstill/shared";
import { attachmentsFromRecord, attachmentsToRecord } from "@milesstill/media/model";
import {
  MATCH_SOURCES,
  hasNotes,
  isFeeling,
  isHeartRateZone,
  isLogSource,
  isWorkoutType,
  type LogOriginal,
  type MatchSource,
  type Plan,
  type PlanDraft,
  type DayNotes,
  type PlannedWorkout,
  type RunLog,
  type StrengthSession,
} from "@milesstill/training";

type Json = Record<string, unknown>;

const isObject = (value: unknown): value is Json => typeof value === "object" && value !== null && !Array.isArray(value);
const text = (value: unknown): string | undefined => (typeof value === "string" && value.length > 0 ? value : undefined);
const finite = (value: unknown): number | undefined => (typeof value === "number" && Number.isFinite(value) ? value : undefined);
const matchSource = (value: unknown): MatchSource | undefined =>
  (MATCH_SOURCES as readonly unknown[]).includes(value) ? (value as MatchSource) : undefined;

/** A planned workout. The date and athlete come from the path it was read from, or from the record for a draft. */
export function toWorkout(raw: unknown, id: string, where: { athleteId: string; date?: DateKey }): PlannedWorkout | null {
  if (!isObject(raw) || !isWorkoutType(raw.type) || typeof raw.title !== "string") return null;
  const date = where.date ?? (isDateKey(raw.date) ? raw.date : undefined);
  if (!date) return null;
  const workout: PlannedWorkout = {
    id,
    planId: text(raw.planId) ?? "",
    athleteId: where.athleteId,
    date,
    title: raw.title,
    type: raw.type,
  };
  const distance = finite(raw.distanceMetres);
  if (distance !== undefined) workout.distanceMetres = distance;
  const duration = finite(raw.durationSeconds);
  if (duration !== undefined) workout.durationSeconds = duration;
  if (isHeartRateZone(raw.zone)) workout.zone = raw.zone;
  const notes = text(raw.notes);
  if (notes) workout.notes = notes;
  return workout;
}

/** `workouts/{athleteId}`: a map from date to a map from workout id to the record. Sorted by date, then id. */
export function toWorkouts(value: unknown, athleteId: string): PlannedWorkout[] {
  if (!isObject(value)) return [];
  const workouts: PlannedWorkout[] = [];
  for (const date of Object.keys(value).sort()) {
    const day = value[date];
    if (!isDateKey(date) || !isObject(day)) continue;
    for (const id of Object.keys(day).sort()) {
      const workout = toWorkout(day[id], id, { athleteId, date });
      if (workout) workouts.push(workout);
    }
  }
  return workouts;
}

/** A run log. The date, id and athlete come from the path it was read from. */
export function toLog(raw: unknown, where: { athleteId: string; date: DateKey; id: string }): RunLog | null {
  if (!isObject(raw) || !isLogSource(raw.source)) return null;
  const distance = finite(raw.distanceMetres);
  const duration = finite(raw.durationSeconds);
  if (distance === undefined || duration === undefined) return null;
  const log: RunLog = {
    id: where.id,
    athleteId: where.athleteId,
    date: where.date,
    source: raw.source,
    distanceMetres: distance,
    durationSeconds: duration,
    createdAt: finite(raw.createdAt) ?? 0,
    updatedAt: finite(raw.updatedAt) ?? 0,
  };
  const plannedWorkoutId = text(raw.plannedWorkoutId);
  if (plannedWorkoutId) log.plannedWorkoutId = plannedWorkoutId;
  const matchedBy = matchSource(raw.matchedBy);
  if (matchedBy) log.matchedBy = matchedBy;
  if (isHeartRateZone(raw.zone)) log.zone = raw.zone;
  if (isFeeling(raw.feeling)) log.feeling = raw.feeling;
  const comment = text(raw.comment);
  if (comment) log.comment = comment;
  const externalId = text(raw.externalId);
  if (externalId) log.externalId = externalId;
  const original = toOriginal(raw.original);
  if (original) log.original = original;
  return log;
}

function toOriginal(raw: unknown): LogOriginal | undefined {
  if (!isObject(raw)) return undefined;
  const distance = finite(raw.distanceMetres);
  const duration = finite(raw.durationSeconds);
  if (distance === undefined || duration === undefined) return undefined;
  const original: LogOriginal = { distanceMetres: distance, durationSeconds: duration };
  if (isHeartRateZone(raw.zone)) original.zone = raw.zone;
  const startTime = finite(raw.startTime);
  if (startTime !== undefined) original.startTime = startTime;
  return original;
}

/** `logs/{athleteId}`: a map from date to a map from log id to the record. Sorted by date, then id. */
export function toLogs(value: unknown, athleteId: string): RunLog[] {
  if (!isObject(value)) return [];
  const logs: RunLog[] = [];
  for (const date of Object.keys(value).sort()) {
    const day = value[date];
    if (!isDateKey(date) || !isObject(day)) continue;
    for (const id of Object.keys(day).sort()) {
      const log = toLog(day[id], { athleteId, date, id });
      if (log) logs.push(log);
    }
  }
  return logs;
}

/**
 * A strength session under `strengthSessions/{athleteId}/{date}/{id}` (D-123). Only the fields the model knows are kept,
 * so a stray field is dropped on read. No distance is read: a session has none.
 */
export function toStrengthSession(raw: unknown, where: { athleteId: string; date: DateKey; id: string }): StrengthSession | null {
  if (!isObject(raw) || !isLogSource(raw.source)) return null;
  const duration = finite(raw.durationSeconds);
  if (duration === undefined || duration <= 0) return null;
  const session: StrengthSession = {
    id: where.id,
    athleteId: where.athleteId,
    date: where.date,
    source: raw.source,
    durationSeconds: duration,
    createdAt: finite(raw.createdAt) ?? 0,
    updatedAt: finite(raw.updatedAt) ?? 0,
  };
  const name = text(raw.name);
  if (name) session.name = name;
  if (isHeartRateZone(raw.zone)) session.zone = raw.zone;
  for (const key of ["averageHeartRate", "maxHeartRate", "calories", "totalSets", "totalReps"] as const) {
    const value = finite(raw[key]);
    if (value !== undefined && value >= 0) session[key] = value;
  }
  const externalId = text(raw.externalId);
  if (externalId) session.externalId = externalId;
  const activityTypeKey = text(raw.activityTypeKey);
  if (activityTypeKey) session.activityTypeKey = activityTypeKey;
  return session;
}

/** `strengthSessions/{athleteId}`: date, then session id. Sorted by date, then id. */
export function toStrengthSessions(value: unknown, athleteId: string): StrengthSession[] {
  if (!isObject(value)) return [];
  const sessions: StrengthSession[] = [];
  for (const date of Object.keys(value).sort()) {
    const day = value[date];
    if (!isDateKey(date) || !isObject(day)) continue;
    for (const id of Object.keys(day).sort()) {
      const session = toStrengthSession(day[id], { athleteId, date, id });
      if (session) sessions.push(session);
    }
  }
  return sessions;
}

/** A plan under `plans/{athleteId}/{planId}` or in a draft. */
export function toPlan(raw: unknown, id: string, athleteId: string): Plan | null {
  if (!isObject(raw) || !isDateKey(raw.startDate) || !isDateKey(raw.endDate) || typeof raw.name !== "string") return null;
  const plan: Plan = {
    id,
    athleteId: text(raw.athleteId) ?? athleteId,
    coachId: text(raw.coachId) ?? "",
    name: raw.name,
    startDate: raw.startDate,
    endDate: raw.endDate,
    createdAt: finite(raw.createdAt) ?? 0,
    updatedAt: finite(raw.updatedAt) ?? 0,
  };
  const description = text(raw.description);
  if (description) plan.description = description;
  return plan;
}

/** `plans/{athleteId}`: the assigned plans, a map from plan id to plan. */
export function toPlans(value: unknown, athleteId: string): Plan[] {
  if (!isObject(value)) return [];
  return Object.keys(value)
    .map((id) => toPlan(value[id], id, athleteId))
    .filter((plan): plan is Plan => plan !== null);
}

/** A draft: `{ plan, workouts }`, where the workouts are keyed by id. */
export function toDraft(raw: unknown, planId: string): PlanDraft | null {
  if (!isObject(raw) || !isObject(raw.plan)) return null;
  const plan = toPlan(raw.plan, planId, text(raw.plan.athleteId) ?? "");
  if (!plan) return null;
  const workouts: Record<string, PlannedWorkout> = {};
  if (isObject(raw.workouts)) {
    for (const id of Object.keys(raw.workouts)) {
      const workout = toWorkout(raw.workouts[id], id, { athleteId: plan.athleteId });
      if (workout) workouts[id] = workout;
    }
  }
  return { plan, workouts };
}

/** `planDrafts/{coachId}`: the coach's drafts, a map from plan id to draft. */
export function toDrafts(value: unknown): PlanDraft[] {
  if (!isObject(value)) return [];
  return Object.keys(value)
    .map((planId) => toDraft(value[planId], planId))
    .filter((draft): draft is PlanDraft => draft !== null);
}

/** The notes on each day of a range. A day whose record holds no valid feeling, comment or photo is left out. */
export function toNotes(value: unknown): Map<DateKey, DayNotes> {
  const byDate = new Map<DateKey, DayNotes>();
  if (!isObject(value)) return byDate;
  for (const [date, raw] of Object.entries(value)) {
    if (!isDateKey(date) || !isObject(raw)) continue;
    const notes: DayNotes = {};
    if (isFeeling(raw.feeling)) notes.feeling = raw.feeling;
    const comment = text(raw.comment);
    if (comment) notes.comment = comment;
    const attachments = attachmentsFromRecord(raw.attachments);
    if (attachments.length > 0) notes.attachments = attachments;
    if (hasNotes(notes)) byDate.set(date, notes);
  }
  return byDate;
}

/** The record to store for a day's notes: the notes, with the photos as a map by id, and when they were saved. */
export function notesRecord(notes: DayNotes, updatedAt: number): Record<string, unknown> {
  const { attachments, ...rest } = notes;
  const record: Record<string, unknown> = { ...rest, updatedAt };
  if (attachments && attachments.length > 0) record.attachments = attachmentsToRecord(attachments);
  return record;
}
