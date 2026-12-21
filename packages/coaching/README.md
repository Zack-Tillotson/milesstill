# @milestill/coaching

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

`shared`, `identity` and `core`. It must not import `firebase`, `next`, or `@milestill/firebase`. `pnpm check:boundaries` enforces this.

## Commands

```bash
pnpm test         # unit tests in src/
pnpm typecheck
```

Design references: High-level design section 10.1 (invitations, FR-004, ADR-015) and section 9.1 (`invitations`, `relationships`).

How to build a feature here: `docs/development/feature-guide.md`.
