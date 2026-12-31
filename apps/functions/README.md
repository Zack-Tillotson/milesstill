# @milesstill/functions

The Cloud Functions for Firebase: the writes that need the Admin SDK or a secret, the public race endpoints, the agent API, and the scheduled Garmin import (HLD section 8, ADR-013). The browser calls a callable for the owner's plan, race, Garmin connection, agent keys and photo links, and the function checks the caller before it writes. The owner's other writes (runs, strength, diary, injuries, race check-ins) go to the database directly, under the rules.

Every callable in the contracts has a handler: access, then input, then the work. The agent API has twenty routes, and the scheduled import runs every 60 minutes. See "Access rules", "Agent API" and "Scheduled import" below.

## Structure

```text
src/
  index.ts              One export per callable, the agent API, and the scheduled import. Firebase discovers these exports.
  policy.ts             Who may call each callable: public or owner. Type-checked against every contract.
  callables/            One file per domain: agentKeys, garmin, media, raceDay, training. Each handler, its tests.
  api/                  The agent API under /api/v1/me. See "Agent API" below.
    http.ts             The one HTTP function, `api`. Turns the HTTP request into the router's request, and back.
    router.ts           Matches the route, then runs the one path every request takes.
    routes.ts           The twenty routes, and the scope each one needs.
    auth.ts             Reads the bearer key and checks its hash, its expiry, its revocation, and the owner claim.
    keyCrypto.ts        The key format (`msk_<keyId>_<secret>`), the hash, and the comparison.
    ratelimit.ts        The limits on each key.
    idempotency.ts      Idempotency-Key on writes.
    audit.ts            The record of what a key did. Never a body, a query, or a key.
    errors.ts           The error shape, `{ error: { code, message } }`.
    handlers/           reads.ts and writes.ts: the work the routes run, with the same rules the app's forms run.
  triggers.ts           The scheduled Garmin import, a thin wrapper over garmin/importConnected.ts.
  garmin/               The import (FR-015 to FR-019): the date window, the planned writes for runs and strength, the failures, the run.
  notifications/        The in-app notices (import only): the text, the write, and the collapse rule.
  lib/
    admin.ts            Starts the Admin SDK once. Admin bypasses the database rules, so the function is the check.
    deps.ts             The Admin surface the handlers use (database, Auth, clock, ids, the Garmin key), and productionDeps().
    callable.ts         callableDefiner: builds one callable. Order: access check, input check, then the work.
    auth.ts             requireAuth, requireOwner, and authorize. Reads the owner claim from the caller's ID token.
    accounts.ts         Reads for the signed-in account: its uid, its Auth record, and the name to show for it.
    garminAccess.ts     GARMIN_ALLOWED_UIDS: which accounts may connect Garmin.
    garminCrypto.ts    AES-256-GCM for the Garmin key. The data key comes from the environment.
    validate.ts         Hand-written input validators. Errors name the field and never echo the value.
    errors.ts           HttpsError helpers.
    transactions.ts     Transactions that start from a value the handler has already read.
    concurrency.ts      mapWithConcurrency: runs a task over a list with a fixed number in flight.
    dates.ts            UTC calendar day keys.
    testing/            In-memory fakes for the database and Auth, a fake Garmin fetch, and a test environment. Not bundled.
  model/
    garmin.ts           The stored Garmin key record (private/garmin/{athleteId}). Functions only.
  *.test.ts             Unit tests (no emulator).
scripts/
  grantOwner.ts         Sets the owner claim on an account, with the Admin SDK.
  migrateSingleOwner.ts The one-off migration of an existing database to the single-owner shape. A dry run by default. Its tests are in src/scripts/.
```

The contracts live in the domain packages, not here: `packages/{identity,training,garmin,race-day,media}/src/contracts.ts`. Each names every callable with its input and output. The browser adapters in `packages/firebase/src/callables.ts` and these handlers both use the same contract, so they cannot drift apart. The record types the functions write are in each domain's `src/model/records.ts`.

## Access rules

| Access | Callables | Check |
| --- | --- | --- |
| public | `getRacePublic`, `postRaceComment` | None. The race link UUID is the only key. |
| owner | `createAgentKey`, `listAgentKeys`, `revokeAgentKey`, `savePlan`, `connectGarmin`, `disconnectGarmin`, `getAttachmentUrls`, `saveRaceEvent`, `setCommenting`, `hideComment` | Signed in, and the `owner` custom claim on the ID token is `true`. |

