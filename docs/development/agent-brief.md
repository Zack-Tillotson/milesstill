# Brief for a domain build

The common instructions for anyone (a person or an agent) building one domain package end to end. The package-specific scope comes from `docs/development/views-plan.md`. The conventions are in `docs/development/feature-guide.md`. This file adds the working rules for building in parallel.

The app has one owner (ADR-026). Only the owner's account uses it. There are no coach, admin, applicant or invited-athlete roles. The owner's account holds the `owner` custom claim, which `pnpm --filter @milesstill/functions grant-owner -- <email>` sets. Race followers are the only other people, and they read a race through its link (`/race/?t=`).

## Work in your own worktree

Each build has its own git worktree and branch, for example `../milesstill-wt/training` on `wp/training`. Work only there. Run every command with the worktree as the working directory. Commit on your branch when you are done, and do not touch `main` or another worktree. The lead merges branches.

## Read first

1. `README.md` and `docs/development/feature-guide.md`.
2. `docs/development/views-plan.md`: your work package, the views, their routes, requirements, and ports.
3. The current data model and access: `packages/firebase/src/paths.ts`, `database.rules.json`, `apps/functions/src/policy.ts`, and the callable contracts in `packages/<domain>/src/contracts.ts`. The records are in `packages/<domain>/src/model/records.ts`. `docs/development/notes/api.md` describes the build before the single-owner refactor (ADR-026), so do not take its model as current.
4. `docs/high-level-design.md` sections 7 to 10 and the ADRs you touch; `docs/prd.md` for the requirements you build.
5. `.claude/rules/` (all of it), especially `shared-components-have-stories.md` and the view pattern.
6. `packages/core/src/index.ts`: the shared UI. Use it. Do not rebuild a button, empty state, loading state, confirm button, copy-link field, distance field and so on.

## What you build, per domain package

| File | What |
| --- | --- |
| `src/ports.ts` | The interfaces your views need, and an `XPorts` type that groups them. Reads that may change over time offer `subscribe(...)` returning an unsubscribe function. Every read of a person's data takes the athlete id (or user id) explicitly. |
| `src/memory/` | `createMemoryXPorts(seed?)` and `demoX` seed data. In-memory, synchronous behind promises. Used by stories, tests, and the app's demo mode. |
| `src/XProvider.tsx` | `XProvider({ ports, children })`, and `useXPorts()`. |
| `src/model/` | Pure rules and validation with tests. Extend, but do not break, the records and contracts already in the package. List every change in your notes. |
| `src/views/<Name>/<Name>View.tsx` | The views. Components and hooks inside the view folder. Props for links and ids; no `next/*`. |
| `*.stories.tsx` | One story per view with in-memory ports, plus a story for each state that matters (empty, loading, error). Title `<Package display name>/Views/<Name>`. A shared component also gets `<Package>/Components/<Name>`. |
| `packages/firebase/src/<domain>/` | `createXPorts(deps: DataDeps): XPorts`: the real database implementation. Use the path builders in `paths.ts` and `callFunction`/the typed callable wrappers. Add tests with a fake database where the logic is not trivial. |
| `database.rules.json` + `packages/firebase/rules/<domain>.rules.test.ts` | The rules your data needs, and tests for each role (the owner, another signed-in account, anonymous). Run `pnpm test:rules`. |
| `apps/web/app/.../page.tsx` | Replace the placeholder with your view, for the routes you own. Query parameters are read in the route file (client, in `Suspense`). Delete any app-level view file you moved into your package. |
| `docs/development/notes/<package>.md` | Your notes: what you built, the data it reads and writes, rules added, functions called, every assumption, and anything you want the lead to fold into the HLD or DLD. Do not edit the HLD or DLD yourself. |

## Do not touch

- `apps/web/src/navigation/routes.ts`, `apps/web/src/data/DataProviders.tsx` (the lead mounts providers; put the line you need in your notes under "Wiring"), the shell (`ShellView`, `AuthProvider`), `packages/core`, `packages/shared`, `database.rules.json` and `packages/firebase/rules/` (the rules agent owns them; list what you need in your notes), `apps/functions` (the functions agent owns them; list the behavior you need), `packages/*/src/contracts.ts` and `packages/*/src/model/records.ts` (extend in your package only if essential; say so in your notes), `scripts/`, or another domain's package. If you need a change there, put it in your notes under "Requested changes".
- Dependencies. Do not add any (`pnpm add`). Use Mantine, React and the packages already installed.

## Pure props for views

A view takes its data and callbacks as props, or reads ports from its own provider. It never reads the app's auth state directly. The app passes `useAuth()` values into the route file.

## Make assumptions and keep moving

Do not stop to ask. When the requirement leaves a choice open, pick the simplest option that fits the PRD and the brand, build it, and write the assumption in your notes. Prefer behavior that can be tested without a backend: every view must work against the in-memory ports.

## Product and brand notes

- The product says "athlete", never "trainer". Distance running only: marathon and ultramarathon. Distances are stored in meters and shown in km by default.
- Voice: steady, practical, unfussy. Plain sentences, no exclamation marks, no hype. There is no coach's note panel. The race's notes are the owner's own, and followers see them only when the owner shares them.
- Phone first. Athletes log from a phone right after a run (NFR-006). Target 360px width.
- Accessible (NFR-002): labels, keyboard use, visible focus, status never by color alone.
- Every list and detail view has an empty state, a loading state, and an error state.
- Use `Num` for numbers so figures align.
- Demo data is the owner, Alex Chen (`athlete-alex`), opened with `?demo=owner`. The dev switch `?visitor=1` shows the private-site page instead, which is how a signed-in account that is not the owner sees the app.
- Features that exist: the week and the plan (Training, Plan), the diary (how a day felt, a written note, photos and injuries), runs and strength sessions logged by hand or imported from Garmin, the race and its follower link (check-ins and comments), and the account page, with its agent keys (D-124).
- Routes, from `apps/web/src/navigation/routes.ts`. Public: `/`, `/why-miles-still/`, `/sign-in/` and `/race/?t=`. Signed in, owner only: `/app/` (Training), `/app/plan/`, `/app/diary/`, `/app/log/?w=&l=`, `/app/strength/?d=&s=`, `/app/race-day/`, `/app/garmin/` and `/app/account/`.

## Done means

Run all of these in your worktree and fix what fails:

1. `pnpm typecheck`
2. `pnpm -r test`
3. `pnpm test:rules` (needs Java 21+, already set up on this machine)
4. `node scripts/check-boundaries.mjs`
5. `pnpm --filter @milesstill/storybook build-storybook`, then confirm your story titles in `apps/storybook/storybook-static/index.json`.
6. Do not run `next build` or `pnpm build:hosting` (they share output folders). The lead runs them.

Then commit on your branch with a clear message and the trailer `Co-Authored-By: Claude Code <noreply@anthropic.com>`.

## Report

A short message: what you built (views and routes), test counts, rules added, functions called, assumptions that matter, and requested changes for the lead.
