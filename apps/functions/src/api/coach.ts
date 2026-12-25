// What a coach reads and writes for an athlete through the API (D-124). Every route first checks the coach still coaches this
// athlete (an active relationship). Plans go through the same callables the app uses, so their rules are the same.
import { coachDashboardPath } from "@milesstill/firebase/paths";
import { requireActiveRelationship } from "./handlers/common";
import type { Deps } from "../lib/deps";
import { assignPlan, deleteDraft, removePlan, savePlan } from "../callables/training";
import { ApiError } from "./errors";

export async function roster(deps: Deps, coachId: string) {
  const stored = ((await deps.db.ref(coachDashboardPath(coachId)).get()).val() ?? {}) as Record<string, object>;
  return Object.entries(stored).map(([athleteId, row]) => ({ ...row, athleteId }));
}

/** The coach may act for this athlete only while the relationship is active. */
export async function forAthlete(deps: Deps, coachId: string, athleteId: string): Promise<void> {
  if (!athleteId) throw new ApiError(400, "invalid-argument", "An athlete id is needed.");
  await requireActiveRelationship(deps, coachId, athleteId);
}

/** Saves a plan draft for the athlete, through the same callable the app uses. */
export async function saveAthletePlan(deps: Deps, coachId: string, athleteId: string, body: unknown) {
  await forAthlete(deps, coachId, athleteId);
  const data = typeof body === "object" && body !== null ? { ...(body as object), athleteId } : { athleteId };
  return savePlan.handle({ auth: { uid: coachId }, data }, deps);
}

/** Assigns a saved plan to the athlete, through the same callable the app uses. */
export async function assignAthletePlan(deps: Deps, coachId: string, athleteId: string, planId: string) {
  await forAthlete(deps, coachId, athleteId);
  return assignPlan.handle({ auth: { uid: coachId }, data: { planId, athleteId } }, deps);
}

/** Removes an assigned plan from the athlete, through the same callable the app uses (D-126). */
export async function removeAthletePlan(deps: Deps, coachId: string, athleteId: string, planId: string) {
  await forAthlete(deps, coachId, athleteId);
  return removePlan.handle({ auth: { uid: coachId }, data: { planId, athleteId } }, deps);
}

/** Deletes a draft the coach wrote, through the same callable the app uses (D-126). */
export async function deleteCoachDraft(deps: Deps, coachId: string, planId: string) {
  return deleteDraft.handle({ auth: { uid: coachId }, data: { planId } }, deps);
}
