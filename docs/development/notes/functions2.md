# Notes: background functions (summary, notifications, Garmin import)

> Partly removed in the single-owner refactor (commits 37ebaf2, 1b2ee59 and 7546891, ADR-026). The coach summary (`coachDashboards`), the summary triggers for relationships, messages and comments, and the message, comment and plan notifications are gone. The Garmin import and the import notice still hold, and the Garmin connection is limited to the owner through `GARMIN_ALLOWED_UIDS`.

Working notes from the functions second work package (branch `wp/fn2`). The package is `apps/functions`; its README has the rules. Where this file and `api.md` or the HLD disagree, the choices below were taken on purpose. The lead folds them into the HLD and DLD. Nothing was merged to main.

## What was built

| Area | Files | Notes |
| --- | --- | --- |
| Coach dashboard summary (FR-006) | `src/summary/clientSummary.ts` (pure), `src/summary/refresh.ts` (database) | `computeClientSummary` and `refreshClientSummary`. Every trigger recomputes from the database. |
| Summary triggers | `src/triggers.ts` | `refreshSummaryOnLog`, `refreshSummaryOnWorkout`, `refreshSummaryOnMessage`, `refreshSummaryOnComment`, `refreshSummaryOnRelationship` (creates the row when active, deletes it when ended or removed). |
| Notifications (OQ-07) | `src/notifications/texts.ts` (pure), `collapse.ts` (pure), `write.ts`, `handlers.ts` | Messages and comments from the triggers (`notifyOnMessage`, `notifyOnComment`). Plan from `assignPlan`. Import from the scheduled run. |
| Garmin import (FR-015 to FR-019, ADR-009) | `src/garmin/window.ts`, `planWrites.ts` (pure), `failure.ts` (pure), `importAthlete.ts`, `importConnected.ts` | `importGarminActivities` (`onSchedule`, every 60 minutes, `triggers.ts`). |
| Concurrency | `src/lib/concurrency.ts` | `mapWithConcurrency`. The import runs three athletes at a time. |
| Owner-only Garmin | `src/lib/garminAccess.ts`, `src/callables/garmin.ts` | `connectGarmin` checks `GARMIN_ALLOWED_UIDS`, then the key with Garmin, then stores. |
| Test fakes | `src/lib/testing/garminFetch.ts`, `fakeDatabase.ts` (`limitToLast`, `orderByChild`), `env.ts` (`garminFetch` option) | A fake `fetch` that answers the token and search calls, honours the date range, and records calls. The fixtures are read from `packages/garmin/fixtures/`. |
| Wiring | `src/index.ts`, `src/policy.test.ts` | Triggers and the scheduled function are exported. The policy test lists them as background, not callables. |

Tests: `apps/functions` has 27 files and 282 tests (it had 13 files and 174). The new tests cover each pure rule, the database refresh, each handler, the Garmin run against the fixture (first import, repeat import, 401, 429, network, 500, missing key, undecryptable key, disconnected, window overlap), the scheduled run across three athletes with one failure, and the owner-only rule.

## Shared packages changed (small, additive, and why)

| File | Change | Why |
| --- | --- | --- |
| `packages/training/src/model/index.ts` (new) | Re-exports the pure rules and records (no views). | The functions bundle must not carry React or Mantine. Importing the training index pulls in every view. |
| `packages/training/package.json` | `exports`: adds `./model` and `./contracts`. | Subpath for the above. |
| `packages/garmin/package.json` | `exports`: adds `./client`, `./source`, `./model/records`, `./contracts`. | Subpaths for the functions. The garmin index also pulls in the views. |
| `packages/garmin/src/source/{convert,createGarminActivitySource,planImport}.ts` | Import from `@milesstill/training/model` instead of the training index. | Same reason. The garmin source must not pull in training's views. |
| `pnpm-lock.yaml` | One importer line: `@milesstill/messaging` for `apps/functions`. | The functions use the `AppNotification` and `NotificationKind` types. The public registry works (`pnpm install --registry=https://registry.npmjs.org/`). |
| `apps/functions/package.json` | `devDependencies`: `@milesstill/messaging` (type-only use). | As above. |

No change to `packages/coaching`, `packages/race-day`, `packages/messaging`, `packages/firebase`, `database.rules.json`, `packages/*/src/contracts.ts`, `records.ts`, or any view.

## Assumptions that matter

