# @milesstill/shared

The small kernel that every domain package imports. Identifiers and calendar-date keys. Pure TypeScript, with no React, no Firebase, and no UI.

## Structure

```text
src/
  index.ts        The public API: the UserId type, the date-key helpers, and the callable contract types.
  ids.ts          UserId, a Firebase Auth uid.
  dateKey.ts      DateKey, an ISO calendar date ("2026-12-20"): validation (`isDateKey`), formatting (`dateKeyOf`), and day arithmetic (`addDays`).
  dateKey.test.ts
  callables.ts    CallableContract and CallableSpec: the shape every domain's callable contract follows.
```

## Rules for this package

- A type or helper belongs here only when two or more domains need it and no one domain owns it. If one domain owns the concept, it goes in that domain.
- It depends on nothing in the workspace.

## Commands

```bash
pnpm --filter @milesstill/shared test       # unit tests (vitest)
pnpm --filter @milesstill/shared typecheck  # TypeScript
```

Design references: `docs/high-level-design.md` section 9.1 (calendar data is keyed by ISO date) and section 5 (package layout).
