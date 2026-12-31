# Garmin package notes (WP-6)

Branch `wp/garmin`. Package `packages/garmin`, adapter `packages/firebase/src/garmin/`, route `apps/web/app/app/garmin/page.tsx`.

## What is built

| Area | Files | Notes |
| --- | --- | --- |
| Client (4 endpoints and the token endpoint) | `src/client/` | `createGarminClient({ fetch, baseUrl })`. Stateless. Types for the 29 schemas in `types.ts`. |
| Errors and retry | `src/client/errors.ts`, `retry.ts`, `jwt.ts` | `GarminAuthError`, `GarminRateLimitError`, `GarminHttpError`, `GarminNetworkError`. `withRetry` with capped exponential backoff, injected `sleep`. |
| Activity source | `src/source/createGarminActivitySource.ts`, `convert.ts` | Implements training's `ActivitySource`. Returns `GarminImportedActivity` (adds `zone`). |
| Import planner | `src/source/planImport.ts` | Pure. Decides new logs, never duplicates an `externalId`. |
| Connection rules and display | `src/model/connection.ts` (new), `src/model/records.ts` (unchanged) | `stateOf`, `keyExpiry`, `reasonOf`, `parseGarminStatus`, date formatting. |
| Ports | `src/ports.ts`, `src/GarminProvider.tsx` | `GarminPorts = { connection, status }`. |
| Memory | `src/memory/` | `createMemoryGarminPorts(seed?)`, `demoGarmin`. |
| Views | `src/views/Garmin/` (V-23), `src/views/GarminStatus/` (V-27) | Container plus presentational `components/`. |
| Firebase adapter | `packages/firebase/src/garmin/index.ts` | `createGarminPorts(deps)`. |
| Route | `apps/web/app/app/garmin/page.tsx` | One line: `<GarminView />`. |
| Fixtures | `packages/garmin/fixtures/` | `activity-search.json`, `activity-summary.json`, `activity-types.json`. |

Changes to shared files: none. `contracts.ts` and `records.ts` are unchanged. `src/index.ts` was replaced, as the package README anticipated.

## Verification

