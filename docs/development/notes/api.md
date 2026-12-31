# Notes: data model, callables, and functions skeleton

> This document describes the build before the single-owner refactor (commits 37ebaf2 onwards). The current design is `docs/detailed-design.md` and `docs/high-level-design.md` (ADR-026, ADR-027). The coach, admin, role, status, invitation, relationship, messaging and plan-draft paths and callables below no longer hold, and the race and plan paths are now `race/{uid}` and `plan/{uid}`.

Working notes from the API work package (branch `wp/api`). The lead folds these into `docs/high-level-design.md` (section 9 and 8) and `docs/detailed-design.md`. This file is not a design document. Where it disagrees with the HLD, this file records what the code does and the HLD needs the change.

## What exists

| Area | Where |
| --- | --- |
| Records (types, guards, rules) | `packages/<domain>/src/model/records.ts` for identity, coaching, training, messaging, garmin, race-day |
| Callable contracts | `packages/<domain>/src/contracts.ts` for identity, coaching, training, garmin, race-day. Messaging has none (D-076) |
| Callable contract shape | `packages/shared/src/callables.ts` (`CallableSpec`, `CallableContract`) |
| Database paths | `packages/firebase/src/paths.ts`, imported as `@milesstill/firebase/paths` by functions |
| Typed browser calls | `packages/firebase/src/callables.ts`: `callIdentity`, `callCoaching`, `callTraining`, `callGarmin`, `callRaceDay` |
| Functions skeleton | `apps/functions` (see its README). Every callable exported; bodies throw `unimplemented` after the access and input checks |

## Data model

Realtime Database paths. "Athlete" is the athlete's uid, "coach" the coach's uid, "owner" the uid of the account that the path belongs to.

| Path | Record (type) | Read by | Written by |
| --- | --- | --- | --- |
| `users/{uid}/profile` | `UserProfile` (firebase, existing) | owner | owner, once at first sign-in |
| `users/{uid}/roles` | `Role[]` (identity) | owner | functions (`setRoles`, `decideApplication`, `grant-role`) |
| `users/{uid}/status` | `UserStatus`: active, suspended, pending (identity) | owner | functions |
| `applications/{uid}` | `CoachApplication` (identity) | owner, admin | owner (create, via `submitApplication`); functions (decision) |
| `coachProfiles/{coachId}` | `CoachProfile` (coaching) | any signed-in user (public fields) | coach |
| `invitations/{uuid}` | `Invitation` (coaching) | coach who created it. The invitee reads only through `getInvitationPreview` | functions |
| `relationships/{coachId}/{athleteId}` | `Relationship` (coaching) | coach, athlete | functions |
| `athleteCoach/{athleteId}` | string: the coach's id | athlete, the coach (rule check) | functions |
| `coachDashboards/{coachId}/{athleteId}` | `ClientSummary` (coaching) | coach | functions (summary function, not yet built) |
| `plans/{athleteId}/{planId}` | `Plan` (training) | athlete, coach | functions (`assignPlan`) |
| `planDrafts/{coachId}/{planId}` | `PlanDraft` (training). **New path, see assumption A1** | coach only | functions (`savePlan`); functions (`assignPlan` reads, then deletes or keeps) |
| `workouts/{athleteId}/{date}/{workoutId}` | `PlannedWorkout` (training) | athlete, coach | functions (`assignPlan`) |
| `logs/{athleteId}/{date}/{logId}` | `RunLog` (training) | athlete, coach | athlete (manual logs and edits to own imports, keeping `original`); functions (import) |
| `conversations/{athleteId}/meta` | `ConversationMeta` (messaging) | the two participants | the two participants, under rules (D-076) |
| `conversations/{athleteId}/messages/{messageId}` | `Message` (messaging) | the two participants | the two participants, under rules |
| `comments/{athleteId}/{logId}/{commentId}` | `LogComment` (messaging) | the two participants | the two participants, under rules |
| `notifications/{uid}/{notificationId}` | `AppNotification` (messaging) | owner | functions (create); owner (sets `readAt`) |
| `garminStatus/{athleteId}` | `GarminStatus` (garmin). No secrets | athlete, coach (read-only, D-076) | functions |
| `private/garmin/{athleteId}` | `GarminKeyRecord` (functions only, `apps/functions/src/model/garmin.ts`) | nobody on the client | functions |
| `raceEvents/{athleteId}/{eventId}` | `RaceEvent` (race-day) | athlete, coach | functions (`saveRaceEvent`, `setCommenting`) |
| `raceEvents/{athleteId}/{eventId}/checkIns/{checkInId}` | `CheckIn` (race-day) | athlete, coach, followers through `getRacePublic` | athlete, under rules (manual check-ins only) |
| `raceLinks/{uuid}` | `RaceLink` (race-day) | functions only | functions |
| `raceComments/{eventId}/{commentId}` | `RaceComment` (race-day) | athlete, coach, followers through `getRacePublic` (visible only) | functions (`postRaceComment`, `hideComment`) |
| `raceEventOwner/{eventId}` | string: the athlete id (addition, see `rules.md`). The rules need it to find the athlete of a race comment's event | athlete (the one named in it) | functions (`saveRaceEvent`) |

