# @milesstill/storybook

Storybook 11 with the Vite builder. It runs and builds the stories written beside the components in `packages/*`. It adds no stories of its own.

## Structure

```text
.storybook/
  main.ts               Finds stories in packages/*/src, adds the accessibility addon, sets the base path.
  preview.tsx           Wraps every story in the app's theme, adds the light and dark toolbar, sets the sort order, and makes an accessibility failure an error.
```

## Commands

```bash
pnpm dev               # http://localhost:6006
pnpm build-storybook   # static build to storybook-static/
```

In the hosted build Storybook is served under `/brand/`. The base path comes from `STORYBOOK_BASE`, which `pnpm build:hosting` sets. Local runs use `/`.

Every story's title starts with its package's display name. The groups that exist now:

| Group | What it holds |
| --- | --- |
| `Core/Foundation`, `Core/Iconography`, `Core/Showcase` | The brand overview, the icon set, and the component library page. |
| `Core/Components/<Name>` | Each shared component in `packages/core`, for example `Core/Components/TrainingNote`. |
| `Identity/Views/…` | The sign-in, account, agent access and private-site views. |
| `Training/Components/…`, `Training/Views/…` | Training's components and views. |
| `Messaging/Views/Notifications` | The notifications bell. |
| `Media/Components/…` | The photo picker and the photo gallery. |
| `Wellbeing/Components/…`, `Wellbeing/Views/…` | The severity badge and picker, and the injury views. |
| `Garmin/Views/…` | The Garmin views. |
| `Race Day/Views/…` | The race editor and the follower page. |

The sort order in `preview.tsx` lists the top-level folders: Core first, then the domain packages in dependency order. The rule is `.claude/rules/shared-components-have-stories.md`. Design references: `docs/brand/` and `docs/high-level-design.md` section 6 (NFR-007).
