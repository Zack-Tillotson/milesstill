// A 26-week plan for developing the progress views. Runs are logged up to today, with some missed, a cross-training
// day in every third week (no distance), and a Garmin import at the end. Where today falls in the plan is set by
// `position`. The seed is built from the day it is called, so the plan is never stale.
import { addDays, dateKeyOf, type DateKey } from "@milestill/shared";
import type { HeartRateZone, Plan, PlannedWorkout, RunLog, WorkoutType } from "../model/records";
import type { TrainingSeed } from "./memoryTraining";
import { demoIds } from "./demo";

export const LONG_PLAN_WEEKS = 26;
const PLAN_ID = "plan-long-marathon";
const KM = 1000;
const SECONDS_PER_KM = 330;
/** Every ninth run is left unlogged, so the progress has missed runs in it. */
const MISSED_EVERY = 9;

/** Where today falls in the plan: complete weeks since the plan started, and days into the week that follows them. */
export type PlanPosition = { weeksIn: number; daysIn: number };

export const LONG_PLAN_POSITIONS = {
  /** The plan started three days ago: the first run is logged, and the rest of the first week is still to come. */
  justStarted: { weeksIn: 0, daysIn: 3 },
  /** Week 13 of 26. */
  middle: { weeksIn: 12, daysIn: 2 },
  /** Week 24 of 26, with the taper close. */
  nearEnd: { weeksIn: 23, daysIn: 4 },
} satisfies Record<string, PlanPosition>;

type Template = { type: WorkoutType; title: string; km?: number; minutes?: number; zone?: HeartRateZone; notes?: string };

/** The long run grows week by week, steps back every fourth week, and tapers in the last two. */
function longRunKm(week: number): number {
  if (week === LONG_PLAN_WEEKS - 2) return 22;
  if (week === LONG_PLAN_WEEKS - 1) return 14;
  const ramp = 14 + week * 0.8;
  return Math.round(week % 4 === 3 ? ramp * 0.85 : ramp);
}

/** The week's pattern, counted from the first day of the plan. */
function templateFor(day: number, week: number): Template {
  switch (day) {
    case 0:
      return { type: "rest", title: "Rest" };
    case 1:
      return { type: "intervals", title: "Intervals: 6 × 800 m", km: 10, zone: 4 };
    case 2:
      return { type: "easy", title: "Easy run", km: 8, zone: 2 };
    case 3:
      return { type: "tempo", title: "Tempo: 8 km steady", km: 12, zone: 3 };
    case 4:
      return week % 3 === 1
        ? { type: "cross", title: "Cross training: bike", minutes: 45, zone: 2, notes: "Easy spin. It is for the legs, not the heart rate." }
        : { type: "rest", title: "Rest" };
    case 5:
      return { type: "recovery", title: "Recovery run", km: 6, zone: 1 };
    default:
      return {
        type: "long",
        title: "Long run",
        km: longRunKm(week),
        zone: 2,
        notes: week === LONG_PLAN_WEEKS - 1 ? "Taper week. Keep it easy and get your shoes ready." : undefined,
      };
  }
}

/** The plan's workouts, the logs before `today`, and one plan for the athlete. */
export function longPlanSeed(position: PlanPosition, today: DateKey = dateKeyOf(new Date()), now: number = Date.now()): TrainingSeed {
  const start = addDays(today, -(position.weeksIn * 7 + position.daysIn));
  const end = addDays(start, LONG_PLAN_WEEKS * 7 - 1);
  const workouts: PlannedWorkout[] = [];

  for (let index = 0; index < LONG_PLAN_WEEKS * 7; index++) {
    const week = Math.floor(index / 7);
    const date = addDays(start, index);
    const template = templateFor(index % 7, week);
    const workout: PlannedWorkout = {
      id: `${date}-${template.type}`,
      planId: PLAN_ID,
      athleteId: demoIds.athlete,
      date,
      title: template.title,
      type: template.type,
    };
    if (template.km !== undefined) {
      workout.distanceMetres = template.km * KM;
      workout.durationSeconds = Math.round(template.km * SECONDS_PER_KM);
    }
    if (template.minutes !== undefined) workout.durationSeconds = template.minutes * 60;
    if (template.zone !== undefined) workout.zone = template.zone;
    if (template.notes) workout.notes = template.notes;
    workouts.push(workout);
  }

  // Logs for the workouts before today. The last one is an import from Garmin, which the athlete has edited.
  const past = workouts.filter((w) => w.type !== "rest" && w.date < today);
  const logs: RunLog[] = [];
  past.forEach((workout, index) => {
    if (index % MISSED_EVERY === MISSED_EVERY - 4) return;
    const plannedMetres = workout.distanceMetres ?? 0;
    const plannedSeconds = workout.durationSeconds ?? 0;
    if (index === past.length - 1) {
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
        externalId: `garmin-long-${workout.date}`,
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
    const drift = [0, 100, -200, 300, 0, -100][index % 6];
    const log: RunLog = {
      id: `log-${workout.date}`,
      athleteId: demoIds.athlete,
      date: workout.date,
      source: "manual",
      plannedWorkoutId: workout.id,
      matchedBy: "athlete",
      distanceMetres: plannedMetres === 0 ? 0 : plannedMetres + drift,
      durationSeconds: plannedSeconds + [0, 30, -20, 60][index % 4],
      feeling: (4 + (index % 5)) as RunLog["feeling"],
      createdAt: now,
      updatedAt: now,
    };
    if (workout.zone !== undefined) log.zone = workout.zone;
    if (index % 3 === 0) log.comment = "Legs felt fine from the start.";
    logs.push(log);
  });

  const plan: Plan = {
    id: PLAN_ID,
    athleteId: demoIds.athlete,
    coachId: demoIds.coach,
    name: "Marathon build, 26 weeks",
    description: "Three runs and a cross-training session in most weeks, a long run each weekend, and a taper at the end.",
    startDate: start,
    endDate: end,
    createdAt: now,
    updatedAt: now,
  };

  return { coachId: demoIds.coach, plans: [plan], workouts: workouts.sort((a, b) => a.date.localeCompare(b.date)), logs };
}
