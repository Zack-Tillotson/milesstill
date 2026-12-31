# @milesstill/garmin

Getting runs from Garmin: the Personal API client, the connection, and the scheduled import.

## Owns

The owner's Garmin connection, and only that. The Garmin client, written against `docs/garmin/personal-api.openapi.json`: it posts the key and gets a 24-hour access token, and it has no refresh step. The connection port (connect and disconnect), the status port, the connection status and its rules, and the activity source the import uses. It implements `training`'s `ActivitySource`. This package never keeps the key. The browser sends it once, to `connectGarmin`, and functions encrypt it.

## Requirements

Connect Garmin (FR-014), automatic import (FR-015), import status and failures (FR-019).

## Routes

`/app/garmin/`. The route registry is `apps/web/src/navigation/routes.ts`; the pages are one-line files in `apps/web/app/`.

## Client and import

The Garmin key is never logged, returned, or kept in state after it is sent. Error messages carry no key, token, or response body.

`createGarminClient({ fetch, baseUrl })` takes `fetch` as a parameter, so it runs anywhere. It holds no state: pass the key to `getToken` and the access token to the activity calls. `withRetry` retries rate limits, 5xx and network errors with capped exponential backoff, and never retries a refused key. See `docs/development/notes/garmin.md` for how the import uses them.

## Records and contracts

- `src/model/records.ts`: the connection status record, the state transitions (`nextGarminState`), and the failure-reason helper. Tested in `src/model/records.test.ts`. The encrypted key is not here; its type is in `apps/functions/src/model/garmin.ts`.
- `src/model/connection.ts`: the display helpers for the status, including the key's expiry (a warning 14 days before it).
- `src/contracts.ts`: `connectGarmin` and `disconnectGarmin` (owner only).

## Status

Built: the Garmin client, the activity source and the import planner, the connection status, and the views. `GarminView` is on `/app/garmin/`. `GarminStatusView` is a read-only status panel, and no page in the app mounts it. The Firebase adapter is in `packages/firebase/src/garmin/`. The scheduled import runs in `apps/functions` (`garmin/`), and it is built on `createGarminActivitySource` and `planImport`. See `docs/development/notes/garmin.md`.

## Structure

```text
src/
  index.ts                      The public API.
  client/                       The typed Personal API client, its typed errors, and retry with backoff. It retries rate limits, network errors and 5xx responses, and never a refused key.
  source/                       ActivitySource for training (createGarminActivitySource), unit conversion, planImport (pure).
  model/                        Records, state rules, and the status display helpers. Pure.
  ports.ts                      GarminPorts: connection (connect, disconnect) and status (subscribeStatus).
  GarminProvider.tsx            GarminProvider and useGarminPorts.
  contracts.ts                  The callables connectGarmin and disconnectGarmin.
  memory/                       createMemoryGarminPorts, demoGarmin.
  views/Garmin/                 GarminView and its components/.
  views/GarminStatus/           GarminStatusView, read-only.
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
