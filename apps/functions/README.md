# @milestill/functions

The Cloud Functions for Firebase: every privileged write and every public endpoint (HLD section 8, ADR-013). The browser never writes roles, approvals, invitations, Garmin keys, or Race Day links. It calls one of these functions, and the function checks the caller before it writes.

**Status: implemented.** Every callable in the contracts has a handler: access, then input, then the work. Scheduled import, database triggers, the summary writer, and notifications are not built (A18). Nothing is deployed.

## Structure

```text
src/
  index.ts              One export per callable. Firebase discovers these exports as functions.
  policy.ts             Who may call each callable (public, signed in, or a role). Type-checked against every contract.
  callables/            One file per domain: identity, coaching, training, garmin, raceDay. Each handler, its tests.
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
    testing/            In-memory fakes for the database and Auth, and a test environment. Not bundled.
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
pnpm --filter @milestill/functions test       # unit tests
pnpm --filter @milestill/functions typecheck  # TypeScript
pnpm --filter @milestill/functions build      # bundle to lib/index.js (the predeploy step)
pnpm --filter @milestill/functions grant-role -- <email> admin,coach,athlete
```

`grant-role` sets `users/{uid}/roles`, `users/{uid}/status`, and the role claims. The account must have signed in once. Against the emulators, set `FIREBASE_DATABASE_EMULATOR_HOST` and `FIREBASE_AUTH_EMULATOR_HOST` first. The emulator ports are in `firebase.json` (functions 5101, database 9100).

## Configuration

| Variable | Used by | Notes |
| --- | --- | --- |
| `GARMIN_KEY_ENCRYPTION_KEY` | `connectGarmin` | 32 random bytes, base64. Required for Garmin connect. Never commit it. Read at call time, never logged. Replaced by Cloud KMS later (see `docs/development/notes/functions.md`). |

## Build and deploy notes

- The build bundles the workspace packages into one file. The domain packages are TypeScript source (`main` points at `src/index.ts`), so Node cannot run them unbundled.
- `firebase-admin` and `firebase-functions` are left external, and are the only runtime dependencies. The `@milestill/*` packages are in `devDependencies` because the bundle contains them.
- This package imports `@milestill/identity` through its `./roles` and `./model/*` subpaths, never the index. The index pulls in the views, and the bundle must not carry React or Mantine.
- Deploying is not set up. Before the first deploy, the deployed folder needs its own `package.json` without `workspace:` dependencies, because the Firebase CLI installs dependencies from it. Nothing has been deployed.

## Rules for this package

- Every callable keeps its access rule in `policy.ts`. A new callable needs a contract entry, a rule, and a handler. The type check fails if one is missing.
- Input is checked before any database read or write, and each error names the field, never the value.
- Keys, tokens, and personal data are never logged or returned (HLD section 11).
- Domain packages may not import this package. This package may import every domain package and `@milestill/firebase/paths`, which has no client SDK.

Design references: `docs/high-level-design.md` sections 8 and 10, ADR-008, ADR-009, ADR-010, ADR-013, ADR-015. `docs/development/views-plan.md` lists the functions and the views that call them.
