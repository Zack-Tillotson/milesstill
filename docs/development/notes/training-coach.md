# Notes: training (coach side)

> Removed in the single-owner refactor (commits 1b2ee59 and 7546891, ADR-026): coach plans, drafts, assignment and templates are gone. What replaced it: the owner's one plan (`plan/{uid}`), edited in place at `/app/plan/`, and the diary at `/app/diary/`.

Working notes from the training work package, coach side (branch `wp/training-coach`). The lead folds these into `docs/high-level-design.md` and `docs/detailed-design.md`. This file is not a design document. It records what the code does and where the design needs a change. The athlete side is in `training.md`.

## What was built

| View | Route | Requirement | Props | Notes |
| --- | --- | --- | --- | --- |
| `CoachPlansView` (V-16) | `/app/coach/plans/` | FR-005 | `athletes` (`RosterAthlete[]`), `editHref(planId)`, `newHref`, `coachId?` | Drafts (name, dates, workouts, assigned to whom), each with Edit and Assign. Assign is a `Select` for the athlete, then a `ConfirmButton`, with copy that says the athlete will see the workouts. Below: assigned plans per roster athlete. Empty state explains what a plan is. |
| `PlanEditorView` (V-17) | `/app/coach/plans/?p=` (`p=new` starts one) | FR-005 | `planId?` (undefined = new), `athletes`, `listHref`, `onSaved?(planId)`, `coachId?` | Plan details (athlete, name, description, start and end date). Weeks: one block per week, a row per day, add, edit and remove workouts in a dialog. Athlete preview as a list. Save draft through `saveDraft`, with field errors inline after the first save attempt. Saving, saved and error states, with "Try again". Unsaved changes warn on leaving. |
| `WeekStructureEditor` | inside V-17 | FR-005 | (internal) | Not a view. In `views/PlanEditor/components/`. |

Other components in the view folders: `DraftRow`, `WorkoutDialog` (with `WorkoutItem`, `AthletePreview`, `workoutText`). Not shared, so no stories beyond the views'.

Route: `apps/web/app/app/coach/plans/page.tsx` (client, in `Suspense`). It reads `?p=`, and subscribes to the roster with `useCoachingPorts().clients.subscribe(coachId, ...)`, which is the only place `useCoachingPorts` is used. The route shows loading and error states for the roster. After the first save it replaces the address with `?p=<planId>`, so a reload keeps the draft. `routes.ts` is not changed (`coach-plans` already takes `query: ["p"]`). `DataProviders.tsx` is not changed.

Not built, as D-075 says: V-18 and V-19 (templates), and no template link on the list.

## Ports (`packages/training/src/ports.ts`)

No change. `PlanAuthoringPort` is used as it stands:

```ts
PlanAuthoringPort = listDrafts(coachId) | getDraft(coachId, planId) | saveDraft(input) | assign(planId, athleteId) | listAssigned(athleteId)
```

## Pure rules added (`packages/training/src/model/`)

| File | Rules | Tests |
| --- | --- | --- |
| `planGrid.ts` | `planRangeFor(start, end)` (null for invalid, reversed, or longer than 364 days), `planWeeks(range)` (Monday-start weeks that touch the range, each day marked `inPlan`), `inclusiveDays`, `workoutsOn`. | `planGrid.test.ts` |
| `planForm.ts` | `PLAN_LIMITS`, `validatePlanDetails`, `validateWorkout`, `validatePlanForm`, `hasFormErrors`, `toSavePlanInput` (trims, keeps workout ids, leaves out empty optional fields), `editorWorkoutsOf` and `formValuesOf` (a stored draft to form values), `newFormValues` (six weeks from the next Monday). | `planForm.test.ts` |
| `planEditor.ts` | The editor reducer: `field`, `upsertWorkout`, `removeWorkout`, `submitted`, `saveStarted`, `saveSucceeded`, `saveFailed`. `isDirty` compares against the baseline taken at load or on a successful save (edits made during a save stay dirty). | `planEditor.test.ts` |
| `planList.ts` | `buildPlanList(drafts, assigned)` (draft rows with the athletes they are assigned to, and assigned plans per athlete), `assignConfirmation`, `assignedNotice`, `planDatesLabel`, `workoutCountLabel`, `assignedStatusText`. `RosterAthlete` type. | `planList.test.ts` |

`records.ts`, `contracts.ts`, `plan.ts`, `week.ts` are unchanged. `index.ts` exports the two views, their props, and `RosterAthlete`.

## Data read and written

| Path or callable | Used by | Read or write |
| --- | --- | --- |
| `planDrafts/{coachId}` (through `listDrafts`) | V-16 | Read (coach only; the rule exists in `database.rules.json`) |
| `planDrafts/{coachId}/{planId}` (through `getDraft`) | V-17 | Read |
| `plans/{athleteId}` (through `listAssigned`, once per roster athlete) | V-16 | Read (the coach-of-athlete rule exists) |
| `savePlan` callable (`saveDraft`) | V-17 | Write. Input `{ athleteId, planId?, plan, workouts }` |
| `assignPlan` callable (`assign`) | V-16 | Write. Input `{ planId, athleteId }` |
| Roster: `clients.subscribe(coachId)` on the coaching port | route | Read, live. Only the route reads it |

No rules change is needed for these reads. No Firebase change is needed; `createTrainingPorts` already implements every method.

## Assumptions

