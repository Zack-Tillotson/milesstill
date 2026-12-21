# @milestill/core

The brand and the shared UI. Mantine theme, brand tokens, the icon set, formatters, and the components every feature uses. It contains no business logic and depends on no other workspace package.

## Structure

```text
src/
  index.ts              The public API.
  theme.ts, Provider.tsx  The Mantine theme and the provider that wraps the app and stories.
  tokens.ts             Brand tokens. Source of truth is docs/brand/tokens.json; tokens.test.ts fails if the two drift.
  icons/                The icon map (`icons`). Every icon in the product is imported from here.
  components/           Shared components, one folder each: CoachNote, Num.
  utils/                Formatters (distance, duration).
  showcase/             The component library page (story `Core/Showcase`), sorted by importance.
  Foundations.stories.tsx, icons/*.stories.tsx, components/*/*.stories.tsx   Storybook stories, titled `Core/…`.
```

## Rules for this package

- Components here are generic. A component that knows a domain concept (a plan, a log) belongs in that domain package.
- Every shared component gets a story beside it, titled `Core/Components/<Name>`. `pnpm check:boundaries` fails if one is missing. See `.claude/rules/shared-components-have-stories.md`.
- Numbers use `Num`, which sets tabular figures. Manrope's default digits are proportional.

Design references: `docs/brand/identity.md`, `docs/brand/decisions.md` (D-019 to D-071), `docs/high-level-design.md` section 4 (technology choices) and section 5 (package rule).