- `pnpm --filter @milesstill/garmin test`: 95 tests. Also passes under `TZ=UTC`, `America/Los_Angeles` and `Pacific/Auckland`.
- `@milesstill/firebase`: 31 tests (5 new in `garmin/garmin.test.ts`).
- `pnpm typecheck` (all 12 packages), `node scripts/check-boundaries.mjs`, `pnpm --filter @milesstill/storybook build-storybook` all pass.
- Storybook titles, from `apps/storybook/storybook-static/index.json`: `Garmin/Views/GarminView` (11 stories: Connected, ConnectedNoImportYet, ConnectedKeyExpiringSoon, NotConnected, NotConnectedAfterFailure, NeedsReconnect, Loading, LoadError, Connecting, ConnectRefused, DisconnectFailed) and `Garmin/Views/GarminStatusView` (5 stories: Connected, NeedsReconnect, NotConnected, Loading, LoadError, plus CardOnly).
- Not run: `pnpm -r test` and `pnpm test:rules` (see the lead's run), the Storybook a11y addon (it runs in the Storybook UI, not in the build), and a browser check at 360px.

## Client behavior

- Base URL `https://personal.connectapi.garmin.com` (the spec's first server). Override with `baseUrl`.
- `getToken(apiKey)`: `POST /personalapitoken-service/personal-api/personal-api-key/token` with `Authorization: ApiKey <key>`. Reads the JWT `exp` for `expiresAt`. No cache, no refresh (ADR-004).
- `listActivities(accessToken, query)`: `GET /activitylist-service/activities/search/activities`, with `startDate`, `endDate`, `start`, `limit`, `activityType`, `sortOrder`, `excludeChildren`.
- `getActivity`, `getActivityTypes`, `downloadActivityFile`: the other three endpoints, typed and tested. The import does not call them (see Assumptions).
- Errors: 401 and 403 give `GarminAuthError` (never retried). 429 gives `GarminRateLimitError` with `retryAfterMs` from `Retry-After` (seconds or HTTP date). Other statuses give `GarminHttpError`. A failed request gives `GarminNetworkError`. An unreadable body gives `GarminError`. No error message includes the key, a token, or a response body.
- Retry (`withRetry`): 4 attempts, base 1 s, cap 60 s. Waits double. A `Retry-After` replaces the schedule, still capped. Retried: rate limits, 5xx, network. Not retried: 4xx, unknown errors (so bugs surface).
- Source: one token per `listActivities` call, from `getKey()`. Pages of 99 with `start`, until a short page. At most 20 pages, then it throws rather than return a partial list.

## Data read and written

| Path | Who | How |
| --- | --- | --- |
| `garminStatus/{athleteId}` | The owner (read) | The adapter's `subscribeStatus`, `onValue`. |
| `garminStatus/{athleteId}` | Functions (write) | `connectGarmin`, `disconnectGarmin`, and the import. |
| `private/garmin/{athleteId}` | Functions only | The encrypted key. The client never reads it. |
| `logs/{athleteId}/{date}/{logId}` | Import function (write) | Written from `plan.create`. Read first for existing `externalId`s. |
| `workouts/{athleteId}/{date}` | Import function (read) | For `workoutsByDate`. |

Callables (`packages/garmin/src/contracts.ts`, unchanged):

- `connectGarmin` input `{ apiKey }`, output `{ status }`. Called by `createGarminPorts().connection.connect`.
- `disconnectGarmin` input `{}`, output `{ status }`. Called by `connection.disconnect`.

## How the scheduled import should use this package

The import function lives in `apps/functions` (not built here). It should:

```ts
import {
  createGarminClient, createGarminActivitySource, planImport, nextGarminState, canImport,
  safeFailureReason, GarminAuthError,
} from "@milesstill/garmin";

// Only for an athlete whose status state is "connected" (canImport).
const client = createGarminClient({ fetch: globalThis.fetch }); // Node 20 or later
const source = createGarminActivitySource({
  client,
  getKey: () => decryptGarminKey(athleteId), // KMS, inside the function. Never logged, never stored.
});

// Window: from (last successful import date, or 30 days ago) minus 2 days; to = today (local date key).
const activities = await source.listActivities({ from, to });

// Existing ids: logs of this athlete in the same window (Garmin returns only activities in the window).
const existingExternalIds = new Set(/* externalId of each log in logs/{athleteId} for from..to */);
const workoutsByDate = /* workouts/{athleteId} for from..to, grouped by date key */;

const plan = planImport({
  athleteId,
  activities,
  existingExternalIds,
  workoutsByDate,
  // matchActivity: training's matchActivityToWorkout, once training exports it (FR-016).
});

// Write each plan.create[i].log with an id from a database push key, plus createdAt and updatedAt (both now),
// to logs/{athleteId}/{log.date}/{id}. Write only the keys that have values: the database rejects undefined.
// Then set garminStatus/{athleteId}.lastImportAt = now, and clear lastFailureAt and lastFailureReason.

// On GarminAuthError: state = nextGarminState(state, "auth-failed"); lastFailureAt = now;
//   lastFailureReason = safeFailureReason("Garmin rejected the key (HTTP 401).") and stop. No retry.
// On other errors (after withRetry gives up): record lastFailureAt and lastFailureReason, and let the
//   scheduler (or Cloud Tasks retry) try again. Log the error without the key (NFR-008).
```

Error classes are exported from `@milesstill/garmin`, so the function can use `instanceof`.

## Assumptions

1. **Activities.** The search asks for `activityType=running` with `excludeChildren=true`. The source keeps `running` and `trail_running`. Other subtypes are dropped until a user shows they are needed. Garmin's subtype behavior under the parent filter is not confirmed; check with a real account.
2. **Distance and duration.** `distance` is meters. `duration` is seconds (timer time). `movingDuration` and `elapsedDuration` are not used.
3. **Local date.** The date key is the first 10 characters of `startTimeLocal`, which Garmin gives in the activity's own time zone. No time-zone conversion happens. The start time is `beginTimestamp` (epoch ms), else `startTimeGMT` read as UTC.
4. **Intensity (FR-015, OQ-06).** Intensity is the dominant heart-rate zone, from `hrTimeInZone_1` to `_5` (seconds). `RunLog` stores `zone` only. The five-value `zoneSeconds` is kept on `ImportedActivity` but not on `RunLog`. See Requested changes.
5. **Missing values.** A missing distance or duration counts as 0. An activity with no usable date or start time is skipped (not written).
6. **Key expiry.** Garmin's spec and FAQ do not report the key's expiry, so nothing sets `garminStatus.keyExpiresAt` yet. The view shows it if a record has it. Options: the function records the athlete's chosen lifetime at connect, or the field is dropped.
7. **Matching.** training does not export `matchActivityToWorkout`, so `planImport` does not import it. Its default matcher picks the first workout on the same date that is not `rest` or `cross`. It takes a `matchActivity` option, which the caller should pass once training exports the real function. `matchedBy: "auto"` is set only when a workout matched.
8. **Existing logs.** `planImport` skips any `externalId` already present. It never updates. HLD 10.3 step 4 says a repeat import "updates the same log". Deciding that is the import function's job: it may update logs the athlete has not edited (no `matchedBy: "athlete"`, no `original`), and must never overwrite an athlete's correction (FR-017).
9. **Connect failure message.** The view shows a plain message and never the server's reason, in case it describes the key. The key field is cleared on submit, so a failed connect means re-entering the key.
10. **Key creation steps.** I could not check Garmin's current Personal API key page or menu path, so the five steps in `ConnectSteps` are general ("in your account settings, find the Personal API key section"). **Check them against Garmin Connect before release.**
11. **Owner only.** PRD section 8 says only the product owner's account may connect Garmin. `connectGarmin` enforces it through `GARMIN_ALLOWED_UIDS` (`apps/functions/src/lib/garminAccess.ts`). This package does not enforce it.
12. **Types.** The four large schemas (`SummarizedActivityDTO`, `SummaryDTO`, `SplitSummaryDTO`, `MinimalSplitSummaryDTO`) are typed with the fields this app reads, plus the likely ones. The rest of the spec's fields are omitted. Unknown fields at runtime are ignored.
13. **Stories.** `packages/garmin` does not depend on Storybook, so the stories use a local meta shape and no `storybook/test` play functions. The connect-refused and connecting states are shown through `GarminBody` with the state set directly.
14. **Memory port.** `connect` accepts any non-empty key and does not keep it. `connect` and `disconnect` act for the seed's `athleteId` (default `alex-chen`).
15. **Read-only status (removed).** `GarminStatusView` took an `athleteId` prop and needed `GarminProvider` above it. It was the coach's view in C-01, which is removed (ADR-026).

## Wiring (for DataProviders)

Lead, add to `apps/web/src/data/DataProviders.tsx`, inside the session, beside the other providers:

```tsx
<GarminProvider ports={createGarminPorts(deps)}>
```

with `import { GarminProvider } from "@milesstill/garmin";` and `import { createGarminPorts } from "@milesstill/firebase";` (once exported, see below). Until then the Garmin route throws on render, because `useGarminPorts` needs the provider.

## Requested changes

For the lead:

1. `packages/firebase/src/index.ts`: add `export { createGarminPorts } from "./garmin";`. I did not edit this shared file.
2. `DataProviders.tsx`: the wiring line above.
3. `features.json`: FR-014 and FR-019 are built by V-23; FR-018 (read-only) by V-27. FR-015 needs the import function.
4. Update the HLD and DLD for: the intensity choice (assumption 4), no key-expiry source (6), and the matching default (7).

For the rules agent (`database.rules.json` and `packages/firebase/rules/`). No Garmin rules exist yet:

1. `garminStatus/{athleteId}`: read by the owner only (`auth.token.owner == true` and `auth.uid == athleteId`). Client writes denied.
2. `private/garmin/{athleteId}`: no client read or write. Functions only.
3. `logs/{athleteId}/{date}/{logId}`: the athlete may create manual logs and edit corrections on imported ones. The athlete may not write `source`, `externalId`, or `original`, and may not create a `garmin` log. The import function (admin SDK) writes them. The owner reads.
4. Tests for the owner, another signed-in account, and anonymous readers.

For the functions agent (`apps/functions`):

1. `connectGarmin({ apiKey })`: check the caller is the owner (`GARMIN_ALLOWED_UIDS`, assumption 11). Call `createGarminClient().getToken(apiKey)`; a `GarminAuthError` means refused. Encrypt the key with KMS to `private/garmin/{athleteId}`. Write the status with `nextGarminState(state, "connect")`, clear the failure fields. Return `{ status }`. Never return or log the key.
2. `disconnectGarmin({})`: delete `private/garmin/{athleteId}`, set the state with `nextGarminState(state, "disconnect")`, return `{ status }`.
3. The scheduled import, as described above, every hour per athlete (ADR-009), only while `canImport(state)`.

## Notes for the DLD

- A `RunLog` from an import has `source: "garmin"`, `externalId`, `zone` (dominant), `distanceMetres`, `durationSeconds`, and `matchedBy: "auto"` when matched.
- Realtime Database rejects `undefined` values. `planImport` leaves optional fields out rather than setting them to `undefined`.
- The access token is never stored. Each import run requests a new one (ADR-004).
- The Garmin key appears only in `connectGarmin`'s input, and in the `ApiKey` header of the token call.

_Folded into `docs/high-level-design.md` (v0.13) and `docs/detailed-design.md` (v0.4) on 2026-12-20._