Date-keyed paths (`workouts`, `logs`) use `DateKey` (`YYYY-MM-DD`). All timestamps are epoch milliseconds, distances meters, durations seconds, zones 1 to 5, feelings 1 to 10.

## Callables

Access is enforced by `apps/functions/src/policy.ts`. The type check fails if a contract callable has no entry. "Role" means the account is `active` and holds the role. "Signed in" means signed in and not suspended.

| Name | Access | Input | Output | Contract |
| --- | --- | --- | --- | --- |
| `submitApplication` | signed in | `{ reason }` | `{ status: "pending", createdAt }` | identity |
| `decideApplication` | admin | `{ uid, decision: approved \| rejected, note? }` | `{ status, decidedAt }` | identity |
| `setRoles` | admin | `{ uid, roles: Role[] }` | `{ roles }` | identity |
| `setStatus` | admin | `{ uid, status: active \| suspended }` | `{ status }` | identity |
| `createInvitation` | coach | `{ athleteLabel? }` | `{ invitationId, expiresAt }` | coaching |
| `revokeInvitation` | coach | `{ invitationId }` | `{ status: "revoked" }` | coaching |
| `getInvitationPreview` | **public** | `{ invitationId }` | `{ coachDisplayName, athleteLabel?, status, expiresAt }` | coaching |
| `acceptInvitation` | signed in | `{ invitationId }` | `{ coachId, coachDisplayName, startedAt }` | coaching |
| `savePlan` | coach | `{ athleteId, planId?, plan: { name, description?, startDate, endDate }, workouts: PlannedWorkoutInput[] }` | `{ planId, updatedAt, workoutCount }` | training |
| `assignPlan` | coach | `{ planId, athleteId }` | `{ assignedAt, workoutCount }` | training |
| `connectGarmin` | athlete | `{ apiKey }` | `{ status: GarminStatus }` | garmin |
| `disconnectGarmin` | athlete | none | `{ status: GarminStatus }` | garmin |
| `saveRaceEvent` | athlete | `{ eventId?, name, date, coachNotes?, shareFields: { notes, checkIns }, commentsEnabled?, active? }` | `RaceEvent` | race-day |
| `setCommenting` | athlete | `{ eventId, commentsEnabled }` | `{ commentsEnabled }` | race-day |
| `hideComment` | athlete | `{ eventId, commentId, status: visible \| hidden }` | `{ status }` | race-day |
| `postRaceComment` | **public** | `{ linkId, authorName, text }` | `{ commentId, createdAt }` | race-day |
| `getRacePublic` | **public** | `{ linkId }` | `PublicRace` (only shared fields, visible comments) | race-day |

