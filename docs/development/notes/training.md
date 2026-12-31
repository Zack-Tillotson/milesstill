# Notes: training (athlete side)

> This document describes the build before the single-owner refactor (commits 37ebaf2 onwards). The current design is `docs/detailed-design.md` and `docs/high-level-design.md` (ADR-026, ADR-027). The coach-side reads, plan drafts and assigned plans below no longer hold, because the owner has one plan (`plan/{uid}`) edited in place (ADR-027).

Working notes from the training work package (branch `wp/training-athlete`). The lead folds these into `docs/high-level-design.md` and `docs/detailed-design.md`. This file is not a design document. It records what the code does, and where the design needs a change.

## What was built

| View | Route | Requirement | Props | Notes |
| --- | --- | --- | --- | --- |
| `WeekPlanView` (V-12) | `/app/` | FR-008 | `athleteId?`, `readOnly?`, `logHref(workoutId)`, `editLogHref(logRef)?`, `initialDate?` | Seven days with status (`WeekStrip`), the selected day's runs and logged runs, previous and next week. Live for the visible week. |
| `LogRunView` (V-13) | `/app/log/?w=<workoutId>` | FR-009, NFR-001 | `workoutId?`, `athleteId?`, `backHref?`, `onSaved?(log)` | Date (default today or the planned run's date), `DistanceField`, `DurationField`, pace (`Num`), `HeartRateZonePicker`, `FeelingScale`, comment. Saves through `logs.createLog`. |
| `ImportedRunView` (V-14) | `/app/log/?l=<date>_<logId>` | FR-016, FR-017 | `logId`, `date`, `athleteId?`, `onSaved?(log)` | Imported values beside current values for an import, editable fields, re-match to a planned run of that day, "Reset to import". |
| `ProgressView` (V-15) | `/app/progress/` | FR-010 | `athleteId?` | Last 12 weeks: summary row (this week, runs done of planned, adherence, longest run), CSS bars (planned is an outline, actual is solid), table beside or visually hidden. |
| `RunListView` (V-26) | none (composition) | FR-018 | `athleteId`, `from`, `to`, `onSelect?(log)` | Read only. Source badge, matched or unplanned, distance, time, zone. |

Shared components (each with a story): `RunFigures`, `LogSourceBadge`, `RunLogFields`.

Routes: `apps/web/app/app/page.tsx` (WeekPlanView), `apps/web/app/app/log/page.tsx` (LogRunView for `w`, ImportedRunView for `l`, both in `Suspense`), `apps/web/app/app/progress/page.tsx` (ProgressView). `routes.ts` is not changed: `/app/log/` already lists `w` and `l`.

## Ports (`packages/training/src/ports.ts`)

```ts
TrainingPorts = { plans: PlanReadPort; logs: LogPort; authoring: PlanAuthoringPort }
PlanReadPort  = subscribeWorkouts(athleteId, from, to, onData, onError?) | getWorkout(athleteId, workoutId) | getActivePlan(athleteId) | listPlans(athleteId)
LogPort       = subscribeLogs(athleteId, from, to, onData, onError?) | getLog(athleteId, date, id) | createLog(input) | updateLog(athleteId, date, id, patch) | deleteLog(athleteId, date, id)
PlanAuthoringPort = listDrafts(coachId) | getDraft(coachId, planId) | saveDraft(input) | assign(planId, athleteId) | listAssigned(athleteId)
```

Additions beyond the brief, for the lead to confirm:

- `PlanReadPort.getWorkout(athleteId, workoutId)`. `?w=` carries only the workout id, and the log view needs the workout's date and details. The database path is `workouts/{athleteId}/{date}/{id}`, so the adapter reads the athlete's workouts and finds the id. This is one read of the athlete's plan, not a scan of the whole database.
- `onError` on the two subscriptions, so the views can show an error state.
- The authoring port returns full drafts (`PlanDraft`: plan plus workouts) from `listDrafts` and `getDraft`.

Memory: `createMemoryTrainingPorts(seed?)`, `demoTraining` (built for the day the module loads), `demoTrainingSeed(today)`, `demoIds` (coach Sam Rivera `coach-sam`, athlete Alex Chen `athlete-alex`, Jo Park `athlete-jo`). Hooks: `TrainingProvider`, `useTrainingPorts()`.

Firebase: `packages/firebase/src/training/` with `createTrainingPorts(deps: DataDeps): TrainingPorts`. The adapter is `buildTrainingPorts(backend)`, which takes a small `TrainingStore` (read, range read, subscribe, write, new key) and the two callables. `realtimeStore(db)` implements the store over the SDK. `fakeDatabase.ts` implements it in memory for the tests, and refuses `undefined` values as the real database does.

## Pure rules added (`packages/training/src/model/`)

| File | Rules |
| --- | --- |
| `week.ts` | Monday-start weeks, `weekStartOf`, `weekDays`, `weekRange`, `recentWeekStarts`, date labels in words (no locale). |
| `status.ts` | `dayStatusFor`, `weekStatusFor(workouts, logs, today, days?)`. A logged run is "done". Today is "today". A past run with no log is "missed". No run planned is "rest". |
| `volume.ts` | `weeklyVolume`, `adherencePercent`, `progressSummary`. |
| `pace.ts` | `paceSecondsPerUnit`, `formatPace` (per km or mile). |
| `matching.ts` | `matchActivityToWorkout(activity, workouts, existing?)` (FR-016). Same date, rest excluded, closest distance when several. An athlete's match always wins. |
| `runLog.ts` | `newRunLog`, `editRunLog` (keeps `original`), `resetPatch`, `isEdited`, `applyImport` (for the Garmin re-import: keeps `original`, keeps the athlete's edits, recomputes an automatic match). |
| `logValidation.ts` | `validateRunLog` (date not in the future, distance and time above zero and within limits, zone 1 to 5, feeling 1 to 10, comment up to 2,000 characters). |
| `plan.ts` | `activePlanFor` (covers today, else latest updated), `buildPlanDraft` (shape of a `savePlan` input, for the in-memory port). |
| `logRef.ts` | `logRef(date, id)` and `parseLogRef`, the `?l=` encoding. |
| `labels.ts`, `records.ts`, `contracts.ts` | Labels only. `records.ts` and `contracts.ts` are unchanged. |

## Data read and written

| Path (`paths.ts`) | Read by the views (through the adapter) | Written by the adapter |
| --- | --- | --- |
| `workouts/{athleteId}` | range by date (week, progress, a day). The whole athlete subtree for `getWorkout` | none |
| `plans/{athleteId}` | `getActivePlan`, `listPlans`, `listAssigned` | none |
| `logs/{athleteId}/{date}/{logId}` | range by date (week, progress, run list, a day), `getLog` | `createLog` (new key on the client, a manual log), `updateLog` (read, `editRunLog`, write), `deleteLog` |
| `planDrafts/{coachId}` and `planDrafts/{coachId}/{planId}` | `listDrafts`, `getDraft` (coach only) | none (through `savePlan`) |

Callables (`packages/training/src/contracts.ts`, called with `callTraining`): `savePlan` (coach) for `saveDraft`, and `assignPlan` (coach) for `assign`.

## Rules needed (the rules agent owns `database.rules.json`)

Nothing in `database.rules.json` covers these paths yet. Each rule needs a test in `packages/firebase/rules/` for owner, the athlete's coach, another coach, another athlete and anonymous.

1. `workouts/{athleteId}` and `plans/{athleteId}`: read by the athlete (own uid) and by the athlete's coach (relationship). No writes from the client.
2. `logs/{athleteId}/{date}/{logId}`:
   - Read: the athlete and the athlete's coach (FR-018).
   - Create: the athlete only, with `source == "manual"`, no `original`, and no `externalId`.
   - Update: the athlete only, on their own log, which may be manual or `garmin`. `source`, `externalId`, `athleteId`, `date`, `createdAt` cannot change. `original` can be set once (on a garmin log that has none) and never changed or removed. `matchedBy` is `auto` or `athlete`. Garmin log writes by the function are admin writes and are not restricted by these rules.
   - Validate: `distanceMetres` 0 to 1,000,000; `durationSeconds` 0 to 1,000,000; `zone` 1 to 5 when present; `feeling` 1 to 10 when present; `comment` up to 2,000 characters; `plannedWorkoutId` a string when present; the timestamps are numbers.
   - Delete: the athlete, own logs. No view calls `deleteLog`.
3. `planDrafts/{coachId}`: read and write by that coach only (uid equals `coachId`, and the coach role). The athlete never reads drafts.

## Functions behavior needed (the functions agent owns `apps/functions`)

- `assignPlan`: copy the draft into `plans/{athleteId}/{planId}` and each workout into `workouts/{athleteId}/{date}/{workoutId}`, keeping the workout ids. Remove the workouts this plan id already has for the athlete first, so a re-assign replaces them (api.md A2). Keep the draft.
- `savePlan`: shape the input with `buildPlanDraft` (the same rule the in-memory port uses). Keep `createdAt` on an update. Refuse a workout outside the plan's dates.
- The Garmin import: call `matchActivityToWorkout` (or `applyImport`, which does the whole upsert) from `@milesstill/training`, never the match by hand. The import never writes `original` again on an existing log.

## Assumptions

1. **Weeks start on Monday** (ISO). The week strip, the progress chart and the `This week` control use it.
2. **Day status.** Logged is done, whatever the day. Today with no log is "today". Before today, a planned run with no log is "missed". A day with no run (or a rest workout) is "rest". A future run is "planned". A log on a day counts that day as done (the date rule, FR-016).
3. **Adherence** is the runs dated on or before today that have a log on their date, divided by the runs due. Planned runs with no log are missed. Rest workouts are not runs. Null when none are due.
4. **Matching uses the date**, then the closest distance. An athlete's own match is never replaced by the rule.
5. **The athlete's log from a planned run** is matched by the athlete (`matchedBy: "athlete"`). A manual run with no planned run has no match, so it shows as unplanned.
6. **Logs cannot be dated in the future**, and a run must have a distance and time above zero. Limits: 1,000 km, 1,000,000 seconds, a 2,000-character comment (api.md A10).
7. **Reset to import** puts back distance, time and zone. Feeling, comment and the match stay, because they are the athlete's own annotations.
8. **Re-matching** on an imported run sets the match to the chosen run (or none) and records it as the athlete's choice.
9. **Active plan**: the plan whose dates cover today (the latest starting one if several), else the most recently updated assigned plan (api.md A2). A plan that has ended still shows, with its weeks as rest.
10. **The log link** is `?l=<date>_<logId>`. The route parses it with `parseLogRef`, and a bad value shows a message. The date comes first because the path needs it.
11. **Units** are kilometers everywhere. There is no unit setting yet, so every distance and pace is per km.
12. **Editing is a read, then a write.** `updateLog` reads the log and writes it back without a transaction. Two devices editing the same run at once can lose one edit. A transaction on the log path would close this. It is not built, because the store seam has no transaction yet.
13. **The clock** is read when a view mounts. A tab left open past midnight keeps yesterday's "today" until it is reopened. Demo data is also built when its module loads.
14. **Coach view**: `WeekPlanView` with `readOnly` has no links to log or edit. It still calls `useSession()` (the coach's own session), and uses `athleteId` for the data.
15. **Drafts** appear only to their coach through `listDrafts`. An athlete never reads them.
16. **Saved state**: after a log is saved, the form shows "Run saved" and the save button is disabled. The route does not navigate away; the athlete goes back with the link.
17. **`weekStatusFor` takes the days as a fourth argument**, defaulting to the week of today. This is a small change to the brief's signature, so the week can be any seven days.
18. **Storybook**: story files are plain CSF objects with prop types. `packages/training` has no `@storybook/react-vite` dependency, and the brief says not to add dependencies.

## Requested changes

1. **`apps/web/src/data/DataProviders.tsx`** (the lead): mount the provider inside the session. Without it, `/app/`, `/app/log/` and `/app/progress/` throw "useTrainingPorts must be used inside TrainingProvider". Wiring line below.
2. **`packages/firebase/src/index.ts`**: one line added, `export { createTrainingPorts } from "./training";`. The DataProviders line needs it.
3. **`database.rules.json` and `packages/firebase/rules/`** (rules agent): the rules in the section above.
4. **`apps/functions`** (functions agent): `assignPlan` and `savePlan` as described; the Garmin import uses the training matching and `applyImport`.
5. **HLD and DLD** (lead): views V-12 to V-15 and V-26 now use the port names `PlanReadPort`, `LogPort` and `PlanAuthoringPort` (not `PlanRepository` and `LogRepository`). Add `getWorkout`. The log reference is `?l=<date>_<logId>`. The `weekStatusFor` day list and the status rules belong in the DLD's view section.
6. **Coach views** (the next agent): `WeekPlanView` takes `athleteId` and `readOnly`. `ProgressView` takes `athleteId`. `RunListView` takes `athleteId`, `from`, `to` and `onSelect`. `PlanAuthoringPort` is complete and both the in-memory and the Firebase versions implement it.

## Wiring (for `apps/web/src/data/DataProviders.tsx`)

```tsx
import { createTrainingPorts } from "@milesstill/firebase";
import { TrainingProvider } from "@milesstill/training";
// ... inside SessionProvider, around the children:
<TrainingProvider ports={createTrainingPorts(deps)}>{children}</TrainingProvider>
```

## Tests

| Package | Files | Tests | What |
| --- | --- | --- | --- |
| `training` | 18 | 98 | Model rules (week, status, volume, pace, matching, log edits and imports, validation, plan, log reference), the memory ports and demo data, and a server-render smoke test per view and the story provider. |
| `firebase` | 7 | 44 | The adapter over a fake database (`src/training/adapter.test.ts`, 18 tests: mapping, ranges and live updates, creates and edits with original kept, drafts, callables), plus the existing tests. |

## Stories

`Training/Views/WeekPlan`: Default, Rest Day, Missed Run, Logged, Read Only For Coach, No Plan, Loading, Error State.
`Training/Views/LogRun`: Default, From Planned Run, Planned Run Not Found, Loading, Error State.
`Training/Views/ImportedRun`: Imported With Edits, Imported Unedited, Manual Run, Not Found, Loading, Error State.
`Training/Views/Progress`: Default, Empty Progress, Loading, Error State.
`Training/Views/RunList`: Default, Selectable, Empty, Loading, Error State.
`Training/Components/RunFigures`, `Training/Components/LogSourceBadge`, `Training/Components/RunLogFields`.

The brief's "Training/Views/<Name> for each view and state" is read as one title per view, with a named story per state.

## Verification

- `pnpm typecheck`: 12 tasks pass.
- `pnpm -r test`: all packages pass.
- `node scripts/check-boundaries.mjs`: passes.
- `pnpm --filter @milesstill/storybook build-storybook`: builds. The Training titles are in `index.json` as listed above.
- The accessibility addon runs in the browser, not at build time. It was not run here, so the stories still need one pass in Storybook.
- `pnpm test:rules`: see the run log in the report.

_Folded into `docs/high-level-design.md` (v0.13) and `docs/detailed-design.md` (v0.4) on 2026-12-20._
