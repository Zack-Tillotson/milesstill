// The pure rules and record types of @milesstill/training, without the views or the React providers.
// Server code (apps/functions, packages/garmin) imports from here, so its bundle carries no React or Mantine.
// The public index (src/index.ts) re-exports the same rules for the app.
export {
  HEART_RATE_ZONES,
  LOG_SOURCES,
  MATCH_SOURCES,
  WORKOUT_TYPES,
  dominantZone,
  isFeeling,
  isHeartRateZone,
  isLogSource,
  isValidMetrics,
  isValidPlanRange,
  isRunWorkout,
  isWorkoutType,
  type ActivitySource,
  type DateRange,
  type Feeling,
  type HeartRateZone,
  type ImportedActivity,
  type ImportedStrengthSession,
  type StrengthSession,
  type LogOriginal,
  type LogSource,
  type MatchSource,
  type Plan,
  type PlanDraft,
  type PlannedWorkout,
  type RunLog,
  type WorkoutType,
} from "./records";
export { DAY_STATUSES, dayStatusFor, weekStatusFor, type DayStatus } from "./status";
export { NOTE_LIMITS, hasNotes, notesFromForm, validateNotes, type DayNotes, type NotesErrors, type NotesForm } from "./notes";
export { STRENGTH_LIMITS, newManualStrengthSession, strengthDayStatus, validateStrengthInput, type StrengthErrors, type StrengthInput } from "./strength";
export { editStrengthSession, newStrengthSession, type StrengthCreateInput, type StrengthPatch } from "./strengthLog";
export { isStrengthEntry, weekEntries, type WeekEntry } from "./weekList";
export { adherencePercent, progressSummary, weeklyVolume, type ProgressSummary, type WeekVolume } from "./volume";
export { formatPace, paceSecondsPerUnit, type PaceUnit } from "./pace";
export { SAME_RUN_DISTANCE_TOLERANCE, findManualMatch, matchActivityToWorkout, type MatchResult } from "./matching";
export { applyImport, editRunLog, isEdited, linkManualLog, newRunLog, resetPatch, type CreateLogInput, type LogPatch } from "./runLog";
export { LOG_LIMITS, hasErrors, validateRunLog, type LogErrors, type LogFormField, type LogFormInput } from "./logValidation";
export { MAX_WORKOUTS_PER_PLAN, activePlanFor, buildPlanDraft, type SavePlanInput } from "./plan";
export { logRef, parseLogRef } from "./logRef";
export {
  formatDayMonth,
  formatLongDate,
  formatWeekRange,
  inRange,
  recentWeekStarts,
  shiftWeek,
  weekDays,
  weekRange,
  weekStartOf,
  weekdayIndex,
  weekdayLabel,
} from "./week";
export { LOG_SOURCE_LABELS, WORKOUT_TYPE_LABELS, zoneLabel } from "./labels";
