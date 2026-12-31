// Training callables (contract: packages/training/src/contracts.ts). The owner's one plan (ADR-027) is saved here, with the
// workouts it puts in the owner's week.
import type { TrainingCallables } from "@milesstill/training/contracts";
import { HEART_RATE_ZONES, WORKOUT_TYPES, isHeartRateZone, isValidPlanRange, type Plan, type PlannedWorkout, type RunLog } from "@milesstill/training/model";
import { isDateKey, type DateKey } from "@milesstill/shared";
import { logsPath, planPath, racePath, workoutPath, workoutsPath } from "@milesstill/firebase/paths";
import { callableDefiner } from "../lib/callable";
import { clean, uidOf } from "../lib/accounts";
import { invalidArgument } from "../lib/errors";
import * as v from "../lib/validate";
import { access } from "../policy";

const define = callableDefiner<TrainingCallables>();

const MAX_WORKOUTS_PER_PLAN = 500;
const MAX_METRE = 1_000_000;
const MAX_SECOND = 1_000_000;

function parseWorkout(data: unknown) {
  const input = v.requireObject(data, "workout");
  const zone = input.zone;
  if (zone !== undefined && zone !== null && !isHeartRateZone(zone)) {
    throw invalidArgument(`zone must be one of: ${HEART_RATE_ZONES.join(", ")}.`);
  }
  return {
    id: v.optionalId(input, "id"),
    date: v.requireDateKey(input, "date"),
    title: v.requireString(input, "title", { max: 120 }),
    type: v.requireEnum(input, "type", WORKOUT_TYPES),
    distanceMetres: v.optionalNumber(input, "distanceMetres", { min: 0, max: MAX_METRE }),
    durationSeconds: v.optionalNumber(input, "durationSeconds", { min: 0, max: MAX_SECOND }),
    zone: zone === undefined || zone === null ? undefined : (zone as (typeof HEART_RATE_ZONES)[number]),
    notes: v.optionalString(input, "notes", { max: 1000 }),
  };
}

export const savePlan = define("savePlan", {
  access: access.savePlan,
  parse: (data) => {
    const input = v.requireObject(data);
    const startDate = v.requireDateKey(input, "startDate");
    // Optional: once the owner has a race, its date is the end (ADR-027) and the request need not send one.
    const endDate = input.endDate === undefined || input.endDate === null ? undefined : v.requireDateKey(input, "endDate");
    if (endDate !== undefined && !isValidPlanRange(startDate, endDate)) throw invalidArgument("endDate must not be before startDate.");
    return {
      startDate,
      endDate,
      description: v.optionalString(input, "description", { max: 2000 }),
      workouts: v.requireArray(input, "workouts", { max: MAX_WORKOUTS_PER_PLAN }, parseWorkout),
    };
  },
  run: async ({ startDate, endDate: requestedEnd, description, workouts }, caller, deps) => {
    const uid = uidOf(caller);
    const now = deps.now();
    const existing = (await deps.db.ref(planPath(uid)).get()).val() as Plan | null;
    // The plan ends on race day (ADR-027). When there is a race, its date is the end, whatever the request says, so a stale
    // editor cannot move the end away from the race.
    const race = (await deps.db.ref(racePath(uid)).get()).val() as { date?: unknown } | null;
    const endDate = typeof race?.date === "string" && isDateKey(race.date) ? race.date : requestedEnd;
    if (endDate === undefined) throw invalidArgument("endDate is required until the owner has a race.");
    if (endDate < startDate) throw invalidArgument("The race is dated before the plan starts. Move the race or the plan's start.");

    // Keyed by id in a Map, so an id such as "__proto__" cannot reach an object's prototype.
    const records = new Map<string, PlannedWorkout>();
    for (const input of workouts) {
      if (input.date < startDate || input.date > endDate) {
        throw invalidArgument("A workout's date is outside the plan's dates.");
      }
      const workoutId = input.id ?? deps.newId();
      if (records.has(workoutId)) throw invalidArgument("Two workouts in this plan have the same id.");
      records.set(
        workoutId,
        clean({
          id: workoutId,
          athleteId: uid,
          date: input.date,
          title: input.title.trim(),
          type: input.type,
          distanceMetres: input.distanceMetres,
          durationSeconds: input.durationSeconds,
          zone: input.zone,
          notes: input.notes,
        }),
      );
    }

    // The owner's workouts are the ones saved: every stored workout that is not kept is removed, and the walk is by the
    // stored keys, so a workout moved to another day is removed from its old day and written to its new one.
    const stored = ((await deps.db.ref(workoutsPath(uid)).get()).val() ?? {}) as Record<string, Record<string, unknown> | null>;
    const writes = new Map<string, unknown>();
    const removedIds = new Set<string>();
    for (const [day, byId] of Object.entries(stored)) {
      if (!isDateKey(day)) continue;
      for (const workoutId of Object.keys(byId ?? {})) {
        writes.set(workoutPath(uid, day as DateKey, workoutId), null);
        if (!records.has(workoutId)) removedIds.add(workoutId);
      }
    }

    // A run matched to a workout that is removed keeps the run and loses the match. The match would otherwise point at nothing (D-126).
    const logs = ((await deps.db.ref(logsPath(uid)).get()).val() ?? {}) as Record<string, Record<string, Partial<RunLog> | null>>;
    let clearedRunCount = 0;
    for (const [day, runs] of Object.entries(logs)) {
      for (const [logId, run] of Object.entries(runs ?? {})) {
        if (typeof run?.plannedWorkoutId !== "string" || !removedIds.has(run.plannedWorkoutId)) continue;
        writes.set(`${logsPath(uid)}/${day}/${logId}/plannedWorkoutId`, null);
        writes.set(`${logsPath(uid)}/${day}/${logId}/matchedBy`, null);
        clearedRunCount += 1;
      }
    }

    // Written after the removals, so a workout kept on the same day replaces the null written for it.
    for (const [workoutId, workout] of records) writes.set(workoutPath(uid, workout.date, workoutId), workout);
    const plan: Plan = clean({
      startDate,
      endDate,
      description: description?.trim() || undefined,
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
    });
    writes.set(planPath(uid), plan);
    await deps.db.ref().update(Object.fromEntries(writes));
    return { savedAt: now, workoutCount: records.size, clearedRunCount };
  },
});
