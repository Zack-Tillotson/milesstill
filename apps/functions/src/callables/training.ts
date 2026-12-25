// Training callables (contract: packages/training/src/contracts.ts).
import type { TrainingCallables } from "@milesstill/training/contracts";
import { HEART_RATE_ZONES, WORKOUT_TYPES, isHeartRateZone, isValidPlanRange, type Plan, type PlanDraft, type PlannedWorkout, type RunLog } from "@milesstill/training/model";
import type { DateKey } from "@milesstill/shared";
import { logsPath, planDraftPath, planPath, relationshipPath, workoutPath, workoutsPath } from "@milesstill/firebase/paths";
import type { Relationship } from "@milesstill/coaching";
import { callableDefiner } from "../lib/callable";
import { notifyPlanAssigned } from "../notifications/handlers";
import { clean, uidOf } from "../lib/accounts";
import type { Deps } from "../lib/deps";
import { invalidArgument, notFound, permissionDenied } from "../lib/errors";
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

/** A coach may plan for, and assign to, only an athlete with an active relationship with them. */
async function requireActiveRelationship(deps: Pick<Deps, "db">, coachId: string, athleteId: string): Promise<void> {
  const relationship = (await deps.db.ref(relationshipPath(coachId, athleteId)).get()).val() as Relationship | null;
  if (!relationship || relationship.status !== "active") throw permissionDenied("This athlete is not on your roster.");
}

