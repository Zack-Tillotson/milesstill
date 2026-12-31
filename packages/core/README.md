# @milesstill/core

The brand and the shared UI. Mantine theme, brand tokens, the icon set, formatters, and the components every feature uses. It contains no business logic and depends on no other workspace package.

## Structure

```text
src/
  index.ts              The public API.
  theme.ts, Provider.tsx  The Mantine theme, and MilesStillProvider, the provider that wraps the app and the stories.
  units.ts              Distance units and their conversions, with no components. Server code imports it as `@milesstill/core/units`.
  ink.ts                The outline button style for ink surfaces.
  brand/                The logo data: the wordmark and the app icon.
  tokens.ts             Brand tokens. Source of truth is docs/brand/tokens.json; tokens.test.ts fails if the two drift.
  icons/                The icon map (`icons`) and `brandIcon`. Every icon in the product is imported from here.
  components/           Shared components, one folder each (see Components below).
  utils/                Formatters, distance and duration conversions, and `roving.ts`, the arrow-key helper for a radio group.
  showcase/             The component library page (story `Core/Showcase`), sorted by importance.
  Foundations.stories.tsx, icons/*.stories.tsx, components/*/*.stories.tsx   Storybook stories, titled `Core/…`.
```

## Components

- `PageHeader`: page title (h1), optional back link above it, and actions that wrap under the title on phones.
- `EmptyState`: centered message for a list or page with nothing in it, with one action.
- `LoadingState`: a status line with a spinner and a visible label.
- `ErrorState`: an error alert with an optional retry button.
- `ConfirmButton`: a two-press button for actions that cannot be undone. Escape or blur cancels the first press.
- `CopyLinkField`: a read-only field with a copy button.
- `DistanceField`: a distance input. Stores meters, shows km or mi.
- `DurationField`: a time input (`h:mm:ss`, `m:ss`). Stores seconds.
- `FeelingScale`: how the run felt, 1 to 10, as a radio group.
- `HeartRateZonePicker`: heart rate zones Z1 to Z5, as a radio group with names.
- `WeekStrip`: the days of a week with each day's status. Days can be selectable.
- `StatusBadge`: a label in one of the four status colors, or neutral, with an icon.
- `NotificationBell`: the bell with an unread count, opening a menu of notifications.
- `TrainingNote`: a note set apart from the runner's own log, with an optional context line, such as a week.
- `Num`: a number with tabular figures.
- `ProductFrame`: a screen of the app, framed like a window, with a title bar and a caption. It shows sample content.
- `Wordmark`: the Miles Still wordmark, in its light, ink and mono variants, or `auto`, which follows the colour scheme.
- `BrandMark`: the app's square mark, in ink or in white.
- `HeroScene`: the brand hero as line art, for the top of the front page.

## Rules for this package

- Components here are generic. A component that knows a domain concept (a plan, a log) belongs in that domain package.
- Every shared component gets a story beside it, titled `Core/Components/<Name>`. `pnpm check:boundaries` fails if one is missing. See `.claude/rules/shared-components-have-stories.md`.
- Numbers use `Num`, which sets tabular figures. Manrope's default digits are proportional.

## May depend on

Nothing in the workspace. The package has no business logic, and it imports no Firebase or Next.js code.

## Commands

```bash
pnpm --filter @milesstill/core test       # unit tests (vitest)
pnpm --filter @milesstill/core typecheck  # TypeScript
```

Design references: `docs/brand/identity.md`, `docs/brand/decisions.md` (D-019 to D-071), `docs/high-level-design.md` section 4 (technology choices) and section 5 (package rule).