1. **"Today" is the UTC calendar day** for the summary and for the import window. The athlete's own time zone is not stored. The import window ends tomorrow (UTC) so a run dated a day ahead is still found. Requested: store the athlete's time zone in the profile.
2. **Summary window.** The seven days before today (not today). A run is a workout that is not `rest`. Planned runs are the runs in the window. A run is completed when its day has a log, and missed when its day is past with no log. Two runs on one day count twice. Logs with no planned run are not counted. Unread messages: the athlete's messages after the coach's last one, read from the newest 200 of the conversation. Unread comments: the athlete's comments made in the last 14 days, after the coach's last comment on that run. Comments on runs logged more than 14 days ago are not read.
3. **Every trigger recomputes.** The last write holds the state the last read saw. Two triggers that race can leave the row one update behind until the next change. Accepted for the MVP.
4. **Relationship.** The summary row is created when a relationship is written as `active`, and removed when it is `ended` or deleted. `endRelationship` (the callable) removes the row in the same update that ends the relationship, so the athlete leaves the coach's list at once. The trigger does the same for any other write that ends it. The coach comes from the path for that trigger, and from `athleteCoach/{athleteId}` for the others.
5. **Notification collapse.** A new message or comment with the same kind and link, within five minutes of an unread notification of that kind and link, updates that notification to the plural text ("New messages from ...") and adds nothing. The window runs from the first notification, so a long run of messages gives at most one new notification every five minutes. Updated notifications keep their place. Plans and imports never collapse. Notification ids are `<13-digit time>-<uuid>`, so they sort by time, and the collapse scan reads the newest 50 with `limitToLast`.
6. **Comment links.** The athlete's notification links to `/app/log/?l=<date>_<logId>`, and the coach's to `/app/coach/athlete/?a=<athleteId>`. The comment path is `comments/{athleteId}/{logId}`, and `LogComment` has no date, so the handler reads the athlete's logs to find the date. If the run is not found, the athlete's link falls back to `/app/`, and that notification does not collapse. Requested: add `logDate` to `LogComment`, so no read is needed.
7. **Plan notification** is written in `assignPlan`, after the plan is written, not by a trigger. A failure is logged and does not fail the assignment.
8. **Import range.** From the last successful import minus two days, or the last 14 days for a first import, to tomorrow. No upper bound on how far back a late import reaches. Garmin's page limit (20 pages of 99) still applies.
9. **Import writes.** The batch is deduplicated by activity id first. `planImport` then decides which activities are new. A new activity's log is built by `applyImport(undefined, ...)`, so it carries `original`. A known activity goes through `applyImport(existing, ...)`. A run that changes nothing is not written. `planImport`'s own `log` shape is not written, because `applyImport` is the rule for what gets written (it adds `original`, and it sets `matchedBy` even when nothing matched). Requested: the lead decides whether `planImport` should stop building a log.
10. **Success clears the last failure**, and sets `lastImportAt`. Both happen in a transaction that only applies while the status is still `connected`, so a disconnect during a run wins, and no status is created for an account that has none.
11. **Failures.** A refused key (401 or 403, or an unreadable stored key) gives `needs-reconnect` with a fixed reason. A rate limit records nothing. A network failure, a server error, and any other error record `lastFailureAt` and a fixed reason, and leave the status `connected`. The reason for an HTTP error names the status number only. Logs carry the athlete id, the error class, and the status number. They never carry the key, a token, or a response body.
12. **Concurrency** is three athletes at a time, in one scheduled run, with a 540-second timeout. A retry policy is in `withRetry` (four attempts, capped backoff) inside the Garmin source. A rate limit is retried there, then the athlete waits for the next run.
13. **`connectGarmin`** checks the key with `getToken` before storing it. A refused key gives `invalid-argument` ("That key was not accepted by Garmin."), a rate limit gives `resource-exhausted`, and any other Garmin failure gives `unavailable`. The owner-only rule runs before the key check: with `GARMIN_ALLOWED_UIDS` unset, production refuses everyone and the emulator allows everyone. The variable is documented in `apps/functions/README.md` and the root README.
14. **`Deps` has a `garmin` client** (`createGarminClient` with the global `fetch` in production). Tests pass a fake `fetch`. `Deps` also gives the handlers a clock and ids, as before.
15. **Garmin status root** is read as `garminStatus` with `orderByChild("state").equalTo("connected")`. The path is a local constant. `packages/firebase/src/paths.ts` has per-athlete builders only.

## Found in the existing training code (decision needed)

