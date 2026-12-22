# @milesstill/functions

The Cloud Functions for Firebase: every privileged write and every public endpoint (HLD section 8, ADR-013). The browser never writes roles, approvals, invitations, Garmin keys, or Race Day links. It calls one of these functions, and the function checks the caller before it writes.

**Status: implemented.** Every callable in the contracts has a handler: access, then input, then the work. The background work is built too: the coach dashboard summary triggers, the in-app notification triggers, and the scheduled Garmin import (see "Background functions" below). Nothing is deployed.

## Structure

```text
src/
  index.ts              One export per callable, trigger, and scheduled function. Firebase discovers these exports.
  policy.ts             Who may call each callable (public, signed in, or a role). Type-checked against every contract.
  callables/            One file per domain: identity, coaching, training, garmin, raceDay. Each handler, its tests.
  triggers.ts           The database triggers and the scheduled import: thin wrappers over the handlers below.
  summary/              The coach dashboard summary (FR-006): the pure computation, and the database refresh.
  notifications/        The in-app notifications (OQ-07): the text, the collapse rule, the write, and the handlers.
  garmin/               The scheduled Garmin import (FR-015 to FR-019): the window, the planned writes, the failures, the run.
  lib/
    admin.ts            Starts the Admin SDK once. Admin bypasses the database rules, so the function is the check.
    deps.ts             The Admin surface the handlers use (database, Auth, clock, ids, the Garmin key), and productionDeps().
    callable.ts         callableDefiner: builds one callable. Order: access check, input check, then the work.
    auth.ts             requireAuth, requireSignedIn, requireRole, authorize. Reads roles and status from the database.
    accounts.ts         Reads and writes an account's roles and status: the database mirror and the claims in one step.
    claims.ts           The claim shape: roles as a map of true, status as a string.
    adminLock.ts       A lease lock for the last-admin check (private/adminLock).
    garminCrypto.ts    AES-256-GCM for the Garmin key. The data key comes from the environment.
    validate.ts         Hand-written input validators. Errors name the field and never echo the value.
    errors.ts           HttpsError helpers.
    grant.ts            Pure helpers for the grant-role script.
    testing/            In-memory fakes for the database, Auth, and Garmin (a fake fetch), and a test environment. Not bundled.
  model/
    garmin.ts           The stored Garmin key record (private/garmin/{athleteId}). Functions only.
  *.test.ts             Unit tests (no emulator).
scripts/
  grantRole.ts          Grants roles to an account with the Admin SDK.
```

The contracts live in the domain packages, not here: `packages/{identity,coaching,training,garmin,race-day}/src/contracts.ts`. Each names every callable with its input and output. The browser adapters in `packages/firebase/src/callables.ts` and these handlers both use the same contract, so they cannot drift apart. The record types the functions write are in each domain's `src/model/records.ts`.

## Access rules

| Access | Callables | Check |
| --- | --- | --- |
| public | `getInvitationPreview`, `postRaceComment`, `getRacePublic` | None. The UUID is the only key. |
| signed in | `submitApplication`, `acceptInvitation` | Signed in and not suspended. A new account may apply. |
| role | the rest (`admin`, `coach`, or `athlete`) | Signed in, `status` is `active`, and the account holds the role. |

Roles are read from `users/{uid}/roles` and status from `users/{uid}/status`, on every call.

## Commands

Run from the repository root.

```bash
pnpm --filter @milesstill/functions test       # unit tests
pnpm --filter @milesstill/functions typecheck  # TypeScript
pnpm --filter @milesstill/functions build      # bundle to lib/index.js (the predeploy step)
pnpm --filter @milesstill/functions grant-role -- <email> admin,coach,athlete
```

`grant-role` sets `users/{uid}/roles`, `users/{uid}/status`, and the role claims. The account must have signed in once. Against the emulators, set `FIREBASE_DATABASE_EMULATOR_HOST` and `FIREBASE_AUTH_EMULATOR_HOST` first. The emulator ports are in `firebase.json` (functions 5101, database 9100).

## Configuration

