# Notes: composition and the app shell (WP-8)

Working notes from the composition build (branch `wp/compose`). The lead folds these into `docs/high-level-design.md`, `docs/detailed-design.md`, and `docs/features.json`. This file is not a design document.

It covers C-02 (`LogEntryView`), C-03 (the shell: the owner check, the notifications bell, the demo badge), demo mode, and the public pages' ports. C-01 (`CoachAthleteView`) is removed in the single-owner refactor (ADR-026). Views are in `apps/web/src/views/`; routes in `apps/web/app/`.

## What was built

| Piece | Where |
| --- | --- |
| C-01 `CoachAthleteView`, removed in the single-owner refactor (ADR-026) (its tabs were Week, Progress, Runs, Messages, Garmin, and End coaching) | `apps/web/src/views/CoachAthlete/` (`CoachAthleteView.tsx`, `useRoster.ts`, `components/RunDetail.tsx`), route `apps/web/app/app/coach/athlete/page.tsx` (reads `?a=`) |
| C-02 `LogEntryView` (`?w=` runs `LogRunView`; `?l=` runs `ImportedRunView` (its comment thread went with messaging, 37ebaf2); success state after a save) | `apps/web/src/views/LogEntry/LogEntryView.tsx`, route `apps/web/app/app/log/page.tsx` (reads `?w=` and `?l=`) |
| Shell: owner check (`PrivateSiteView` for other accounts), notifications bell, demo badge | `apps/web/src/views/Shell/ShellView.tsx` |
| Account status (replaced by the owner claim, ADR-026) | `packages/identity` (`parseUserStatus`, a `null` status), `packages/firebase/src/statusSubscription.ts` (`subscribeToStatus`, tested), `apps/web/src/auth/AuthProvider.tsx` |
| Relationship end (removed, ADR-026) | `packages/coaching`: `RelationshipPort` (`relationships.end(athleteId)`), memory fake, Firebase adapter over the `endRelationship` callable |
| Demo mode | `apps/web/src/demo/` (`mode.ts`, `accounts.ts`, `ports.ts`, `buildDemoPorts.ts`, `DemoBadge.tsx`) |
| Demo data ids | `packages/garmin` (`DEMO_ATHLETE_ID` is `athlete-alex`), `apps/web/src/demo/accounts.ts` (`athlete-alex`, the owner) |
| Providers | `apps/web/src/data/DataProviders.tsx` (mounts all six domains, including identity, which was not mounted before), `PublicRaceDayProvider.tsx` (new; `PublicCoachingProvider.tsx` is removed with the coaching package), `apps/web/src/AppProviders.tsx` (new) |
| Removed | `apps/web/src/views/Home/HomeView.tsx` (no route used it). `PlaceholderView` stayed for `/app/coach/plans/` and `/app/admin/templates/`, which are both removed (7546891) |

The root layout now renders `AppProviders` (a client component), so the server does not evaluate `@milesstill/core`'s icon set. Without this, every page returned 500 under `next dev` (Phosphor calls `createContext` in the server render).

## Routes and access

No change to `apps/web/src/navigation/routes.ts`. `/app/coach/athlete/` (`coach-athlete`, `?a=`) and `/app/log/` (`?w=`, `?l=`) were already in the registry. The registry has no roles field now (ADR-026), and `/app/coach/athlete/` is removed.

## Data read by the composition

| Path | Read by | Note |
| --- | --- | --- |
| `users/{uid}/status` (removed, ADR-026) | `AuthProvider` (the signed-in user, own uid) | Was read for the account status. The owner claim replaces it. |
| `coachDashboards/{coachId}` (removed, 7546891) | C-01 roster (live, `clients.subscribe`) | The athlete's name came from here. |
| Everything else | The domain views, through their ports | See the domain notes. |

## Demo mode

- **Turn on:** `?demo=owner` (sets the demo for the tab in `sessionStorage`, key `milesstill.demo`). `?demo=off` clears it and turns demo off for that load. `NEXT_PUBLIC_DEMO` in `.env.local` is the fallback. Precedence: URL, then the tab, then the environment.
- **Production:** `demoModeFrom` returns `"off"` when `NODE_ENV` is `production`. The demo ports are loaded through a dynamic import that is not reached there (`loadDemoPorts` returns null first). `apps/web/src/demo/mode.test.ts` checks both.
- **Bundle check:** after `next build`, the messaging, identity, and demo UI strings are absent from `out/_next`. The application's demo module (`buildDemoPorts`) is absent too. The training demo data is still present, see Requested changes 1.
- **Account:** `owner` is Alex Chen (`athlete-alex`). It is the only demo account (`DEMO_ROLES` is `owner`).
- **Leave:** the header badge is a menu with one item, "Turn demo off", a plain link to `/?demo=off`.
- **Sign out in demo:** clears the tab's demo role and goes to `/`. The real sign-in is then shown.
- **Public pages:** `/race/` uses the memory ports in demo mode (`PublicRaceDayProvider`). `/invite/` and `/coaches/` are removed (7546891).
- **Consistency:** `apps/web/src/demo/seeds.test.ts` checks the seeds across packages: the signed-in identity, the one training plan, injuries, the diary photos, logs, notification links, Garmin, and Race Day (one race, ADR-027).

## Assumptions

