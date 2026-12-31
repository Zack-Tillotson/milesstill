# Notes: Cloud Functions implementation

> This document describes the build before the single-owner refactor (commits 37ebaf2 onwards). The current design is `docs/detailed-design.md` and `docs/high-level-design.md` (ADR-026, ADR-027). The role and status handlers, and the invitation, relationship, application, admin, plan-draft and message parts below no longer hold; the owner-only policy in `apps/functions/src/policy.ts` replaces them.

Working notes from the functions work package (branch `wp/fnimpl`). Every callable in the contracts now has a handler. The package is `apps/functions`; the README there is the entry point. Where this file and `api.md` disagree, the deviations below were taken on purpose. The lead folds them into the HLD and DLD.

## What exists

| Area | Where |
| --- | --- |
| Handlers | `apps/functions/src/callables/{identity,coaching,training,garmin,raceDay}.ts` |
| Shared helpers | `apps/functions/src/lib/`: `deps.ts` (the Admin surface), `callable.ts` (order of checks), `accounts.ts` and `claims.ts` (roles, status, claims), `adminLock.ts`, `garminCrypto.ts` |
| Fakes and test environment | `apps/functions/src/lib/testing/`: an in-memory database and Auth, a clock, sequential UUIDs. Not bundled |
| Tests | 13 files, 173 tests, no emulator. Each handler runs through `handle(request, deps)`, so the access check, the input check, and the write all run |
| Bundle | `pnpm --filter @milesstill/functions build` produces `lib/index.js` (about 45 KB). It imports only `firebase-admin`, `firebase-functions`, and `node:crypto` |

