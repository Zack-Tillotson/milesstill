# @milesstill/garmin

Getting runs from Garmin: the Personal API client, the connection, and the scheduled import.

## Owns

The Garmin client, generated from `docs/garmin/personal-api.openapi.json`. Token handling (24-hour tokens, no refresh). The `KeyVault` port for the encrypted key. The import pipeline, and the connection status. It implements `training`'s `ActivitySource`.

## Requirements

Connect Garmin (FR-014), automatic import (FR-015), import status and failures (FR-019).

## Routes

`/app/garmin/`. The route registry is `apps/web/src/navigation/routes.ts`; the pages are one-line files in `apps/web/app/`.

## Client and import

The Garmin key is never logged, returned, or kept in state after it is sent. Error messages carry no key, token, or response body.

`createGarminClient({ fetch, baseUrl })` takes `fetch` as a parameter, so it runs anywhere. It holds no state: pass the key to `getToken` and the access token to the activity calls. `withRetry` retries rate limits, 5xx and network errors with capped exponential backoff, and never retries a refused key. See `docs/development/notes/garmin.md` for how the import uses them.

## Records and contracts

- `src/model/records.ts`: the connection status record, the state transitions (`nextGarminState`), and the failure-reason helper. Tested in `src/model/records.test.ts`. The encrypted key is not here; its type is in `apps/functions/src/model/garmin.ts`.
- `src/contracts.ts`: `connectGarmin` and `disconnectGarmin` (athlete only).

## Status

Built: the Garmin client, the activity source and the import planner, the connection status, and the two views (V-23 `GarminView` on `/app/garmin/`, V-27 `GarminStatusView` for coaches). The Firebase adapter is in `packages/firebase/src/garmin/`. The scheduled import function is not here; it is built on `createGarminActivitySource` and `planImport`. See `docs/development/notes/garmin.md`.

## Structure

```text
src/
  index.ts                      The public API.
  client/                       The typed Personal API client (4 endpoints and the token endpoint), typed errors, retry with backoff.
  source/                       ActivitySource for training (createGarminActivitySource), unit conversion, planImport (pure).
  model/                        Records, state rules, status display helpers. Pure.
  ports.ts                      GarminPorts: connection (connect, disconnect) and status (subscribeStatus).
  GarminProvider.tsx            GarminProvider and useGarminPorts.
  memory/                       createMemoryGarminPorts, demoGarmin.
  views/Garmin/                 GarminView (V-23) and its components/.
  views/GarminStatus/           GarminStatusView (V-27), read-only.
fixtures/                       Garmin responses that follow the OpenAPI schema, for tests.
```

Views take links and callbacks as props. They read data through a port from React context, so they run with the in-memory implementation in Storybook and with the Firebase one in the app. They do not import `next/link` or `firebase`.

## May depend on

`shared`, `identity`, `training` and `core`. It must not import `firebase`, `next`, or `@milesstill/firebase`. `pnpm check:boundaries` enforces this.

## Commands

```bash
pnpm test         # unit tests in src/
pnpm typecheck
```

Design references: High-level design sections 10.2 and 10.3, ADR-004 (personal use only), ADR-007 (key storage), ADR-009 (scheduled import); `docs/garmin/README.md` for the constraints.

How to build a feature here: `docs/development/feature-guide.md`.
