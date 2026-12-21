# @milestill/storybook

Storybook 11 with the Vite builder. It runs and builds the stories written beside the components in `packages/*`. It adds no stories of its own.

## Structure

```text
.storybook/
  main.ts               Finds stories in packages/*/src, adds the accessibility addon, sets the base path.
  preview.tsx           Wraps every story in the Mantine provider, adds the light and dark toolbar, sets the sort order.
```

## Commands

```bash
pnpm dev               # http://localhost:6006
pnpm build-storybook   # static build to storybook-static/
```

In the hosted build Storybook is served under `/brand/`. The base path comes from `STORYBOOK_BASE`, which `pnpm build:hosting` sets. Local runs use `/`.

Stories in `packages/core` are grouped under `Brand`. Stories in a domain package go under that package's own title, which the sort order in `preview.tsx` must include when the first one is added. Design references: `docs/brand/` and `docs/high-level-design.md` section 6 (NFR-007).
