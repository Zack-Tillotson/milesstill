// The coach's plan list: drafts and assigned plans, and the words for assigning one (FR-005). Pure.
import type { Plan, PlanDraft } from "./records";
import { formatDayMonth } from "./week";

/** An athlete on the coach's roster, as the plan views need them. The route builds this from the coaching roster. */
export type RosterAthlete = { athleteId: string; displayName: string };

export type DraftRow = {
  planId: string;
  /** The athlete the draft was saved for. The assign control starts on this athlete. */
  athleteId: string;
  name: string;
  dates: string;
  workoutCount: number;
  workoutLabel: string;
  /** Names of the athletes this plan is assigned to. Empty for a draft not yet assigned. */
  assignedTo: string[];
  /**
   * True when the draft was saved after the plan was last assigned. The athletes still have the version they were
   * sent, so the coach has to assign the plan again for them to see these changes.
   */
  changesNotSent: boolean;
  statusText: string;
};

/** `workoutCount` is known while the coach's draft of the plan exists, which it does until the coach deletes it. */
export type AssignedPlanRow = { planId: string; athleteId: string; name: string; dates: string; workoutCount?: number };

export type AssignedGroup = { athleteId: string; displayName: string; plans: AssignedPlanRow[] };

export type PlanList = { drafts: DraftRow[]; assigned: AssignedGroup[] };

/** "14 Dec to 20 Mar 2027". The year is shown once, at the end. */
export function planDatesLabel(startDate: string, endDate: string): string {
  const year = endDate.slice(0, 4);
  return `${formatDayMonth(startDate)} to ${formatDayMonth(endDate)} ${year}`;
}

/** "1 workout" or "12 workouts". */
export function workoutCountLabel(count: number): string {
  return count === 1 ? "1 workout" : `${count} workouts`;
}

