// Demo data for Storybook and the app's demo mode. Alex Chen (the athlete) follows a 12-week marathon plan
// that runs from two weeks ago, so the week around today has a plan, runs done, and a run still to do.
// Sam Rivera (the coach) has a draft for Jo Park. Dates are built from "today", so the demo is never stale.
import { addDays, dateKeyOf, type DateKey } from "@milesstill/shared";
import { sampleAttachments } from "@milesstill/media";
import { weekStartOf } from "../model/week";
import { isRunWorkout, type PlanDraft, type PlannedWorkout, type Plan, type RunLog, type StrengthSession, type WorkoutType, type HeartRateZone } from "../model/records";
import type { TrainingSeed } from "./memoryTraining";

/** A seed with every list filled in. */
export type DemoSeed = Required<TrainingSeed>;

export const demoIds = {
  coach: "coach-sam",
  athlete: "athlete-alex",
  secondAthlete: "athlete-jo",
} as const;

const PLAN_ID = "plan-marathon-spring";
const DRAFT_ID = "draft-autumn-10k";
const LONG_RUN_KM = [14, 16, 17, 19, 20, 22, 24, 26, 28, 30, 22, 16];
/** The week (0 = first week of the plan) whose Thursday tempo run is left unlogged, so there is one missed run. */
const MISSED_WEEK = 1;
const SECONDS_PER_KM = 330;

type Template = { type: WorkoutType; title: string; km: number; zone: HeartRateZone; notes?: string };

/** The week's pattern, Monday first. Rest days are explicit rest workouts. */
function templateFor(dayIndex: number, week: number): Template | null {
  switch (dayIndex) {
    case 0:
    case 4:
      return null;
    case 1:
      return {
        type: "intervals",
        title: "Intervals: 6 × 800 m",
        km: 10,
        zone: 4,
        notes: "Warm up for 2 km and cool down for 2 km. Keep the repeats even.",
      };
    case 2:
      return { type: "easy", title: "Easy run", km: 8, zone: 2 };
    case 3:
      return {
        type: "tempo",
        title: "Steady tempo",
        km: 12,
        zone: 3,
        notes: week === 0 ? "Settle into the steady part by the second kilometer." : undefined,
      };
    case 5:
      return { type: "recovery", title: "Recovery run", km: 6, zone: 1 };
    default:
      return {
        type: "long",
        title: "Long run",
        km: LONG_RUN_KM[week],
        zone: 2,
        notes: week === 11 ? "Taper week. Keep it easy and get your shoes ready." : undefined,
      };
  }
}

function demoPlan(start: DateKey, end: DateKey, now: number): Plan {
  return {
    id: PLAN_ID,
    athleteId: demoIds.athlete,
    coachId: demoIds.coach,
    name: "Marathon build, 12 weeks",
    description: "Three runs a week, a long run each weekend, and a taper in the last week.",
    startDate: start,
    endDate: end,
    createdAt: now,
    updatedAt: now,
  };
}