The claim is set by `grant-owner` and read from the ID token. The database rules read the same claim, so the two checks agree. A removed claim applies once the token is refreshed.

The agent API does not read the ID token. It reads the owner claim from the account in Firebase Auth on every request, and a key whose account is not the owner gets a 403.

## Commands

Run from the repository root.

```bash
pnpm --filter @milesstill/functions test       # unit tests
pnpm --filter @milesstill/functions typecheck  # TypeScript
pnpm --filter @milesstill/functions build      # bundle to lib/index.js (the predeploy step)
pnpm --filter @milesstill/functions grant-owner -- <email>
pnpm --filter @milesstill/functions migrate-single-owner -- --email <email> [--plan <planId>] [--race <raceId>] [--apply --backup <file>]
```

`grant-owner` sets the `owner` claim and revokes the account's refresh tokens. The account must have signed in once. The owner then signs out and back in.

`migrate-single-owner` is a dry run unless `--apply` is given. It prints a JSON report of every change it would make. `--plan` and `--race` choose which one to keep when there is more than one. `--apply` needs `--backup <file>`: the script writes a backup of the whole database to that file first, and refuses a file that already exists. The runbook, with its order and its status, is `docs/development/deployment.md`.

Against the emulators, set `FIREBASE_DATABASE_EMULATOR_HOST` and `FIREBASE_AUTH_EMULATOR_HOST` before either script. The emulator ports are in `firebase.json` (functions 5101, database 9100, storage 9199).

## Configuration

