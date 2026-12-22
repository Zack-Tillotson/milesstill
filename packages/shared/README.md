# @milesstill/shared

The small kernel that every domain package imports. Identifiers and calendar-date keys. Pure TypeScript, with no React, no Firebase, and no UI.

## Structure

```text
src/
  index.ts        The public API.
  ids.ts          Id types.
  dateKey.ts      ISO calendar dates ("2026-12-20"): validation, formatting, day arithmetic.
  dateKey.test.ts
```

## Rules for this package

- A type or helper belongs here only when two or more domains need it and no one domain owns it. If one domain owns the concept, it goes in that domain.
- It depends on nothing in the workspace.

Design references: `docs/high-level-design.md` section 9.1 (calendar data is keyed by ISO date) and section 5 (package layout).
