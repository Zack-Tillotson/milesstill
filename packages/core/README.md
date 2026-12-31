# @milesstill/core

The brand and the shared UI. Mantine theme, brand tokens, the icon set, formatters, and the components every feature uses. It contains no business logic and depends on no other workspace package.

## Structure

```text
src/
  index.ts              The public API.
  theme.ts, Provider.tsx  The Mantine theme and the provider that wraps the app and stories.
  tokens.ts             Brand tokens. Source of truth is docs/brand/tokens.json; tokens.test.ts fails if the two drift.
  icons/                The icon map (`icons`). Every icon in the product is imported from here.
  components/           Shared components, one folder each (see Components below).
  utils/                Formatters (distance, duration), input conversions (distance, duration), and keyboard helpers.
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
- `TrainingNote`, `Num`: see their stories.

## Rules for this package

- Components here are generic. A component that knows a domain concept (a plan, a log) belongs in that domain package.
- Every shared component gets a story beside it, titled `Core/Components/<Name>`. `pnpm check:boundaries` fails if one is missing. See `.claude/rules/shared-components-have-stories.md`.
- Numbers use `Num`, which sets tabular figures. Manrope's default digits are proportional.

Design references: `docs/brand/identity.md`, `docs/brand/decisions.md` (D-019 to D-071), `docs/high-level-design.md` section 4 (technology choices) and section 5 (package rule).