Errors: `unauthenticated` (no sign-in), `permission-denied` (suspended, not active, or wrong role), `invalid-argument` (input), `unimplemented` (the body is not built). Public callables return `invalid-argument` for a malformed link, and `not-found` for an unknown or inactive one once implemented.

## Assumptions and decisions

These are what the lead must confirm or change.

**A1. Draft plans have their own coach-only path.** The storage shapes give `plans/{athleteId}` (assigned plans) and `workouts/{athleteId}/{date}`, which are both readable by the athlete. An unassigned plan must not reach the athlete, and the views plan needs `savePlan` (save a draft) separate from `assignPlan` (publish). So `planDrafts/{coachId}/{planId}` holds a `PlanDraft` (the plan plus its workouts keyed by id). `assignPlan` copies it into `plans/` and `workouts/`. Rules for `planDrafts` are coach-only. This adds one path to HLD 9.1.

**A2. Plans carry no status.** A record under `plans/` is assigned by definition. The athlete's active plan is the one whose range covers today, or the latest assigned. Re-assigning a plan replaces its workouts in the range; the function must do that, not the contract.

**A3. `RaceEvent` has a `linkId` field.** The athlete shares the UUID offline, so the event must hold it. The record in the first storage shape had none. `raceLinks/{linkId}` is the reverse map, and it is functions-only.

**A4. `Relationship.endedAt` is optional and added.** FR-004 says a coach can end a relationship. The callable list was fixed and has no callable for it. **Open:** an `endRelationship` callable (coach only) is needed. It is not added here.

**A5. `deactivatesAt` is epoch milliseconds: the start of the UTC day after the same calendar date one month later.** An event on 2027-09-26 deactivates at 2027-09-27T00:00Z. An event on 2027-01-31 deactivates at 2027-03-01T00:00Z (the day clamps to the end of February). A follower can use the link through that whole UTC day.

**A6. Invitation expiry is derived.** `invitationStatusAt` reports `expired` for a pending invitation at or after `expiresAt`. The stored status stays `pending` until a function changes it. `acceptInvitation` and `getInvitationPreview` must use the derived status.

**A7. Approval and suspension must set claims as well as the database.** HLD section 8 says the claims are the only role source the rules trust. The database is what the functions check. `decideApplication` (approve) must write `users/{uid}/status = active` and the `coach` role, and set the claims in the same step. `setStatus` must set the claims too. `grant-role` already does both.

**A8. Access depends on status.** A role-only callable requires `status === "active"`. A new account with no status cannot use role callables, even if it holds a role. `submitApplication` and `acceptInvitation` are "signed in": they need sign-in and must not be suspended, and a new account with no status may use them. A rejected applicant keeps `status: active` with no role, because they can still sign in; `decideApplication` must not set `suspended`. Open: confirm this with the owner.

**A9. `submitApplication` takes only the reason.** Display name and email come from the Auth record in the function, not from the browser.

**A10. Field limits.** The limits in the validators and the record helpers are assumptions, chosen for display and abuse control, not from the PRD: message 4000 characters, log comment 2000, race comment 1000, race author name 60, plan name 120, workout title 120, notes 1000 and 2000 for coach notes, invitation label 100, application reason 1000, Garmin key 500 characters, at most 500 workouts per plan save, distance up to 1,000 km and duration up to 1,000,000 s per workout.

**A11. Garmin state transitions.** `connect` gives `connected` from any state. `disconnect` gives `disconnected` from any state. `auth-failed` (a rejected key) moves `connected` to `needs-reconnect`, and leaves other states alone, so a late failure cannot reconnect a disconnected account. A successful import changes only `lastImportAt`, so it is not an event. Only `connected` is imported (ADR-009).