- **`applyImport` freezes every import-owned value once one is edited.** `isEdited` is a whole-log check, and `applyImport` keeps distance, duration and zone from the athlete's log when any of them was edited. So editing the distance also stops Garmin's duration updates. The training tests assert this. It matches FR-017 (the athlete's correction wins), but it is wider than a field-by-field rule. The lead should confirm it.
- **An unedited log's `original` goes stale when Garmin revises a run.** `applyImport` keeps the first `original` and updates the log's values. After a revision, the values differ from `original`, so `isEdited` reads true, "Reset to import" restores the old value, and later Garmin changes are frozen. The training test "updates an unedited log from the import, and keeps the original" asserts the stale original. Options: update `original` when the log was not edited before this import (the test changes), or keep it and accept the flag. I did not change training's rule.

## Bundle: React and Mantine are still in it (not met)

`pnpm --filter @milesstill/functions build` produces a bundle that still contains React and Mantine (about 415 KB, `lib/index.js`). After this work, the new code imports no view. The remaining sources are:

- `src/callables/coaching.ts`: imports values from `@milesstill/coaching` (the index, which exports the views).
- `src/callables/raceDay.ts`: imports values from `@milesstill/race-day` (the index).
- `@milesstill/identity` is pulled in through those two indexes.

Fix (two lines per package, outside my allow-list): add `"./model": "./src/model/index.ts"` (and `"./contracts"`) to the `exports` of `packages/coaching` and `packages/race-day`, then switch those two callables to the subpaths. I can make that switch as soon as the exports exist.

## Rules needed (the rules agent owns `database.rules.json`)

1. `garminStatus`: `".indexOn": ["state"]`, so the scheduled query is indexed. The functions run without it (the Admin SDK ignores rules), but the database warns.
2. `logs`, `workouts`, `conversations/{athleteId}/messages`, `comments`: no change for the functions. They are admin writes and reads.
3. `notifications/{uid}`: unchanged. The functions write, the owner sets `readAt`.

## Stretch: emulator end to end (stalled)

`scripts/test-functions-emulator.mjs` was written, then removed, because it did not run. What stopped it:

- **Auth emulator.** The root `firebase.json` has no `auth` emulator entry, so `--only auth` does not start it. It needs `"auth": { "port": 9099 }`.
- **Functions emulator.** The standalone Firebase CLI on this machine (`/usr/local/bin/firebase`) bundles Node 20. The functions codebase declares `"node": "24"`, and the CLI refuses to load it ("You've requested node version 24, but the standalone Firebase CLI comes with bundled Node 20"). Using `firebase-tools` from npm (Node 24 on PATH) would avoid this, but it is not installed here.

The database emulator starts with the JDK discovery from `scripts/test-rules.mjs`. The rest of the flow (grant-role, then the three callables over HTTP, then a second accept that must fail) is not checked. Next step: install `firebase-tools` (npm) and add the auth entry.

## Requested changes for the lead

1. **HLD 10.3 and ADR-009.** The implemented import is one scheduled function, every 60 minutes, three athletes at a time, in one run. The HLD describes a 15-minute scheduler and one Cloud Task per athlete. Decide which one to keep. The per-athlete timeout and retry are the same either way.
2. **HLD 9.1.** `coachDashboards/{coachId}/{athleteId}` is deleted when the relationship ends. The collapse rule for notifications belongs in 10.5.
3. **`LogComment.logDate`** (messaging record, optional). Saves a read per comment notification.
4. **Athlete time zone** in the profile, for the summary and the import window (assumption 1).
5. **`applyImport`** decision (above). And `planImport`'s `log` shape: keep or remove.
6. **Bundle.** The `./model` exports for coaching and race-day, then the two callable imports (above).
7. **Rules.** `.indexOn: ["state"]` on `garminStatus`.
8. **Deploy.** Set `GARMIN_ALLOWED_UIDS` to the owner's uid, and `GARMIN_KEY_ENCRYPTION_KEY`, before the first deploy that uses Garmin. Without the allowed list, production refuses Garmin connect (intended).
9. **Concurrency with the emulators.** The trigger handlers and the import run have not been run on the emulators. The Admin SDK's `orderByChild`, `limitToLast`, and transactions are only checked against the in-memory fake.

## Verification

- `pnpm --filter @milesstill/functions typecheck`, `test` (282 tests), `build`: pass. The bundle check above is not met.
- `pnpm typecheck` (12 packages), `pnpm -r test` (all packages pass; functions 282), `node scripts/check-boundaries.mjs` (passes), `pnpm test:rules` (116 pass; no rules changed).

_Folded into `docs/high-level-design.md` (v0.13) and `docs/detailed-design.md` (v0.4) on 2026-12-20._