| Variable | Used by | Notes |
| --- | --- | --- |
| `GARMIN_KEY_ENCRYPTION_KEY` | `connectGarmin`, the scheduled import | 32 random bytes, base64. Required for Garmin connect and import. Never commit it. Read at call time, never logged. Replaced by Cloud KMS later (see `docs/development/notes/functions.md`). |
| `GARMIN_ALLOWED_UIDS` | `connectGarmin` | Comma-separated Firebase uids allowed to connect Garmin (PRD section 8: the owner's account only). **Unset:** every account is refused in production, and every account is allowed in the emulator (`FUNCTIONS_EMULATOR=true`). **Set:** only the listed uids, in the emulator too. Set it to the owner's uid before the first deploy that uses Garmin. |
| `FUNCTIONS_EMULATOR` | `connectGarmin` | Set by the Functions emulator. Read only to decide the unset case above. Never set it in production. |
| `FIREBASE_DATABASE_EMULATOR_HOST`, `FIREBASE_AUTH_EMULATOR_HOST` | `grant-owner`, `migrate-single-owner` | Read by the Admin SDK. Set them to run a script against the emulators. Never set them for production. |
| `GCLOUD_PROJECT`, `FIREBASE_PROJECT_ID`, `FIREBASE_DATABASE_URL` | `grant-owner`, `migrate-single-owner` | Optional. The project defaults to `miles-still`, and the database URL to `https://<project>-default-rtdb.firebaseio.com`. |

## Scheduled import

`importGarminActivities` (`triggers.ts`) runs every 60 minutes. It imports every account whose `garminStatus` state is `connected`, three at a time, and each account in its own try/catch (`garmin/importConnected.ts`). The scheduled function is a thin wrapper over a plain handler, which takes its deps as arguments. The tests call the handler with the in-memory fakes. It is the only trigger in the package.

**Garmin import rules** (`garmin/`). The range is the last successful import minus two days, or the last 14 days for a first import, to tomorrow (UTC). A new activity becomes a `garmin` log, with the import kept as `original`. A new strength activity becomes a Garmin strength session, and never matches a run. A known run is updated through `applyImport`: the owner's edits and manual match are kept, and `original` is never overwritten. A run that changes nothing is not written. A success sets `lastImportAt` and clears the last failure, only while the status is still `connected`. A refused key sets `needs-reconnect`. A rate limit records nothing and waits for the next run. Any other failure records `lastFailureAt` and a fixed reason, and the status stays `connected`. No reason, log line, or status ever holds the key or Garmin's response body.

## Notifications

The in-app notices are written by functions and read by the owner. The only kind is `import` (`NOTIFICATION_KINDS` in `@milesstill/messaging`). The Garmin import writes one notice when it adds runs. One new run links to that run, and several link to the home page (`notifications/texts.ts`). Plain sentences, no exclamation marks. A notice's id sorts by time (`notifications/collapse.ts`).

The write path can collapse a new notice into an unread one of the same kind and link, if that one was created within the last five minutes. Import notices are not collapsible, so nothing collapses at present.

## Build and deploy notes

- The build bundles the workspace packages into one file. The domain packages are TypeScript source (`main` points at `src/index.ts`), so Node cannot run them unbundled.
- `firebase-admin` and `firebase-functions` are left external, and are the only runtime dependencies. The `@milesstill/*` packages are in `devDependencies` because the bundle contains them.
- The runtime code imports each domain package through a subpath (`/contracts`, `/model`, `/client`, `/source`, `/model/agentKeys`), not its index. The index of a domain package can pull in views, and the bundle must not carry React or Mantine. Search `lib/index.js` for React and Mantine if the imports change.
- `firebase.json` runs the build and `scripts/stage-functions.sh` as the functions predeploy step. `pnpm deploy` at the root runs the whole deploy: it builds the hosting bundle, stages the functions, and deploys hosting, the database and storage rules, and the functions. Run it only when asked. See `docs/development/deployment.md`.

## Agent API

The API is one HTTP function, `api`, and Firebase Hosting forwards `/api/**` to it. `/api/v1/me/week` and `/v1/me/week` are the same route. Every route is under `/v1/me` and acts for the key's owner. There are no routes for other accounts.

A request carries `Authorization: Bearer <key>`. A key is `msk_<keyId>_<secret>`. Only the SHA-256 hash of the secret is stored, and the key is shown once, when it is made. The router checks the key (its hash, its expiry and its revocation), the owner claim, and the scope the route needs. It then applies the limit on the key: 60 requests a minute and 2,000 a day. A write may send an `Idempotency-Key`. A repeat within 24 hours gets the first response back, and a repeat while the first is still running is refused. Each request is recorded in the audit log with its key id, route, status and time. The API sets no CORS headers, so a web page on another site cannot call it from a browser.

| Method | Path | Scope |
| --- | --- | --- |
| GET | `/v1/me/plan` | `plan:read` |
| PUT | `/v1/me/plan` | `plan:write` |
| GET | `/v1/me/week` | `plan:read` |
| GET | `/v1/me/logs` | `runs:read` |
| POST | `/v1/me/logs` | `runs:write` |
| PATCH | `/v1/me/logs/:date/:id` | `runs:write` |
| DELETE | `/v1/me/logs/:date/:id` | `runs:write` |
| GET | `/v1/me/strength` | `strength:read` |
| POST | `/v1/me/strength` | `strength:write` |
| PATCH | `/v1/me/strength/:date/:id` | `strength:write` |
| DELETE | `/v1/me/strength/:date/:id` | `strength:write` |
| GET | `/v1/me/diary` | `diary:read` |
| PUT | `/v1/me/diary/:date` | `diary:write` |
| GET | `/v1/me/injuries` | `injuries:read` |
| POST | `/v1/me/injuries` | `injuries:write` |
| POST | `/v1/me/injuries/:id/updates` | `injuries:write` |
| POST | `/v1/me/injuries/:id/heal` | `injuries:write` |
| GET | `/v1/me/race` | `race:read` |
| PUT | `/v1/me/race` | `race:write` |
| POST | `/v1/me/race/check-ins` | `race:write` |

The twelve scopes are defined in `packages/identity/src/model/agentKeys.ts`. A key holds any of them, and each route names one. The plan and race writes run the same callables the app uses. The API has already checked the owner claim for the key's account, and passes that check to the callable.

## Rules for this package

- Every callable keeps its access rule in `policy.ts`. A new callable needs a contract entry, a rule, and a handler. The type check fails if one is missing.
- Input is checked before any database read or write, and each error names the field, never the value.
- Keys, tokens, and personal data are never logged or returned (HLD section 11).
- Domain packages may not import this package. This package may import every domain package and `@milesstill/firebase/paths`, which has no client SDK.

Design references: `docs/high-level-design.md` sections 8 and 10, ADR-007 (key storage), ADR-009 (scheduled import), ADR-013 (functions), ADR-025 (agent API), D-124 (agent keys), ADR-026 (owner-only access), ADR-027 (one race owns one plan). The runbook for the owner scripts and the migration is `docs/development/deployment.md`.