**A12. Dominant heart-rate zone.** `dominantZone` picks the zone with the most seconds. A tie goes to the lower zone. An import stores `zone` from it, and the five-zone seconds are kept on the activity, not on the log.

**A13. Activity sources return converted units.** `ImportedActivity` is meters and seconds, with `date` the local calendar day of the start (matching uses the date, FR-016). `ActivitySource` lives in `training/src/model/records.ts`, because `training` owns it and `garmin` implements it.

**A14. Notification and comment type names.** `Notification` and `Comment` clash with DOM types, so the records are `AppNotification` and `LogComment`. The stored shape is unchanged.

**A15. Race follower output.** `getRacePublic` returns only what `projectPublicRace` builds: name, date, coach notes if shared, check-ins if shared (without `source`), and visible comments. It never returns the athlete id, the link id, or the deactivation time. Test: `race-day/src/model/records.test.ts`.

**A16. Public callables are not rate limited yet.** `postRaceComment` needs a rate limit (RISK-008) in its implementation. The skeleton does not do it.

**A17. Race-day check-ins are direct writes.** The athlete writes `raceEvents/{athleteId}/{eventId}/checkIns/{id}` under the rules, with no callable, as the HLD says. Under the event node, the child path is a normal RTDB child, so an event read also returns its check-ins. The rules must treat them as their own paths.

**A18. Scheduled and trigger work is not in the contracts.** The summary writer (`coachDashboards`), the Garmin import, notifications, and the deactivation schedule are functions, but not callables, so they have no contract entry. They are not built.

**A19. Path ids are checked.** Every path builder refuses an id that is empty or contains `. # $ [ ] /`, and a date that is not a real calendar day. The UUID check in validation does not enforce version 4; a v4 generator is the caller's job.

## Deviations from the brief (for the lead)

**D1. `packages/firebase` now depends on the domain packages.** `callables.ts` needs the contract types, and HLD section 5 says the adapter may depend on the domain packages it implements. The boundary table in `scripts/check-boundaries.mjs` now lists `shared`, `coaching`, `training`, `garmin`, and `race-day` for `firebase`. `messaging` is left out until its adapter exists. This adds workspace links to `packages/firebase/package.json`. It is the one new dependency outside `apps/functions`.

**D2. `packages/shared` has one new file.** `src/callables.ts` defines `CallableSpec` and `CallableContract`, the shape every contract follows.

**D3. The functions package uses `devDependencies` for the workspace packages.** The bundle contains them. Only `firebase-admin` and `firebase-functions` are runtime dependencies. The deployed folder needs its own `package.json` (see the functions README). Nothing was deployed.

**D4. `apps/functions` is not in `check-boundaries.mjs`.** The check only walks `packages/`, and no domain package depends on the functions package, so no rule was needed.

**D5. The functions bundle includes React.** `@milesstill/identity`'s index exports the session provider. The functions import `parseRoles` from that index, so React is bundled (about 96 KB in total). A `./roles` subpath would remove it. Not done, because the brief names the index.

## Tests

| Package | Files | Tests | What |
| --- | --- | --- | --- |
| `identity` | 3 | 16 | role parsing, status and application rules |
| `coaching` | 1 | 9 | invitation expiry, accept, revoke rules |
| `training` | 2 | 15 | guards, plan dates, dominant zone, callable names |
| `messaging` | 1 | 6 | text limits, participants, notifications |
| `garmin` | 1 | 6 | state transitions, failure reason |
| `race-day` | 1 | 10 | deactivation, live and commenting rules, public projection |
| `firebase` | 6 | 26 | paths (valid and refused ids), typed callable wrappers, and the existing tests |
| `functions` | 6 | 46 | access rules, validators, errors, grant helpers, policy coverage, exports |

The rules tests (`pnpm test:rules`) were not run: nothing in `database.rules.json` changed.

_Folded into `docs/high-level-design.md` (v0.13) and `docs/detailed-design.md` (v0.4) on 2026-12-20._
