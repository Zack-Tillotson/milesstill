// Public API of @milesstill/training. See README.md for what this package owns.

// Ports, the provider, and the in-memory implementation and demo data.
export { TrainingProvider, useTrainingPorts } from "./TrainingProvider";
export type { AssignResult, DeleteDraftResult, LogPort, PlanAuthoringPort, PlanReadPort, RemovePlanResult, SaveDraftInput, SaveDraftResult, StrengthPort, TrainingPorts, Unsubscribe } from "./ports";
export { createMemoryTrainingPorts, type TrainingSeed } from "./memory/memoryTraining";
export { demoIds, demoTraining, demoTrainingSeed, type DemoSeed } from "./memory/demo";

// Views. One line each (see docs/development/views-plan.md).
export { WeekPlanView, type WeekPlanViewProps } from "./views/WeekPlan/WeekPlanView";
export { LogRunView, type LogRunViewProps } from "./views/LogRun/LogRunView";
export { ImportedRunView, type ImportedRunViewProps } from "./views/ImportedRun/ImportedRunView";
export { ProgressView, type ProgressViewProps } from "./views/Progress/ProgressView";
export { TrainingView, type TrainingViewProps } from "./views/Training/TrainingView";
export { DayNotesView, type DayNotesViewProps } from "./views/DayNotes/DayNotesView";
export { DayCheckInView, type DayCheckInViewProps } from "./views/DayCheckIn/DayCheckInView";
export { RecentNotesView, type RecentNotesViewProps } from "./views/RecentNotes/RecentNotesView";
export { RunListView, type RunListViewProps } from "./views/RunList/RunListView";
export { CoachPlansView, type CoachPlansViewProps } from "./views/CoachPlans/CoachPlansView";
export { PlanEditorView, type PlanEditorViewProps } from "./views/PlanEditor/PlanEditorView";

// Pure rules.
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
} from "./model/records";
export { trainingCallableNames, type PlanInput, type PlannedWorkoutInput, type TrainingCallables } from "./contracts";
export { DAY_STATUSES, dayStatusFor, weekStatusFor, type DayStatus } from "./model/status";
export { STRENGTH_LIMITS, newManualStrengthSession, strengthDayStatus, validateStrengthInput, type StrengthErrors, type StrengthInput } from "./model/strength";
export { editStrengthSession, newStrengthSession, type StrengthCreateInput, type StrengthPatch } from "./model/strengthLog";
export { isStrengthEntry, weekEntries, type WeekEntry } from "./model/weekList";
export { isRunWorkout } from "./model/records";
export { adherencePercent, progressSummary, weeklyVolume, type ProgressSummary, type WeekVolume } from "./model/volume";
export { formatPace, paceSecondsPerUnit, type PaceUnit } from "./model/pace";
export { SAME_RUN_DISTANCE_TOLERANCE, findManualMatch, matchActivityToWorkout, type MatchResult } from "./model/matching";
export {
  applyImport,
  editRunLog,
  isEdited,
  linkManualLog,
  newRunLog,
  resetPatch,
  type CreateLogInput,
  type LogPatch,
} from "./model/runLog";
export {
  NOTE_LIMITS,
  dayNotesFor,
  hasNotes,
  feelingByDate,
  notesFormOf,
  notesFromForm,
  validateNotes,
  type DayNotes,
  type NotesErrors,
  type NotesForm,
} from "./model/notes";
export { LOG_LIMITS, hasErrors, validateRunLog, type LogErrors, type LogFormField, type LogFormInput } from "./model/logValidation";
export { MAX_WORKOUTS_PER_PLAN, activePlanFor, buildPlanDraft, type SavePlanInput } from "./model/plan";
export { deleteDraftConfirmation, removeConfirmation, type RosterAthlete } from "./model/planList";
export { logRef, parseLogRef } from "./model/logRef";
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
} from "./model/week";
export { LOG_SOURCE_LABELS, WORKOUT_TYPE_LABELS, zoneLabel } from "./model/labels";
export { WORKOUT_TYPE_ICONS, WorkoutTypeIcon } from "./components/WorkoutTypeIcon/WorkoutTypeIcon";
export { PlanProgressPreview } from "./components/PlanProgressPreview/PlanProgressPreview";
export { FlippableRunFigures } from "./components/WorkoutUnitToggle/FlippableRunFigures";
export { WorkoutUnitToggle } from "./components/WorkoutUnitToggle/WorkoutUnitToggle";
export { useWorkoutUnit } from "./components/WorkoutUnitToggle/useWorkoutUnit";
export { StrengthLogView, type StrengthLogViewProps } from "./views/StrengthLog/StrengthLogView";
export { StrengthSessionFigures } from "./components/StrengthSessionFigures/StrengthSessionFigures";
