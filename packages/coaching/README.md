# @milesstill/coaching

The coach's business: profile, invitations, the coach-athlete relationship, and the athlete list.

## Owns

The invitation rules (one day, single use, revocable), the one-coach-per-athlete rule, the relationship record, and the question every other domain asks: may this coach see this athlete?

## Requirements

Coach profile and pricing display (FR-003), invitations and client management (FR-004), monitoring client progress (FR-006).

## Routes

`/app/coach/`, `/app/coach/invitations/`, `/app/coach/profile/`, `/invite/`, `/coaches/`. The client detail page `/app/coach/athlete/` is composed in the app from views in this and other packages. The route registry is `apps/web/src/navigation/routes.ts`; the pages are one-line files in `apps/web/app/`.

## Records and contracts

- `src/model/records.ts`: the coach profile, invitation, relationship, and client summary records, and the invitation rules (expiry, accept, revoke). Tested in `src/model/records.test.ts`.
- `src/contracts.ts`: the callables for invitations (`createInvitation`, `revokeInvitation`, `getInvitationPreview`, `acceptInvitation`). `apps/functions` implements them; `packages/firebase/src/callables.ts` calls them.

## Status

Built: the five coaching views (V-07 to V-11) with their ports, in-memory implementations, Firebase adapter (`packages/firebase/src/coaching/`), and stories under `Coaching/Views/`. `relationships.end(athleteId)` (the `endRelationship` callable, FR-004) is used by the coach's athlete page (C-01). The athlete-list rules (`needsAttention`), invitation helpers, and profile validation are in `src/model/`, with tests.

Open: ending a relationship (needs a callable), and the list query on `invitations` needs the rule in `docs/development/notes/coaching.md`.

## Structure

```text
src/
  index.ts                      The public API.
  ports.ts                      The interfaces (InvitationPort, ClientSummaryPort, CoachProfilePort, RelationshipPort, CoachingPorts).
  CoachingProvider.tsx          CoachingProvider and useCoachingPorts.
  memory/                       createMemoryCoachingPorts, demoCoaching, and PortsFrame for stories.
  model/                        Records and pure rules (records.ts), athlete list, invitations, profile editing, parsers.
  views/<Name>/<Name>View.tsx   The views. Each has a .stories.tsx beside it.
```

Views take links and ids as props and read data through a port from context. They do not import `next/link` or `firebase`.

## May depend on

`shared`, `identity` and `core`. It must not import `firebase`, `next`, or `@milesstill/firebase`. `pnpm check:boundaries` enforces this.

## Commands

```bash
pnpm test         # unit tests in src/
pnpm typecheck
```

Design references: High-level design section 10.1 (invitations, FR-004, ADR-015) and section 9.1 (`invitations`, `relationships`).

How to build a feature here: `docs/development/feature-guide.md`.
