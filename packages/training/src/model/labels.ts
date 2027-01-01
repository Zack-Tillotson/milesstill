// Words for the stored codes. The product says "run" and "athlete", and never "trainer".
import type { HeartRateZone, LogSource, WorkoutType } from "./records";
import type { DayStatus } from "./status";

export const WORKOUT_TYPE_LABELS: Record<WorkoutType, string> = {
  easy: "Easy run",
  long: "Long run",
  tempo: "Tempo run",
  intervals: "Intervals",
  recovery: "Recovery run",
  race: "Race",
  rest: "Rest",
  cross: "Cross training",
  strength: "Strength",
};

export const DAY_STATUS_LABELS: Record<DayStatus, string> = {
  done: "Done",
  missed: "Missed",
  today: "Today",
  planned: "Planned",
  rest: "Rest",
};

export const LOG_SOURCE_LABELS: Record<LogSource, string> = {
  manual: "Logged by you",
  garmin: "Garmin import",
};

const ZONE_NAMES: Record<HeartRateZone, string> = {
  1: "Recovery",
  2: "Easy",
  3: "Aerobic",
  4: "Threshold",
  5: "VO2 max",
};

/** "Z2 Easy". The zone number is always shown, so color is not the only cue. */
export function zoneLabel(zone: HeartRateZone): string {
  return `Z${zone} ${ZONE_NAMES[zone]}`;
}
