---

paths:
- "**/packages/**/*.tsx"

---

> **Enforcement: Recommended** - Exceptions are acceptable with good reason.

Every important or frequently shared UI component (a "dumb" component: it takes props and renders, with no data fetching, no routing and no business rules) has a Storybook story. The story lives beside the component, in the same folder.

## The rule

1. **Which components.** A component needs a story when a view in another folder uses it, or when it is part of the design system (anything in `packages/core/src/components/`). A component used only once inside one view does not need one.
2. **Where.** The story file sits next to the component: `Name.tsx` and `Name.stories.tsx`, in the same folder. `pnpm check:boundaries` fails if a component folder has no story.
3. **Title.** The story's `title` starts with the display name of the package that contains the component, then the group, then the component. The package folder is the top level in Storybook, so a reader can tell where a component belongs.

   | Package | Display name (first segment of the title) |
   | --- | --- |
   | `@milesstill/core` | `Core` |
   | `@milesstill/identity` | `Identity` |
   | `@milesstill/training` | `Training` |
   | `@milesstill/messaging` | `Messaging` |
   | `@milesstill/media` | `Media` |
   | `@milesstill/wellbeing` | `Wellbeing` |
   | `@milesstill/garmin` | `Garmin` |
   | `@milesstill/race-day` | `Race Day` |

   Examples: `Core/Components/TrainingNote`, `Core/Foundation` (story `Overview`), `Training/Components/RaceCountdown`.

4. **What a story shows.** At least a default state. A component with states (empty, loading, error, status colors, light and dark) shows each state as its own named story.
5. **Accessibility.** Stories run the accessibility addon with `a11y: { test: "error" }` (see `apps/storybook/.storybook/preview.tsx`). A story that fails an accessibility check is a bug in the component.

## Why

Storybook is the component library and the brand's demonstration (NFR-007). A component with a story can be reviewed on its own, in light and dark, without running the app. The package folders make the library readable as the product grows: the training views and the core components sit in one tree, grouped by the package that owns them.

## Related

- `docs/brand/decisions.md` (D-074): the folder and title decision.
- `packages/core/README.md`, `apps/storybook/README.md`: where the stories live and how the sort order is set.
- `.claude/rules/este-web-react-nextjs/name-component-files-in-pascal-case.md`: component file names.