1. **`accountStatus`, not `status`.** The brief asked for `status` on `AuthProvider`, but `status` already means the sign-in state (`loading`, `signed-out`, `signed-in`). The account status is `accountStatus`, with `accountStatusReady`.
2. **Removed (ADR-026).** The account status and the admin controls that changed it are gone. The owner claim decides access, and `AccountView` does not offer "Become a coach".
3. **Only the owner sees the app (ADR-026).** For any other signed-in account the shell shows `PrivateSiteView` in place of the `/app/` pages, with sign out.
4. **A failed status read is `null`.** That shows the normal shell. The server still enforces every callable and every rule, so a failed read grants nothing.
5. **The shell waits for the owner claim.** `ShellView` shows a loader until the owner claim is known (`ownerReady`), so a non-owner never sees a page flash.
6. **C-01 roster (removed).** The roster came from `coachDashboards`, which is removed with the coach model (7546891).
7. **C-01 tabs are in state**, not in the URL hash. The Runs tab shows 28 days, today included. A run opens its details and comments below the list, with a "Close run" button.
8. **C-01 ending coaching (removed).** The confirm button called `relationships.end(athleteId)`. The coach model, and this action with it, is removed (7546891).
9. **C-02 success state.** `LogRunView` already shows a "Run saved" alert, but it leaves the form in place. C-02 replaces the form with its own success state (the saved date, "Back to this week" to `/app/`, "Log another run" to `/app/log/`). The form is keyed by the planned run, so moving between runs starts a fresh form.
10. **C-02 comments (removed, 37ebaf2).** The comment thread on an existing run went with messaging.
11. **Demo comments (removed, 37ebaf2).** The messaging demo used to put comments on the athlete's latest run.
12. **Demo: Jo Park.** Jo Park's application was demo data for the admin applications view, which is removed (ADR-026).
13. **Demo badge and the dev badge** are never shown together. Demo mode ignores `?visitor=1`. The "Dev: not the owner" badge shows only while that override is on.
14. **`next/dynamic` for `DemoBadge`** with a production guard in its loader. Production never fetches it.
15. **Notification bell** is in the shell header, next to the account menu, and uses `next/link` through `renderLink`.
16. **`PlaceholderView`** was kept for the two routes that used it, both removed (7546891). `HomeView` is removed.

## Rules

Nothing in `database.rules.json` was changed here. The composition needs these, for the rules agent:

1. `users/{uid}/status`: removed with the status model (ADR-026). The owner check is the owner claim, not a database read.
2. `endRelationship` is removed with the coach model (7546891). The `athleteCoach/{athleteId}` entry it removed is gone too (ADR-026).

## Functions

1. **`endRelationship` (removed).** It was needed for C-01's "End coaching", and the coach model it served is removed (ADR-026, 7546891). Its contract in `packages/coaching/src/contracts.ts` goes with the package.
2. **Notification links.** The messaging notes suggested `/app/log/?w={id}` for a run. A run that exists is `?l=<date>_<logId>`. `?w=` is a planned workout. Please use `?l=` for comments on a run.

## Requested changes (other owners)

1. **`packages/training/src/memory/demo.ts` (training owner, not edited here).** `export const demoTraining = demoTrainingSeed(...)` runs at import, and the package index re-exports it, so the production bundle carries the training demo data ("Legs felt fine" is in the output). Add `/* @__PURE__ */` before the call, as `packages/messaging/src/memory/demo.ts` now does. That is enough for the bundler to drop it.
2. **HLD and DLD (lead).** Views table: C-02 built in `apps/web` (C-01 removed); C-03 shell with the owner check and the bell. The owner claim is read through `subscribeToOwner`. Environment: `NEXT_PUBLIC_DEMO` (development only). Demo mode is part of the app's composition (`apps/web/src/demo`).
3. **`docs/features.json`.** FR-004 (end coaching) is removed with the coach model (ADR-026). FR-013 (sign-in and the owner check) is built.
4. **`docs/development/notes/api.md` A8/A5.** Removed with the status model (ADR-026). There is no `null` status to treat as a new account.

## Tests

| Package or app | Before | After | New |
| --- | --- | --- | --- |
| `apps/web` | 22 | 51 | `src/demo/mode.test.ts` (production guard, URL, storage and environment precedence, the dynamic loader), `src/demo/seeds.test.ts` (cross-package consistency), `src/demo/accounts.test.ts` |
| `packages/identity` | 52 | 55 | `parseUserStatus`, a `null` status, labels for a new account |
| `packages/coaching` (removed, 7546891) | 58 | 60 | `relationships.end` in the memory fake (live roster update, refuses a non-roster athlete) |
| `packages/messaging` | 45 | 46 | demo log argument (comment key and `?l=` link) |
| `packages/firebase` | 100 | 104 | `statusSubscription.test.ts` (path, values, null for a missing or unknown value, null on a read error, unsubscribe); the identity mapping tests now expect `null` |
| `packages/garmin` | 95 | 95 | Demo id renamed to `athlete-alex` in the existing tests |

## Verification

| Check | Result |
| --- | --- |
| `pnpm typecheck --force` | pass (12 tasks, no cache) |
| `pnpm -r test` | pass (all packages) |
| `node scripts/check-boundaries.mjs` | pass (9 packages) |
| `pnpm --filter @milesstill/storybook build-storybook` | pass. New story `Identity/Views/Account`: New Account |
| `pnpm --filter @milesstill/web build` | pass. 23 routes prerendered |
| `next dev --port 3200`, curl | all 23 routes return 200, including `/app/?demo=athlete` and `/app/coach/athlete/?a=athlete-alex&demo=coach` (the second is removed, 7546891, and `?demo=athlete` is now `?demo=owner`). The dev log has no errors after the layout fix |

Not run: a browser walk-through of demo mode. The server renders every route, but the client flows (the demo sign-in, the tabs, the confirm button, the bell) have not been clicked through.

_Folded into `docs/high-level-design.md` (v0.13) and `docs/detailed-design.md` (v0.4) on 2026-12-20._
