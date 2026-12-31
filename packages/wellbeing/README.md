# @milesstill/wellbeing

Injuries: the owner reports one, updates it as it gets better or worse, and marks it healed. The views are on the diary page.

## Owns

What an injury is, its three severities, its history, the rules for building and checking it, and the views that report, update and list injuries.

## Requirements

Report and track injuries (FR-021), with photos (FR-022). Decision D-116 in `docs/brand/decisions.md`.

## Routes

None of its own. The views are mounted on the diary page (`/app/diary/`), by `apps/web/src/views/Diary/DiaryView.tsx`. The route registry is `apps/web/src/navigation/routes.ts`.

## Records and contracts

- `src/model/records.ts`: `Injury` (title, severity, status, start day, trend, healed time) and `InjuryUpdate` (kind, severity, note, photos). The three severities are `noticed` (monitoring it), `managing` (annoying, and being managed) and `needs-attention` (severe).
- `src/model/injury.ts`: the pure rules. Reporting, updating and healing build the records and the injury's new state, the memory port and the database adapter both use them, and the form checks are here. Tested in `src/model/injury.test.ts`.
- No contract: injuries are direct database writes under the rules, like the diary (D-076). The rules let only the owner read and write them. A healed injury is final, and the history is written once.

## Status

Built: `InjuriesView` (the list and the report form), `InjuryDetailView` (one injury's history, the update form, and mark as healed), `SeverityBadge` and `SeverityPicker`, the ports with an in-memory implementation and demo data, and the Firebase adapter in `packages/firebase/src/wellbeing/`. Photos on a report or an update go through `@milesstill/media`.

## Structure

```text
src/
  index.ts                 The public API.
  model/                   Pure rules. Also exported as @milesstill/wellbeing/model for server code.
  ports.ts                 InjuryPort and WellbeingPorts.
  WellbeingProvider.tsx    Provides the ports to the views.
  hooks/useLive.ts         A live subscription with loading and error states.
  memory/                  The in-memory ports, the demo data, and the story and test wrappers.
  components/              SeverityBadge and SeverityPicker, each with a story.
  views/Injuries/          The list, and the report form (ReportInjuryForm).
  views/InjuryDetail/      One injury's history, the update form (UpdateInjuryForm), and mark as healed.
```

## May depend on

`shared`, `identity`, `media` and `core`. It must not import `firebase`, `next`, or `@milesstill/firebase`. `pnpm check:boundaries` enforces this.

## Commands

```bash
pnpm test         # unit tests in src/
pnpm typecheck
```

See `docs/development/feature-guide.md` and `docs/high-level-design.md` (sections 9 and 10.9).
