# @milesstill/race-day

Race Day: the owner's one race, its check-ins, the follower link, and the comments followers leave.

## Owns

The race record (one per owner, ADR-027, whose date is the end of the plan) and its check-in records. The link rules: a link works until one month after the race date, and the owner can deactivate it. The follower comment rules: named, length limits, hideable by the owner, and commenting can be turned off. `projectPublicRace`, which decides what a follower sees. The owner's race page and the follower page.

## Requirements

Race Day experience (FR-011).

## Routes

`/app/race-day/` (the owner's race, no query), `/race/?t=` (the follower's page, public by link). The route registry is `apps/web/src/navigation/routes.ts`; the pages are short files in `apps/web/app/`.

## Records and contracts

- `src/model/records.ts`: the race, check-in, comment, and public race records, the deactivation time (`raceDeactivationAt`: the start of the day after the same date one month later, in UTC), the live and commenting rules, and `projectPublicRace`, the only way a follower's view is built. Tested in `src/model/records.test.ts`.
- `src/contracts.ts`: the owner's `saveRaceEvent`, `setCommenting` and `hideComment`, and the two public callables, `postRaceComment` and `getRacePublic`.
- Check-ins are direct database writes under the rules, at `race/{uid}/checkIns`.

## Status

Built: `RaceEditorView` (`/app/race-day/`: the race form, the follower link, check-ins, and comment moderation) and `RaceFollowerView` (`/race/`, public). Ports, the in-memory implementation with demo data, the provider, the Firebase adapter (`packages/firebase/src/race-day/`), and stories under `Race Day/Views/`. Notes and the rules and functions this needs: `docs/development/notes/race-day.md`.

## Structure

```text
src/
  index.ts                      The public API. Export only what other packages or the app need.
  model/                        Types and pure rules (deactivation, forms, check-in times, sorting). No React, no I/O.
  contracts.ts                  The owner's and the public race callables.
  ports.ts                      RacePort (the owner's race) and RaceFollowerPort (the public page). `packages/firebase` implements them.
  memory/                       In-memory implementations of the ports, and `demoRaceDay`.
  RaceDayProvider.tsx           The provider and `useRaceDayPorts()` / `useRaceFollowerPort()`.
  hooks/useRace.ts              The owner's race, loaded and kept live.
  views/RaceEditor/             RaceEditorView and its components: the race form, the follower link, check-ins, and comment moderation.
  views/RaceFollower/           RaceFollowerView and its components: the race body and the comment form.
```

Views take links and callbacks as props. They read data through a port from React context, so they run with the in-memory implementation in Storybook and with the Firebase one in the app. They do not import `next/link` or `firebase`.

## May depend on

`shared`, `identity` and `core`. It must not import `firebase`, `next`, or `@milesstill/firebase`. `pnpm check:boundaries` enforces this.

## Commands

```bash
pnpm test         # unit tests in src/
pnpm typecheck
```

Design references: ADR-020 (the browser calls functions as callables), ADR-027 (one race owns one plan); PRD OQ-09, OQ-22, OQ-23.

How to build a feature here: `docs/development/feature-guide.md`.