Each handler runs in this order: the access rule (`policy.ts`), the input check (`validate.ts`), then the work. Refusals use these codes: `unauthenticated` (no sign-in), `permission-denied` (suspended, not active, wrong role, or not on the coach's roster), `failed-precondition` (the state does not allow it: already decided, already used, expired, pending, or the last admin), `not-found` (an id that does not exist, or a link that is not live), `resource-exhausted` (the comment limit), `invalid-argument` (input), `internal` (the Garmin key is not configured).

## Claims

Every change to a role or status writes the database mirror and the claims in one step (`lib/accounts.ts`, `commitAccount`). The claims are a map, as `rules.md` requires: `roles` has a key `true` for each role the account holds (an absent role is missing, never `false`), and `status` is a string (absent when the account has none). `setCustomUserClaims` replaces every claim, so each write sends the whole account state.

| Callable | Database | Claims |
| --- | --- | --- |
| `submitApplication` | `applications/{uid}` created (transaction), `users/{uid}/status` set to `pending` when absent | roles as now, status `pending` or the status it keeps |
| `decideApplication` (approve) | application decided (transaction), roles with `coach` added, status `active` | `coach: true`, `status: active` |
| `decideApplication` (reject) | application decided, roles without `coach`, status `active` if it was `pending` | roles without `coach`, status `active` (A8) |
| `setRoles` | roles replaced, mirror array | the new roles, the current status |
| `setStatus` | status set | the current roles, the new status. A suspended account's refresh tokens are revoked |
| `acceptInvitation` | roles with `athlete` added, status `active` if absent | the new roles and status |
| `endRelationship` | none. Roles are per account, so no claim changes | none |

`grant-role` (`scripts/grantRole.ts`) now writes the same map shape through `accountClaims`. Before, it wrote an array.

## Callables

| Callable | What it does |
| --- | --- |
| `submitApplication` | Refuses a suspended account. Reads displayName and email from Auth (no email gives `failed-precondition`). Creates `applications/{uid}` as pending in a transaction, so a second submit is refused. Sets the status as above. Returns `{ status: "pending", createdAt }`. |
| `decideApplication` | Admin only. A missing application is `not-found`. A decided one is refused. Approving a suspended account is refused. The decision is a transaction on the application (pending to decided), then the account is written. |
| `setRoles` | Admin only. Target must exist in Auth (`not-found`). Removing `admin` is refused when no other active admin would remain (`wouldLeaveNoActiveAdmin`, checked under the admin lock). |
| `setStatus` | Admin only. A pending account is refused (decide its application instead). The same status is refused. Suspending the last active admin is refused, which includes the caller suspending themselves when no other admin remains. Suspending revokes refresh tokens. |
| `createInvitation` | Coach, active. Writes `invitations/{uuid}` (`crypto.randomUUID()`), pending, `expiresAt = now + 24h`. Name from the profile, then Auth, then "Coach". The label is trimmed, and an empty label is left out. Returns `{ invitationId, expiresAt }`. |
| `revokeInvitation` | Coach who created it (another coach: `permission-denied`). Pending and unexpired only, in a transaction. |
| `getInvitationPreview` | Public. Returns exactly `coachDisplayName`, `athleteLabel` (when set), the derived `status`, and `expiresAt`. An unknown id is `not-found`. |
| `acceptInvitation` | Signed in, not suspended. Refused: an unknown id, the coach's own invitation, an athlete who already has a coach, and the block reasons from `invitationAcceptBlock` (revoked, accepted, expired). Then the claims as above, the relationship `relationships/{coachId}/{uid}` (active), and `athleteCoach/{uid}`. Returns `{ coachId, coachDisplayName, startedAt }`. See deviation 5. |
| `endRelationship` (new) | Coach, active. The relationship must be active (`permission-denied` when the athlete is not on the coach's roster, `failed-precondition` when it has ended). Sets `status: ended` and `endedAt`, and removes `athleteCoach/{athleteId}` only when it still names this coach. Returns `{ status: "ended", endedAt }`. |
| `savePlan` | Coach with an active relationship with the athlete. Writes the whole draft at `planDrafts/{coachId}/{planId}` (a new UUID when no `planId`). A workout's date must be inside the plan's dates. Workout ids are unique (a missing id gets a UUID). `createdAt` is kept on an update. Returns `{ planId, updatedAt, workoutCount }`. |
| `assignPlan` | Coach with an active relationship. The draft must exist (`not-found`). Writes `plans/{athleteId}/{planId}` and each workout to `workouts/{athleteId}/{date}/{id}`, and removes this plan's older workouts, in one multi-location update. The draft is kept. Returns `{ assignedAt, workoutCount }`. |
| `connectGarmin` | Athlete, active. Trims the key, encrypts it, and writes `private/garmin/{uid}` and `garminStatus/{uid}` in one update. The state is `connected`. A reconnect keeps `createdAt` and `lastImportAt`, and drops the failure fields. Returns `{ status }`. The key is not checked against Garmin (A11). |
| `disconnectGarmin` | Athlete. Deletes `private/garmin/{uid}` and sets `disconnected`, in one update, keeping `lastImportAt`. Returns `{ status }`. |
| `saveRaceEvent` | Athlete, active. Create: a new event id and link UUID. Writes the event, `raceLinks/{linkId}`, and `raceEventOwner/{eventId}` in one update. `commentsEnabled` defaults to false, `active` to true. Update: sets the event's fields and recomputes `deactivatesAt` from the date. It updates only the event's own fields, so check-ins are kept. A missing `coachNotes` clears the field. Returns the `RaceEvent`, including `linkId`. |
| `setCommenting` | Athlete. Only their own event (`not-found` otherwise). |
| `hideComment` | Athlete, their own event. `visible` or `hidden`. A comment already `deleted` is refused. |
| `postRaceComment` | Public. Resolves the link (unknown, or the event is not live: `not-found`). Commenting off: `failed-precondition`. Then the rate limit (see below), then a visible comment with trimmed name and text. Returns `{ commentId, createdAt }`. A refused post writes nothing. |
| `getRacePublic` | Public. Resolves the link (`not-found` when not live). Builds the output only with `projectPublicRace`: shared fields, check-ins when shared (without `source`), visible comments. No athlete id, link id, or deactivation time. |

## Encryption (Garmin key)

- AES-256-GCM, a random 12-byte IV per write, a 16-byte auth tag. The athlete id is the additional authenticated data, so a ciphertext copied to another athlete's path fails to open (`lib/garminCrypto.ts`).
- The data key is the 32-byte value of the environment variable `GARMIN_KEY_ENCRYPTION_KEY` (base64). It is read when a key is connected, never stored, and never logged. A missing or wrong-length key gives `internal` with no value in the message.
- The record (`GarminKeyRecord`, `apps/functions/src/model/garmin.ts`) has `kmsKeyName: "env:GARMIN_KEY_ENCRYPTION_KEY"` and `wrappedDataKey: ""`. So the record says which key was used, and no wrap happens yet. The import agent reads it with `openGarminKey(sealed, athleteId, dataKey)`.
- **Not done, and needed before production:** Cloud KMS (ADR-007). Then the data key is wrapped by a KMS key, `kmsKeyName` names that key, and `wrappedDataKey` holds the wrapped key. Readers must accept both versions. The environment key is a stopgap and must be rotated by re-encrypting every record.

## Rate limit (RISK-008, A16)

`postRaceComment` allows, per link:

- **5 comments in any 10 minutes** (`RACE_COMMENT_LIMITS.perTenMinutes`, `tenMinutesMs`)
- **20 comments in any 24 hours** (`perDay`, `dayMs`)

It is a sliding window. The state is `raceCommentLimits/{linkId}` = `{ times: [epoch ms, ...] }`, at most 20 entries, kept only for 24 hours. The check and the update are one transaction, so two posts at the same moment cannot both pass. A refused post returns `resource-exhausted` and writes nothing. The rules have no rule for this path, so it is functions-only by default.

## Deviations from api.md and the brief

1. **Claims are a map, and `grant-role` changed to match.** api.md and the HLD say "a set" in the claim. `rules.md` and the brief say a map of `true`. The functions use the map. `scripts/grantRole.ts` previously wrote an array; it now writes the map.
2. **Rejecting an application sets the applicant to `active`** (a `pending` account only), with the coach role removed (A8). A suspended account stays suspended. Approving a suspended account is refused.
3. **The last-admin rule uses the shared `wouldLeaveNoActiveAdmin`** (`@milesstill/identity/model/users`). The brief asked for a re-check inside a transaction. A database transaction covers one path, and the admin list spans every user. So `setRoles` and `setStatus` run the check and the write under a short lease lock: a transaction takes `private/adminLock` for 10 seconds, and the holder releases it (`lib/adminLock.ts`). A holder that stops loses the lock when the lease runs out. Two admin changes therefore never overlap, which is the guarantee the brief wanted. This is a lock, not a database invariant. The last-admin check reads the whole `users` tree, which is fine at MVP scale.
4. **Self-suspension is allowed when another active admin remains.** The shared rule decides, and the caller is an active admin, so only the last admin is blocked.
5. **`acceptInvitation` is not one RTDB transaction.** A database transaction covers one path. The accept makes two claims, each a transaction: `athleteCoach/{uid}` (null to the coach id, which gives one coach per athlete) and `invitations/{id}` (pending to accepted, single use). Then one multi-location update writes the relationship, roles, and status. If that update fails, both claims are released, so the invitation can be accepted again. If the claims write fails after the database update succeeds, the invitation and relationship stand and the claims lag behind until the next role or status change. That case is rare and is noted for the lead.
6. **A new account with no status becomes `active` on accepting an invitation.** A `pending` coach applicant stays `pending`, so the coach decision still gates them. This is a decision to confirm (A8).
7. **`savePlan` requires an active relationship with the athlete.** api.md does not say so. Without it, a coach could save drafts for an athlete who never accepted.
8. **`savePlan` checks dates and ids.** A workout's date must be inside the plan's dates, and workout ids must be unique within the plan. These are `invalid-argument`.
9. **Re-assigning removes this plan's workouts in both ranges.** A2 says "replaces its workouts in the range". Read as "its workouts", the handler removes the workouts that carry this plan's `planId` in the range saved now and the range last assigned. A moved plan leaves no stale workouts. Workouts of other plans are left alone.
10. **The draft is kept after `assignPlan`**, so the coach can re-assign it. The draft is written whole on each save.
11. **`saveRaceEvent` defaults.** `commentsEnabled` is `false` on create (the athlete turns commenting on, `setCommenting`). `active` is `true`. A missing `coachNotes` clears the note on update, because the form sends the whole state.
12. **`raceEventOwner/{eventId}` is written on event create**, as `rules.md` requires. It holds the athlete id.
13. **Relationship mismatches are `permission-denied`**, and a missing event, comment, or invitation is `not-found`. api.md did not say which.
14. **`postRaceComment` refuses with `failed-precondition` when commenting is off**, after the live check. An inactive or unknown link is `not-found`, as api.md says.
15. **`connectGarmin` drops the failure fields** (`lastFailureAt`, `lastFailureReason`, `keyExpiresAt`) on connect, because the new key has not been tested.
16. **`endRelationship` is added** (FR-004, A4). The contract entry is in `packages/coaching/src/contracts.ts` (input `{ athleteId }`, output `{ status: "ended", endedAt }`). The policy is coach only. `coachingCallableNames` lists it. No other part of the domain packages changed.
17. **Paths added to `packages/firebase/src/paths.ts`**: `raceCommentLimitPath`, and `raceEventOwnerPath` for the rules. That file is the path table for every adapter, and these are its builders.
18. **`packages/identity/package.json` gets two subpath exports**, `./model/records` and `./model/users`, next to `./roles`. The functions import through these, never the index, which pulls in the views and Mantine.
19. **`database.rules.json` is unchanged**, as the brief asked.

## Known limits and follow-ups

- **Not run against the emulators.** The Firebase database emulator here needs JDK 21 and this machine has JDK 11, so the tests use the in-memory fakes only. Running `firebase emulators:start --only database,auth` with JDK 21 would check the real Admin SDK behavior of the transactions, the ordered key query, and the multi-location writes. That is the next check to run.
- `getRacePublic` and `postRaceComment` read the whole event node, including its check-ins, and `getRacePublic` reads every comment on the event. Both are bounded only by how much the athlete records. Revisit if an event gets many comments.
- `getInvitationPreview` has no rate limit. Its key is a 122-bit UUID, so enumeration is not practical, but it is a public endpoint.
- The admin lock uses a 10-second lease. A holder that runs longer than that can overlap with a new holder. The work is a few reads and writes, so this is not expected in practice.
- Garmin: nothing verifies the key yet (the import does that, A11). The record format leaves room for KMS (above).

## Requested changes for the lead

- **api.md**: add `endRelationship` to the callables table (coach, `{ athleteId }`, `{ status, endedAt }`). Record the map claim shape in A7. Record that a rejected applicant becomes `active` with no coach, and that a suspended account cannot be approved. Record the lock for the last-admin rule. Record `planDrafts` as written by functions, as `rules.md` says. Add `raceCommentLimits` (functions only).
- **HLD 10.1**: the accept flow is two claims and one update, not one transaction, and it makes the athlete `active` when the account has no status.
- **HLD 10.6**: the rate limit numbers (5 per 10 minutes, 20 per day, sliding, per link).
- **HLD 10.2 and ADR-007**: the local key stopgap and the KMS follow-up described above.
- **Decisions to confirm**: a new account with no status becomes `active` when it accepts an invitation (deviation 6); `commentsEnabled` defaults to off on a new race event (deviation 11); the re-assign rule (deviation 9).

_Folded into `docs/high-level-design.md` (v0.13) and `docs/detailed-design.md` (v0.4) on 2026-12-20._
