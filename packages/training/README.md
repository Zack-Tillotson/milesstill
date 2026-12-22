# @milesstill/training

Plans and runs: templates, plans, planned workouts, run logs, matching, volume and adherence.

## Owns

The plan and log records, the copy-from-template rule (a copy is independent of its template), log validation (heart-rate zone, feeling scale, distance and time), date matching of a log to a planned workout, and the `ActivitySource` and `ImportedActivity` types that `garmin` implements.

## Requirements

Plan templates (FR-001), create and assign plans (FR-005), the assigned plan (FR-008), logging a run (FR-009), progress and volume (FR-010), matching and editing imports (FR-016, FR-017), coach visibility of imports (FR-018).

## Routes

`/app/`, `/app/log/`, `/app/progress/`, `/app/coach/plans/`, `/app/admin/templates/`. The route registry is `apps/web/src/navigation/routes.ts`; the pages are one-line files in `apps/web/app/`.

## Records and contracts

- `src/model/records.ts`: the plan, draft, planned workout, run log, and imported activity records, the `ActivitySource` port, and the guards and rules on them (zones, feeling, plan dates, dominant zone). Tested in `src/model/records.test.ts`.
- `src/contracts.ts`: the callables `savePlan` (coach, writes a draft) and `assignPlan` (coach, publishes it to the athlete). Input types for the plan editor are here too.

## Status

The athlete side is built: the week (`WeekPlanView`), logging a run (`LogRunView`), an existing or imported run (`ImportedRunView`), progress (`ProgressView`) and the read-only run list (`RunListView`). The ports (`ports.ts`) cover the coach side too, and the coach views are built on them next. The Firebase adapter is in `packages/firebase/src/training/`.

## Structure

```text
src/
  index.ts                      The public API. One line per view.
  ports.ts                      PlanReadPort, LogPort, PlanAuthoringPort, and TrainingPorts.
  TrainingProvider.tsx          TrainingProvider and useTrainingPorts.
  contracts.ts                  The callables savePlan and assignPlan, and their input types.
  model/                        Records and pure rules: weeks, day status, volume and adherence, pace,
                                activity matching (FR-016), log validation, log edits and imports (FR-017),
                                active plan, draft shaping, and the `l=` log reference. Tested beside each file.
  memory/                       createMemoryTrainingPorts, demoTraining, and the story provider.
  components/                   RunFigures, LogSourceBadge, RunLogFields (each with a story).
  hooks/useData.ts              Live and one-shot reads with loading, error and retry.
  views/<Name>/<Name>View.tsx   The views. Each holds its components/ folder.
```

Views take links and callbacks as props. They read data through a port from React context, so they run with the in-memory implementation in Storybook and with the Firebase one in the app. They do not import `next/link` or `firebase`.

Notes for the lead and the other agents: `docs/development/notes/training.md`.

## May depend on

`shared`, `identity`, `coaching` and `core`. It must not import `firebase`, `next`, or `@milesstill/firebase`. `pnpm check:boundaries` enforces this.

## Commands

```bash
pnpm test         # unit tests in src/
pnpm typecheck
```

Design references: High-level design sections 9.1 (`plans`, `logs`) and 9.2 (plan, planned workout, log); PRD NFR-001 (logging in under 60 seconds).

How to build a feature here: `docs/development/feature-guide.md`.
