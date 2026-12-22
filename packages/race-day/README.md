# @milesstill/race-day

Race Day: the event, check-ins, the follower link, and follower comments.

## Owns

The race event and check-in records, the UUID link rules (deactivated one month after the event), follower comment rules (named, rate-limited, hideable, can be turned off), and the follower page.

## Requirements

Race Day experience (FR-011).

## Routes

`/app/race-day/` (athlete), `/race/` (follower, public by link). The route registry is `apps/web/src/navigation/routes.ts`; the pages are one-line files in `apps/web/app/`.

## Records and contracts

- `src/model/records.ts`: the event, check-in, comment, and link records, the deactivation time, the live and commenting rules, and `projectPublicRace`, the only way a follower's view is built. Tested in `src/model/records.test.ts`.
- `src/contracts.ts`: `saveRaceEvent`, `setCommenting`, `hideComment` (athlete), and the two public callables `postRaceComment` and `getRacePublic`.

## Status

Built: V-24 `RaceEventEditorView` (`/app/race-day/`, athlete) and V-25 `RaceFollowerView` (`/race/`, public). Ports, the in-memory implementation with demo data, the provider, the Firebase adapter (`packages/firebase/src/race-day/`), and stories under `Race Day/Views/`. Notes and the rules and functions this needs: `docs/development/notes/race-day.md`.

## Structure

```text
src/
  index.ts                      The public API. Export only what other packages or the app need.
  model/                        Types and pure rules (deactivation, forms, check-in times, sorting). No React, no I/O.
  ports.ts                      Interfaces the package needs implemented. `packages/firebase` implements them.
  memory/                       In-memory implementations of the ports, and `demoRaceDay`.
  RaceDayProvider.tsx           The provider and `useRaceDayPorts()` / `useRaceFollowerPort()`.
  views/<Name>/<Name>View.tsx   View components. Each view folder holds its components/ and hooks/.
```

Views take links and callbacks as props. They read data through a port from React context, so they run with the in-memory implementation in Storybook and with the Firebase one in the app. They do not import `next/link` or `firebase`.

## May depend on

`shared`, `identity`, `coaching` and `core`. It must not import `firebase`, `next`, or `@milesstill/firebase`. `pnpm check:boundaries` enforces this.

## Commands

```bash
pnpm test         # unit tests in src/
pnpm typecheck
```

Design references: High-level design sections 10.6 (Race Day follower), ADR-010 (UUID link and function); PRD OQ-09, OQ-22, OQ-23.

How to build a feature here: `docs/development/feature-guide.md`.