/** The demo seed. Build it for a given day, or use `demoTraining` (built for today). */
export function demoTrainingSeed(today: DateKey, now: number = Date.now()): DemoSeed {
  const start = addDays(weekStartOf(today), -14);
  const end = addDays(start, 12 * 7 - 1);
  const workouts: PlannedWorkout[] = [];
  for (let week = 0; week < 12; week++) {
    for (let day = 0; day < 7; day++) {
      const date = addDays(start, week * 7 + day);
      const template = templateFor(day, week);
      if (!template) continue;
      const id = `${date}-${template.type}`;
      const workout: PlannedWorkout = {
        id,
        planId: PLAN_ID,
        athleteId: demoIds.athlete,
        date,
        title: template.title,
        type: template.type,
        distanceMetres: template.km * 1000,
        durationSeconds: Math.round(template.km * SECONDS_PER_KM),
        zone: template.zone,
      };
      if (template.notes) workout.notes = template.notes;
      workouts.push(workout);
    }
  }
  // Rest days are rest workouts, so the week strip shows them as rest and not as "no plan".
  for (let week = 0; week < 12; week++) {
    for (const day of [0, 4]) {
      const date = addDays(start, week * 7 + day);
      workouts.push({ id: `${date}-rest`, planId: PLAN_ID, athleteId: demoIds.athlete, date, title: "Rest", type: "rest" });
    }
  }
  // A strength session on Wednesday each week (D-123): a planned workout with no distance, done by a session, not a run.
  for (let week = 0; week < 12; week++) {
    const date = addDays(start, week * 7 + 2);
    workouts.push({ id: `${date}-strength`, planId: PLAN_ID, athleteId: demoIds.athlete, date, title: "Strength", type: "strength", durationSeconds: 2700 });
  }
  workouts.sort((a, b) => a.date.localeCompare(b.date));

  // Strength sessions for the strength workouts before today. One is missed, and one came from Garmin.
  const strength: StrengthSession[] = [];
  workouts
    .filter((w) => w.type === "strength" && w.date < today)
    .forEach((workout, index) => {
      if (workout.date === addDays(start, MISSED_WEEK * 7 + 2)) return;
      const fromGarmin = index === 2;
      strength.push({
        id: `strength-${workout.date}`,
        athleteId: demoIds.athlete,
        date: workout.date,
        source: fromGarmin ? "garmin" : "manual",
        name: "Full body",
        durationSeconds: 2640,
        zone: 2,
        totalSets: 24,
        totalReps: 240,
        ...(fromGarmin ? { externalId: `strength-${workout.date}`, activityTypeKey: "strength_training", calories: 310, averageHeartRate: 118, maxHeartRate: 146 } : {}),
        createdAt: now,
        updatedAt: now,
      });
    });

  // Logs for runs dated before today. The last run before today is an import from Garmin, edited by the athlete.
  const past = workouts.filter((w) => isRunWorkout(w) && w.date < today);
  const lastRun = past[past.length - 1];
  const logs: RunLog[] = [];
  past.forEach((workout, index) => {
    const missed = workout.date === addDays(start, MISSED_WEEK * 7 + 3);
    if (missed) return;
    const plannedMetres = workout.distanceMetres ?? 0;
    const plannedSeconds = workout.durationSeconds ?? 0;
    if (workout === lastRun) {
      logs.push({
        id: `garmin-${workout.date}`,
        athleteId: demoIds.athlete,
        date: workout.date,
        source: "garmin",
        plannedWorkoutId: workout.id,
        matchedBy: "auto",
        distanceMetres: plannedMetres,
        durationSeconds: plannedSeconds + 45,
        zone: workout.zone,
        feeling: 6,
        comment: "The watch added a detour at the start. Corrected to the planned route.",
        externalId: "garmin-activity-100234",
        original: {
          distanceMetres: plannedMetres + 420,
          durationSeconds: plannedSeconds + 90,
          zone: workout.zone,
          startTime: Date.parse(`${workout.date}T07:05:00Z`),
        },
        createdAt: now,
        updatedAt: now,
      });
      return;
    }
    const log: RunLog = {
      id: `log-${workout.date}`,
      athleteId: demoIds.athlete,
      date: workout.date,
      source: "manual",
      plannedWorkoutId: workout.id,
      matchedBy: "athlete",
      distanceMetres: plannedMetres + [0, 100, -200, 300][index % 4],
      durationSeconds: plannedSeconds + [0, 30, -20, 60][index % 4],
      zone: workout.zone,
      feeling: (5 + (index % 4)) as RunLog["feeling"],
      createdAt: now,
      updatedAt: now,
    };
    if (index % 3 === 0) log.comment = "Legs felt fine from the start.";
    logs.push(log);
  });

  const drafts: PlanDraft[] = [
    {
      plan: {
        id: DRAFT_ID,
        athleteId: demoIds.secondAthlete,
        coachId: demoIds.coach,
        name: "Autumn 10 K",
        description: "Six weeks to a 10 K: two easy runs, one session of intervals.",
        startDate: addDays(weekStartOf(today), 7),
        endDate: addDays(weekStartOf(today), 7 + 6 * 7 - 1),
        createdAt: now,
        updatedAt: now,
      },
      workouts: {
        "draft-1": {
          id: "draft-1",
          planId: DRAFT_ID,
          athleteId: demoIds.secondAthlete,
          date: addDays(weekStartOf(today), 8),
          title: "Easy run",
          type: "easy",
          distanceMetres: 5000,
          durationSeconds: 1800,
          zone: 2,
        },
        "draft-2": {
          id: "draft-2",
          planId: DRAFT_ID,
          athleteId: demoIds.secondAthlete,
          date: addDays(weekStartOf(today), 10),
          title: "Intervals: 4 × 400 m",
          type: "intervals",
          distanceMetres: 8000,
          durationSeconds: 2640,
          zone: 4,
        },
      },
    },
  ];

  return {
    coachId: demoIds.coach,
    plans: [demoPlan(start, end, now)],
    workouts,
    logs,
    strength,
    drafts,
    notes: [
      // Today's run has no log yet (the import is still to come), so its notes stand alone.
      { athleteId: demoIds.athlete, date: today, notes: { feeling: 6, comment: "Legs felt heavy for the first 3 km, then loosened up." } },
      // A note with photos, on a day with a run.
      {
        athleteId: demoIds.athlete,
        date: addDays(today, -2),
        notes: { feeling: 4, comment: "Left calf tight from the first kilometer. Eased off at 6 km.", attachments: sampleAttachments(2, demoIds.athlete) },
      },
      // A check-in on a day with no run: how the athlete feels, said to the coach.
      { athleteId: demoIds.athlete, date: addDays(today, -4), notes: { feeling: 5, comment: "Sleeping badly this week, and work is heavy. Not sure the long run will go well." } },
    ],
  };
}

/** The demo seed for the day the module loads. */
export const demoTraining = /* @__PURE__ */ demoTrainingSeed(dateKeyOf(new Date()));
