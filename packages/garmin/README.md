# @milestill/garmin

Getting runs from Garmin: the Personal API client, the connection, and the scheduled import.

## Owns

The Garmin client, generated from `docs/garmin/personal-api.openapi.json`. Token handling (24-hour tokens, no refresh). The `KeyVault` port for the encrypted key. The import pipeline, and the connection status. It implements `training`'s `ActivitySource`.

## Requirements

Connect Garmin (FR-014), automatic import (FR-015), import status and failures (FR-019).

## Routes

`/app/garmin/`. The route registry is `apps/web/src/navigation/routes.ts`; the pages are one-line files in `apps/web/app/`.

## Records and contracts

- `src/model/records.ts`: the connection status record, the state transitions (`nextGarminState`), and the failure-reason helper. Tested in `src/model/records.test.ts`. The encrypted key is not here; its type is in `apps/functions/src/model/garmin.ts`.
- `src/contracts.ts`: `connectGarmin` and `disconnectGarmin` (athlete only).

## Status

Not built yet. The package exists, with its dependency rule enforced, so that features can be built in parallel without sharing files. The first feature to arrive replaces `src/index.ts` and adds the folders below.

## Structure (planned)

```text
src/
  index.ts                      The public API. Export only what other packages or the app need.
  model/                        Types and pure rules. No React, no I/O, no Firebase.
  ports.ts                      Interfaces the package needs implemented. `packages/firebase` implements them.
  memory/                       In-memory implementations of the ports, for tests and stories.
  views/<Name>/<Name>View.tsx   View components. Each view folder holds its components/ and hooks/.
```

Views take links and callbacks as props. They read data through a port from React context, so they run with the in-memory implementation in Storybook and with the Firebase one in the app. They do not import `next/link` or `firebase`.

## May depend on

`shared`, `identity`, `training` and `core`. It must not import `firebase`, `next`, or `@milestill/firebase`. `pnpm check:boundaries` enforces this.

## Commands

```bash
pnpm test         # unit tests in src/
pnpm typecheck
```

Design references: High-level design sections 10.2 and 10.3, ADR-004 (personal use only), ADR-007 (key storage), ADR-009 (scheduled import); `docs/garmin/README.md` for the constraints.

How to build a feature here: `docs/development/feature-guide.md`.
