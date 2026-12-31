# @milesstill/training

The owner's plan and runs: the one plan and its planned workouts, run logs and imported runs, strength sessions, the diary, and the countdown to the race.

## Owns

The plan, planned workout, run log, strength session and diary records, and the rules on them: the plan's dates, log validation (heart-rate zone, feeling scale, distance and time), date matching of a log to a planned workout, editing and resetting an import, the volume and adherence figures, and the countdown. It also owns the `ActivitySource` and `ImportedActivity` types that `garmin` implements.

## Requirements

The plan (FR-005), the owner's week and progress (FR-008, FR-010), logging a run (FR-009), matching and editing imports (FR-016, FR-017), the diary (FR-020, FR-021), and strength sessions (FR-025).

## Routes

`/app/` (Training), `/app/plan/` (Plan), `/app/diary/` (Diary), `/app/log/?w=&l=` (a planned run, or an existing or imported run), and `/app/strength/?d=&s=` (a strength session). The route registry is `apps/web/src/navigation/routes.ts`; the pages are short files in `apps/web/app/`.

## Records and contracts

- `src/model/records.ts`: the plan, planned workout, run log, strength session and imported activity records, the `ActivitySource` type, and the guards and rules on them (zones, feeling, plan dates, dominant zone). Tested in `src/model/records.test.ts`.
- `src/model/diary.ts` and `src/model/notes.ts`: the diary entry for a day (how it felt, what was written, photos), and the diary's list, one row per day, newest first.
- `src/model/countdown.ts`: the days to the owner's race, in days and in words.
- `src/contracts.ts`: the callable `savePlan` (owner). It writes the plan and makes the owner's workouts exactly the ones given. A run matched to a removed workout keeps the run and loses the match (D-126). `PlanInput` and `PlannedWorkoutInput` are its input types.
- Logs, strength sessions and diary entries are direct database writes under the rules.

## Status

Built, and mounted by the app: `TrainingView` (`/app/`), `PlanEditorView` (`/app/plan/`), `DiaryView` and `DiaryDayView` (`/app/diary/`), `LogRunView` and `ImportedRunView` (`/app/log/`), and `StrengthLogView` (`/app/strength/`). `WeekPlanView`, `ProgressView`, `RunListView` and `DayNotesView` are built and have stories, but no page mounts them. The Firebase adapter is in `packages/firebase/src/training/`.

## Structure

```text
src/
  index.ts                      The public API. One line per view.
  ports.ts                      PlanReadPort, PlanEditPort, LogPort, StrengthPort, DiaryPort, and TrainingPorts.
  TrainingProvider.tsx          TrainingProvider and useTrainingPorts.
  contracts.ts                  The callable savePlan, and its input types.
  model/                        Records and pure rules: weeks, day status, volume and adherence, pace,
                                activity matching (FR-016), log validation, log edits and imports (FR-017),
                                the plan and its editor, the diary, strength sessions, the countdown, and the `l=` log reference. Tested beside each file.
  memory/                       createMemoryTrainingPorts, demoTraining, and the story provider.
  components/                   Each with a story: RaceCountdown, PlanProgressPreview, PlanProgressChart, PlanWeekCalendar,
                                RunFigures, RunLogFields, RunNotes, StrengthSessionFigures, LogSourceBadge, WorkoutTypeIcon,
                                WorkoutUnitToggle (with FlippableRunFigures), and ReviewedAction.
  hooks/                        useData (live and one-shot reads with loading, error and retry), and useStrengthSessions.
  views/<Name>/<Name>View.tsx   The views. Each holds its components/ folder.
```

Views take links and callbacks as props. They read data through a port from React context, so they run with the in-memory implementation in Storybook and with the Firebase one in the app. They do not import `next/link` or `firebase`.

Notes for the lead and the other agents: `docs/development/notes/training.md`.

## May depend on

`shared`, `identity`, `media` and `core`. It must not import `firebase`, `next`, or `@milesstill/firebase`. `pnpm check:boundaries` enforces this.

## Commands

```bash
pnpm test         # unit tests in src/
pnpm typecheck
```

Design references: High-level design sections 9.1 (`plans`, `logs`) and 9.2 (plan, planned workout, log); ADR-027 (one race owns one plan); D-123 (strength sessions); PRD NFR-001 (logging in under 60 seconds).

How to build a feature here: `docs/development/feature-guide.md`.