/** "Not assigned yet", "Assigned to Alex Chen", "Assigned to Alex Chen and Jo Park", "Assigned to A, B and C". */
export function assignedStatusText(names: readonly string[]): string {
  if (names.length === 0) return "Not assigned yet";
  if (names.length === 1) return `Assigned to ${names[0]}`;
  return `Assigned to ${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
}

/**
 * The list's rows. `assigned` is each roster athlete with the plans assigned to them. A draft shows the athletes
 * whose assigned plans carry its id: assigning keeps the plan id, so this is how a draft knows it is out.
 */
export function buildPlanList(drafts: readonly PlanDraft[], assigned: readonly { athlete: RosterAthlete; plans: readonly Plan[] }[]): PlanList {
  const draftRows: DraftRow[] = [...drafts]
    .sort((a, b) => b.plan.updatedAt - a.plan.updatedAt)
    .map((draft) => {
      const count = Object.keys(draft.workouts).length;
      const sent = assigned.filter(({ plans }) => plans.some((plan) => plan.id === draft.plan.id));
      const assignedTo = sent.map(({ athlete }) => athlete.displayName);
      const lastSentAt = Math.max(0, ...sent.flatMap(({ plans }) => plans.filter((plan) => plan.id === draft.plan.id).map((plan) => plan.updatedAt)));
      const changesNotSent = sent.length > 0 && draft.plan.updatedAt > lastSentAt;
      return {
        planId: draft.plan.id,
        athleteId: draft.plan.athleteId,
        name: draft.plan.name,
        dates: planDatesLabel(draft.plan.startDate, draft.plan.endDate),
        workoutCount: count,
        workoutLabel: workoutCountLabel(count),
        assignedTo,
        changesNotSent,
        statusText: changesNotSent ? `${assignedStatusText(assignedTo)}. Changes not sent yet.` : assignedStatusText(assignedTo),
      };
    });

  const draftCounts = new Map(drafts.map((draft) => [draft.plan.id, Object.keys(draft.workouts).length]));
  const groups: AssignedGroup[] = assigned.map(({ athlete, plans }) => ({
    athleteId: athlete.athleteId,
    displayName: athlete.displayName,
    plans: [...plans]
      .sort((a, b) => b.updatedAt - a.updatedAt)
      .map((plan) => ({
        planId: plan.id,
        athleteId: athlete.athleteId,
        name: plan.name,
        dates: planDatesLabel(plan.startDate, plan.endDate),
        workoutCount: draftCounts.get(plan.id),
      })),
  }));

  return { drafts: draftRows, assigned: groups };
}

/**
 * The words in the confirmation before a plan goes to an athlete. The athlete sees the workouts at once, and a
 * second assignment replaces the first one's workouts (api.md A2). Both facts are stated, because they cannot be undone.
 */
export function assignConfirmation({ athleteName, planName, workoutCount }: { athleteName: string; planName: string; workoutCount: number }): {
  title: string;
  body: string;
  confirmLabel: string;
} {
  const what =
    workoutCount === 0
      ? `The plan has no workouts yet, so ${athleteName} will see the plan with nothing in it.`
      : `${athleteName} will see ${workoutCount === 1 ? "this workout" : `these ${workoutCount} workouts`} in their week straight away.`;
  return {
    title: `Assign "${planName}" to ${athleteName}?`,
    body: `${what} If this plan was assigned to ${athleteName} before, its earlier workouts are replaced.`,
    confirmLabel: `Yes, assign to ${athleteName}`,
  };
}

/** The line shown after a plan is assigned. */
export function assignedNotice({ athleteName, workoutCount }: { athleteName: string; workoutCount: number }): string {
  if (workoutCount === 0) return `Assigned to ${athleteName}. The plan has no workouts yet.`;
  return `Assigned to ${athleteName}. ${workoutCount === 1 ? "1 workout is" : `${workoutCount} workouts are`} now in their week.`;
}

/**
 * The words in the confirmation before a plan comes off an athlete. Its workouts leave their week at once. A run that was
 * matched to one of them stays, with its match cleared, so the copy says so.
 */
export function removeConfirmation({ athleteName, planName, workoutCount }: { athleteName: string; planName: string; workoutCount?: number }): {
  title: string;
  body: string;
  confirmLabel: string;
} {
  const workouts =
    workoutCount === undefined
      ? `Its workouts come out of ${athleteName}'s week straight away.`
      : workoutCount === 0
        ? "It has no workouts."
        : `Its ${workoutCountLabel(workoutCount)} come out of ${athleteName}'s week straight away.`;
  return {
    title: `Remove "${planName}" from ${athleteName}?`,
    body: `${workouts} Any run that was matched to one of them stays, but is no longer matched. This cannot be undone. The draft is kept, so you can assign it again.`,
    confirmLabel: `Yes, remove from ${athleteName}`,
  };
}

/** The words in the confirmation before a draft is deleted. Nothing reaches an athlete, so only the draft goes. */
export function deleteDraftConfirmation({ planName, workoutCount }: { planName: string; workoutCount: number }): { title: string; body: string; confirmLabel: string } {
  return {
    title: `Delete the draft "${planName}"?`,
    body: `${workoutCount === 0 ? "It has no workouts." : `Its ${workoutCountLabel(workoutCount)} are deleted with it.`} No athlete sees the draft, so nothing changes for them. This cannot be undone.`,
    confirmLabel: "Yes, delete the draft",
  };
}

/** The line shown after a plan comes off an athlete. Says how many workouts left, and how many runs lost their match. */
export function removedNotice({ athleteName, planName, workoutCount, clearedRunCount }: { athleteName: string; planName: string; workoutCount: number; clearedRunCount: number }): string {
  const left = `${planName} is off ${athleteName}'s plans. ${workoutCountLabel(workoutCount)} left their week.`;
  if (clearedRunCount === 0) return left;
  return `${left} ${clearedRunCount === 1 ? "1 run is" : `${clearedRunCount} runs are`} no longer matched to a planned workout.`;
}