1. **A draft is saved for one athlete.** `savePlan` requires `athleteId` with an active relationship (`apps/functions/src/callables/training.ts`). So the editor has an athlete picker, and a new plan starts with the first athlete on the roster. The draft keeps that athlete as `plan.athleteId`, but nothing else depends on it. `assignPlan` takes the target athlete from its input, so a draft can be assigned to any roster athlete. The assign control starts on the athlete the draft was saved for. See requested change 1.
2. **Assigning is two presses** (`ConfirmButton`). The confirmation copy says the athlete will see the workouts at once, and that a second assignment replaces that athlete's workouts for this plan (api.md A2). The assign button is `interactive`, not `error`, because it is not destructive.
3. **Assigned status** is found by plan id. Assigning keeps the draft's id, so a draft is "assigned to" each roster athlete whose `plans/{athleteId}` holds that id. One `listAssigned` call per roster athlete, on each load.
4. **Plan length**: at most 52 weeks, counted inclusively (364 days). The grid is not drawn for a longer or invalid range; the workouts are still listed.
5. **Limits not in api.md A10** (chosen here): plan description 1,000 characters, same as the notes. The name and workout title (120), notes (1,000), distance and time (1,000 km and 1,000,000 s), and 500 workouts are as A10 says.
6. **A non-rest workout needs a distance or a time.** So the athlete always has something to do. A rest day needs neither.
7. **Dates are native date fields** (`type="date"`), so no new dependency. Dates are checked with `isDateKey` and the plan's range.
8. **Workouts outside the plan** (a plan whose dates were shortened) are listed under "Not on a day of the plan", with their errors, so they are not hidden.
9. **Removing a workout** is in the dialog, behind a `ConfirmButton`. The row has Edit only.
10. **Zone** is optional. `HeartRateZonePicker` cannot clear a zone (choosing the same zone keeps it), so the dialog has "Clear the zone".
11. **The draft's athlete left the roster**: the picker shows "An athlete no longer on your roster" for that draft, so the save still has a valid value to send.
12. **Save**: a new plan is saved as a draft, and the route replaces the address with `?p=<planId>` (the editor keeps its own plan id after the first save, so the form does not reload). The status line says "Saved. Assign it from the plans list when it is ready."
13. **Unsaved changes** warn through `beforeunload` only. In-app links are full page loads, so the browser prompt covers them.
14. **Athlete preview** is a list of the workouts in date order, with `CoachNote` for the notes. It is not `WeekPlanView`, because the coach needs no week navigation here.
15. **The roster is live** (coaching `clients.subscribe`). The list reloads when the athlete ids or names change. An assignment reloads the list and keeps the rows on screen while it does.
16. **The clock** is read when the editor opens (for the default dates of a new plan).
17. **Week labels** are "Week 1, 21 to 27 Dec". Partial weeks show the days outside the plan dimmed, with no add button.

## Requested changes

1. **`apps/functions` `savePlan`** (the functions agent, optional): accept a draft without an athlete. FR-005 says a coach writes a plan from scratch, then assigns it, so the athlete should not be needed to write it. The editor would then drop its athlete picker and the default athlete. The change is `athleteId` optional on `SavePlanInput`, the relationship check moved to `assignPlan`, and the contract in `packages/training/src/contracts.ts`. Until then the editor works, with the picker. The lead decides.
2. **HLD and DLD** (lead): V-16 and V-17 are built. The DLD's V-16 needs the roster as an input: the route subscribes to coaching's `clients.subscribe` and passes `{ athleteId, displayName }[]` to both views, so training never imports coaching. Whether a draft carries an athlete depends on requested change 1.
3. **Wiring**: none. `DataProviders.tsx` already mounts `TrainingProvider` and `CoachingProvider`.

## Stories

`Training/Views/CoachPlans`: Default, Empty, No Athletes, Assigning, Assigned, Loading, Error State.
`Training/Views/PlanEditor`: New Plan, New Plan No Athletes, Adding Workout, Editing, Validation Errors, Saving, Saved, Save Error, Not Found, Loading, Error State.

Stories that show an action use a `play` function, which presses the button a person would press (`memory/storyActions.ts`). Each story has its own in-memory ports, because assigning changes them.

## Tests

| Package | Files | Tests | What |
| --- | --- | --- | --- |
| `training` | 24 | 155 | Model rules above (planGrid, planForm, planEditor, planList), plus server-render smoke tests for both views. |

The training test count rose from 98 to 155 (the athlete side's notes list 98 for 18 files, the coach side adds 6 test files and 2 view tests).

## Verification

- `pnpm --filter @milesstill/training typecheck` and `pnpm typecheck`: pass.
- `pnpm --filter @milesstill/web typecheck`: passes.
- `pnpm -r test`: all packages pass.
- `node scripts/check-boundaries.mjs`: passes.
- `pnpm --filter @milesstill/storybook build-storybook`: builds. The titles are in `index.json` as listed above.
- Browser check (headless Chromium, the built Storybook, not part of the repo): each story's expected text is in the rendered DOM, and the `play` steps reach their states (validation messages appear after Save, the assign confirmation runs, the dialog opens from "Add workout"). The phone layout (390px) was checked by screenshot for the editor, the list and the workout dialog. The accessibility addon was not run in a browser, so the stories still need one pass in Storybook.
- `pnpm test:rules`: not run; no rules changed.

_Folded into `docs/high-level-design.md` (v0.13) and `docs/detailed-design.md` (v0.4) on 2026-12-20._