| Variable | Used by | Notes |
| --- | --- | --- |
| `GARMIN_KEY_ENCRYPTION_KEY` | `connectGarmin`, the scheduled import | 32 random bytes, base64. Required for Garmin connect and import. Never commit it. Read at call time, never logged. Replaced by Cloud KMS later (see `docs/development/notes/functions.md`). |
| `GARMIN_ALLOWED_UIDS` | `connectGarmin` | Comma-separated Firebase uids allowed to connect Garmin (PRD section 8: the owner's athlete account only). **Unset:** every account is refused in production, and every account is allowed in the emulator (`FUNCTIONS_EMULATOR=true`). **Set:** only the listed uids, in the emulator too. Set it to the owner's uid before the first deploy that uses Garmin. |
| `FUNCTIONS_EMULATOR` | `connectGarmin` | Set by the Functions emulator. Read only to decide the unset case above. Never set it in production. |

## Background functions

These run on events and on a schedule. None is a callable, so none has an access rule in `policy.ts`. Each handler is a plain function with its deps passed in, and the trigger is a thin wrapper. The tests call the handlers with the in-memory fakes.

| Function | Trigger | What it does | Source |
| --- | --- | --- | --- |
| `refreshSummaryOnLog`, `refreshSummaryOnWorkout` | write to `logs/{athleteId}/{date}/{logId}`, `workouts/{athleteId}/{date}/{workoutId}` | Recomputes the athlete's `coachDashboards/{coachId}/{athleteId}` row from the database. The coach is `athleteCoach/{athleteId}`. Nothing if there is none. | `summary/refresh.ts` |
| `refreshSummaryOnMessage`, `refreshSummaryOnComment` | create under `conversations/{athleteId}/messages/`, `comments/{athleteId}/{logId}/` | As above. | `summary/refresh.ts` |
| `refreshSummaryOnRelationship` | write to `relationships/{coachId}/{athleteId}` | An active relationship gets its row. An ended or removed one loses it. | `triggers.ts` |
| `notifyOnMessage` | create under `conversations/{athleteId}/messages/` | Notifies the other party (`kind: message`). | `notifications/handlers.ts` |
| `notifyOnComment` | create under `comments/{athleteId}/{logId}/` | Notifies the other party (`kind: comment`). | `notifications/handlers.ts` |
| `importGarminActivities` | every 60 minutes | Imports every athlete whose `garminStatus.state` is `connected`. Three at a time. Each athlete in its own try/catch. | `garmin/importConnected.ts` |

`assignPlan` also writes the athlete's `plan` notification, in the callable, after the plan is written. A failure there is logged and does not fail the assignment. `endRelationship` deletes `coachDashboards/{coachId}/{athleteId}` in the same update that ends the relationship.

**Summary rules** (`summary/clientSummary.ts`). The window is the seven days before today (UTC). Today is not in it. A run is a workout that is not `rest`. A run is completed when its day has a log and missed when its day is past with no log. Unread messages are the athlete's messages after the coach's last one. Unread comments are the athlete's comments on a run, in the last 14 days, after the coach's last comment on that run. Every trigger recomputes from the database, so there are no counters.

**Notification rules** (`notifications/`). Never sent to the sender. Plain sentences, no exclamation marks. A message or comment that arrives within five minutes of an unread notification of the same kind and link updates that notification (its text becomes the "New messages from ..." form) instead of adding one. The window runs from the notification's creation. Notifications are keyed by a time-sortable id.

**Garmin import rules** (`garmin/`). The range is the last successful import minus two days, or the last 14 days for a first import, to tomorrow (UTC). A new activity becomes a `garmin` log with its import as `original`. A known one is updated through `applyImport`: the athlete's edits and manual match are kept, and `original` is never overwritten. A run that changes nothing is not written. A success sets `lastImportAt` and clears the last failure, only while the status is still `connected`. A refused key sets `needs-reconnect`. A rate limit records nothing and waits for the next run. Any other failure records `lastFailureAt` and a fixed reason, and the status stays `connected`. No reason, log line, or status ever holds the key or Garmin's response body.

## Build and deploy notes

- The build bundles the workspace packages into one file. The domain packages are TypeScript source (`main` points at `src/index.ts`), so Node cannot run them unbundled.
- `firebase-admin` and `firebase-functions` are left external, and are the only runtime dependencies. The `@milesstill/*` packages are in `devDependencies` because the bundle contains them.
- This package imports `@milesstill/identity` through its `./roles` and `./model/*` subpaths, never the index. The index pulls in the views, and the bundle must not carry React or Mantine. `@milesstill/training`, `@milesstill/garmin`, and `@milesstill/messaging` are imported through subpaths too (`/model`, `/client`, `/source`, `/contracts`). `@milesstill/coaching` and `@milesstill/race-day` are imported through `/model` and `/contracts` as well, so the bundle carries no React or Mantine (checked by searching `lib/index.js`).
- Deploying is not set up. Before the first deploy, the deployed folder needs its own `package.json` without `workspace:` dependencies, because the Firebase CLI installs dependencies from it. Nothing has been deployed.

## Rules for this package

- Every callable keeps its access rule in `policy.ts`. A new callable needs a contract entry, a rule, and a handler. The type check fails if one is missing.
- Input is checked before any database read or write, and each error names the field, never the value.
- Keys, tokens, and personal data are never logged or returned (HLD section 11).
- Domain packages may not import this package. This package may import every domain package and `@milesstill/firebase/paths`, which has no client SDK.

Design references: `docs/high-level-design.md` sections 8 and 10, ADR-008, ADR-009, ADR-010, ADR-013, ADR-015. `docs/development/views-plan.md` lists the functions and the views that call them.