export const savePlan = define("savePlan", {
  access: access.savePlan,
  parse: (data) => {
    const input = v.requireObject(data);
    const plan = v.requireObject(input.plan, "plan");
    const startDate = v.requireDateKey(plan, "startDate");
    const endDate = v.requireDateKey(plan, "endDate");
    if (!isValidPlanRange(startDate, endDate)) throw invalidArgument("endDate must not be before startDate.");
    return {
      athleteId: v.requireId(input, "athleteId"),
      planId: v.optionalId(input, "planId"),
      plan: {
        name: v.requireString(plan, "name", { max: 120 }),
        description: v.optionalString(plan, "description", { max: 2000 }),
        startDate,
        endDate,
      },
      workouts: v.requireArray(input, "workouts", { max: MAX_WORKOUTS_PER_PLAN }, parseWorkout),
    };
  },
  run: async ({ athleteId, planId, plan, workouts }, caller, deps) => {
    const coachId = uidOf(caller);
    await requireActiveRelationship(deps, coachId, athleteId);

    const id = planId ?? deps.newId();
    const now = deps.now();
    const existing = (await deps.db.ref(planDraftPath(coachId, id)).get()).val() as PlanDraft | null;

    // Keyed by id in a Map, so an id such as "__proto__" cannot reach an object's prototype.
    const records = new Map<string, PlannedWorkout>();
    for (const input of workouts) {
      if (input.date < plan.startDate || input.date > plan.endDate) {
        throw invalidArgument("A workout's date is outside the plan's dates.");
      }
      const workoutId = input.id ?? deps.newId();
      if (records.has(workoutId)) throw invalidArgument("Two workouts in this plan have the same id.");
      records.set(
        workoutId,
        clean({
          id: workoutId,
          planId: id,
          athleteId,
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

    // The draft is written whole, so a workout removed from the plan is removed from the draft too.
    const draftPlan: Plan = clean({
      id,
      athleteId,
      coachId,
      name: plan.name.trim(),
      description: plan.description,
      startDate: plan.startDate,
      endDate: plan.endDate,
      createdAt: existing?.plan?.createdAt ?? now,
      updatedAt: now,
    });
    const draft: PlanDraft = { plan: draftPlan, workouts: Object.fromEntries(records) };
    await deps.db.ref(planDraftPath(coachId, id)).set(clean(draft));
    return { planId: id, updatedAt: now, workoutCount: records.size };
  },
});

export const assignPlan = define("assignPlan", {
  access: access.assignPlan,
  parse: (data) => {
    const input = v.requireObject(data);
    return { planId: v.requireId(input, "planId"), athleteId: v.requireId(input, "athleteId") };
  },
  run: async ({ planId, athleteId }, caller, deps) => {
    const coachId = uidOf(caller);
    await requireActiveRelationship(deps, coachId, athleteId);

    const draft = (await deps.db.ref(planDraftPath(coachId, planId)).get()).val() as PlanDraft | null;
    if (!draft?.plan) throw notFound("This draft plan was not found.");
    const assignedAt = deps.now();
    const plan: Plan = clean({ ...draft.plan, id: planId, athleteId, coachId, updatedAt: assignedAt });

    // The athlete's copies: each workout under its date, keyed by its id.
    const incoming = Object.values(draft.workouts ?? {});
    const writes = new Map<string, unknown>();
    for (const workout of incoming) {
      writes.set(workoutPath(athleteId, workout.date, workout.id), clean({ ...workout, planId, athleteId }));
    }

    // Re-assigning replaces this plan's workouts (A2). Workouts that carry this plan's id are removed from
    // the range it is saved with and the range it was last assigned with, so a moved or shortened plan
    // leaves no stale workouts. Workouts of other plans are left alone.
    const previous = (await deps.db.ref(planPath(athleteId, planId)).get()).val() as Plan | null;
    const ranges = [plan, previous].filter((range): range is Plan => range !== null);
    for (const range of ranges) {
      const days = ((await deps.db.ref(workoutsPath(athleteId)).orderByKey().startAt(range.startDate).endAt(range.endDate).get()).val() ??
        {}) as Record<string, Record<string, PlannedWorkout> | null>;
      for (const [day, workouts] of Object.entries(days)) {
        for (const [workoutId, workout] of Object.entries(workouts ?? {})) {
          if (workout.planId !== planId) continue;
          const path = workoutPath(athleteId, day as DateKey, workoutId);
          if (!writes.has(path)) writes.set(path, null);
        }
      }
    }

    writes.set(planPath(athleteId, planId), plan);
    await deps.db.ref().update(Object.fromEntries(writes));
    await notifyPlanAssigned(deps, { athleteId, coachId, planName: plan.name });
    return { assignedAt, workoutCount: incoming.length };
  },
});

/**
 * Every workout the plan put in the athlete's week, found by its plan id. The workouts sit under their dates, so the walk is by
 * the plan's own date range. A workout's date is always inside that range, because `assignPlan` keeps it there.
 */
async function planWorkoutPaths(deps: Pick<Deps, "db">, athleteId: string, planId: string, range: Plan): Promise<string[]> {
  const days = ((await deps.db.ref(workoutsPath(athleteId)).orderByKey().startAt(range.startDate).endAt(range.endDate).get()).val() ??
    {}) as Record<string, Record<string, PlannedWorkout> | null>;
  const paths: string[] = [];
  for (const [day, workouts] of Object.entries(days)) {
    for (const [workoutId, workout] of Object.entries(workouts ?? {})) {
      if (workout.planId === planId) paths.push(workoutPath(athleteId, day as DateKey, workoutId));
    }
  }
  return paths;
}

export const removePlan = define("removePlan", {
  access: access.removePlan,
  parse: (data) => {
    const input = v.requireObject(data);
    return { planId: v.requireId(input, "planId"), athleteId: v.requireId(input, "athleteId") };
  },
  run: async ({ planId, athleteId }, caller, deps) => {
    const coachId = uidOf(caller);
    await requireActiveRelationship(deps, coachId, athleteId);

    const plan = (await deps.db.ref(planPath(athleteId, planId)).get()).val() as Plan | null;
    if (!plan) throw notFound("This plan is not on the athlete's plans.");
    // The plan was assigned by this coach: a coach can only remove what they assigned.
    if (plan.coachId !== coachId) throw permissionDenied("Only the coach who assigned this plan can remove it.");

    const workoutPaths = await planWorkoutPaths(deps, athleteId, planId, plan);
    const writes = new Map<string, unknown>();
    for (const path of workoutPaths) writes.set(path, null);

    // A run matched to one of these workouts keeps the run and loses the match. The match would otherwise point at nothing (D-126).
    const removed = new Set(workoutPaths.map((path) => path.slice(path.lastIndexOf("/") + 1)));
    const logs = ((await deps.db.ref(logsPath(athleteId)).get()).val() ?? {}) as Record<string, Record<string, Record<string, Partial<RunLog> | null>>>;
    let clearedRunCount = 0;
    for (const [day, runs] of Object.entries(logs)) {
      for (const [logId, run] of Object.entries(runs ?? {})) {
        if (typeof run?.plannedWorkoutId !== "string" || !removed.has(run.plannedWorkoutId)) continue;
        writes.set(`${logsPath(athleteId)}/${day}/${logId}/plannedWorkoutId`, null);
        writes.set(`${logsPath(athleteId)}/${day}/${logId}/matchedBy`, null);
        clearedRunCount += 1;
      }
    }

    const removedAt = deps.now();
    writes.set(planPath(athleteId, planId), null);
    await deps.db.ref().update(Object.fromEntries(writes));
    return { removedAt, workoutCount: workoutPaths.length, clearedRunCount };
  },
});

export const deleteDraft = define("deleteDraft", {
  access: access.deleteDraft,
  parse: (data) => {
    const input = v.requireObject(data);
    return { planId: v.requireId(input, "planId") };
  },
  run: async ({ planId }, caller, deps) => {
    const coachId = uidOf(caller);
    const draft = (await deps.db.ref(planDraftPath(coachId, planId)).get()).val() as PlanDraft | null;
    if (!draft) throw notFound("This draft was not found.");
    await deps.db.ref(planDraftPath(coachId, planId)).remove();
    return { deletedAt: deps.now() };
  },
});
