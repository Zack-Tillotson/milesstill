# @milesstill/wellbeing

Injuries: an athlete reports one, updates it as it gets better or worse, and closes it when it has healed. Their coach reads them.

## Owns

What an injury is, its three severities, its history, the rules for building and checking it, and the views that report, update and list injuries.

## Requirements

Report and track injuries (FR-021), with photos (FR-022). Decision D-116 in `docs/brand/decisions.md`.

## Routes

None of its own. The athlete's views are mounted on the Check-in page (`/app/check-in/`, composition C-05), and the coach's on the Health tab of the athlete page (C-01). The route registry is `apps/web/src/navigation/routes.ts`.

## Records and contracts

- `src/model/records.ts`: `Injury` (title, severity, status, start day, trend, healed time) and `InjuryUpdate` (kind, severity, note, photos). The three severities are `noticed` (monitoring it), `managing` (annoying, and being managed) and `needs-attention` (severe).
- `src/model/injury.ts`: the pure rules. Reporting, updating and healing build the records and the injury's new state, the memory port and the database adapter both use them, and the form checks are here. Tested in `src/model/injury.test.ts`.
- No contract: injuries are direct database writes under the rules, like messages (D-076). A healed injury is final, and the history is written once.

## Status

Built: `InjuriesView`, `InjuryDetailView`, `SeverityBadge` and `SeverityPicker`, the ports with an in-memory implementation and demo data, and the Firebase adapter in `packages/firebase/src/wellbeing/`. The coach's roster flag, the notifications and the summary are in `apps/functions`.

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
  views/Injuries/          The list, and the report form.
  views/InjuryDetail/      One injury's history, the update form, and mark as healed.
```

See `docs/development/feature-guide.md` and `docs/high-level-design.md` (sections 9 and 10.9).
