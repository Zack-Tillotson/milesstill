# Notes: composition and the app shell (WP-8)

Working notes from the composition build (branch `wp/compose`). The lead folds these into `docs/high-level-design.md`, `docs/detailed-design.md`, and `docs/features.json`. This file is not a design document.

It covers C-01 (`CoachAthleteView`), C-02 (`LogEntryView`), C-03 (the shell: account status, the notifications bell, the demo badge), demo mode, and the public pages' ports. Views are in `apps/web/src/views/`; routes in `apps/web/app/`.

## What was built

| Piece | Where |
| --- | --- |
| C-01 `CoachAthleteView` (tabs: Week, Progress, Runs, Messages, Garmin; End coaching) | `apps/web/src/views/CoachAthlete/` (`CoachAthleteView.tsx`, `useRoster.ts`, `components/RunDetail.tsx`), route `apps/web/app/app/coach/athlete/page.tsx` (reads `?a=`) |
| C-02 `LogEntryView` (`?w=` runs `LogRunView`; `?l=` runs `ImportedRunView` and `CommentThreadView`; success state after a save) | `apps/web/src/views/LogEntry/LogEntryView.tsx`, route `apps/web/app/app/log/page.tsx` (reads `?w=` and `?l=`) |
| Shell: account status gate, notifications bell, demo badge | `apps/web/src/views/Shell/ShellView.tsx` |
| Account status | `packages/identity` (`parseUserStatus`, a `null` status), `packages/firebase/src/statusSubscription.ts` (`subscribeToStatus`, tested), `apps/web/src/auth/AuthProvider.tsx` |
| Relationship end | `packages/coaching`: `RelationshipPort` (`relationships.end(athleteId)`), memory fake, Firebase adapter over the `endRelationship` callable |
| Demo mode | `apps/web/src/demo/` (`mode.ts`, `accounts.ts`, `ports.ts`, `buildDemoPorts.ts`, `DemoBadge.tsx`) |
| Demo data ids | `packages/identity` (`coach-sam`, `athlete-alex`, `athlete-jo`), `packages/garmin` (`DEMO_ATHLETE_ID` is `athlete-alex`), `packages/messaging` (`coach-sam`, `athlete-alex`) |
| Providers | `apps/web/src/data/DataProviders.tsx` (mounts all six domains, including identity, which was not mounted before), `PublicCoachingProvider.tsx`, `PublicRaceDayProvider.tsx` (new), `apps/web/src/AppProviders.tsx` (new) |
| Removed | `apps/web/src/views/Home/HomeView.tsx` (no route used it). `PlaceholderView` stays for `/app/coach/plans/` and `/app/admin/templates/` |

The root layout now renders `AppProviders` (a client component), so the server does not evaluate `@milesstill/core`'s icon set. Without this, every page returned 500 under `next dev` (Phosphor calls `createContext` in the server render).

## Routes and access

No change to `apps/web/src/navigation/routes.ts`. `/app/coach/athlete/` (`coach-athlete`, `?a=`) and `/app/log/` (`?w=`, `?l=`) were already in the registry with the right roles.

## Data read by the composition

| Path | Read by | Note |
| --- | --- | --- |
| `users/{uid}/status` | `AuthProvider` (the signed-in user, own uid) | New. The owner must be able to read it (see Rules). |
| `coachDashboards/{coachId}` | C-01 roster (live, `clients.subscribe`) | The athlete's name comes from here. |
| Everything else | The domain views, through their ports | See the domain notes. |

## Demo mode

- **Turn on:** `?demo=athlete`, `?demo=coach`, `?demo=admin` (sets the role for the tab in `sessionStorage`, key `milesstill.demo`). `?demo=off` clears it and turns demo off for that load. `NEXT_PUBLIC_DEMO` in `.env.local` is the fallback. Precedence: URL, then the tab, then the environment.
- **Production:** `demoModeFrom` returns `"off"` when `NODE_ENV` is `production`. The demo ports are loaded through a dynamic import that is not reached there (`loadDemoPorts` returns null first). `apps/web/src/demo/mode.test.ts` checks both.
- **Bundle check:** after `next build`, the messaging, identity, and demo UI strings are absent from `out/_next`. The application's demo module (`buildDemoPorts`) is absent too. The training demo data is still present, see Requested changes 1.
- **Accounts:** `athlete` is Alex Chen (`athlete-alex`, role athlete). `coach` is Sam Rivera (`coach-sam`, role coach). `admin` is Sam Rivera with coach and admin. Sam's identity record follows the demo role.
- **Switch:** the header badge is a menu. Its items are plain links, so the page loads again and the new role is read from the URL. "Turn demo off" goes to `/?demo=off`.
- **Sign out in demo:** clears the tab's demo role and goes to `/`. The real sign-in is then shown.
- **Public pages:** `/invite/`, `/coaches/` and `/race/` use the memory ports in demo mode (`PublicCoachingProvider`, `PublicRaceDayProvider`).
- **Consistency:** `apps/web/src/demo/seeds.test.ts` checks the seeds across packages: the roster, identity users, training plans and logs, drafts, conversations and coaches, comments on real logs, notification links, Garmin, and Race Day.

## Assumptions

1. **`accountStatus`, not `status`.** The brief asked for `status` on `AuthProvider`, but `status` already means the sign-in state (`loading`, `signed-out`, `signed-in`). The account status is `accountStatus`, with `accountStatusReady`.
2. **A missing status is a new account (`null`), not pending.** Identity's `UserSummary.status` is `UserStatus | null`. `AccountView` shows "New account" with the neutral tone, and still offers "Become a coach". An admin cannot change the status of a `null` or pending account (`canSetUserStatus`). `pending` still means an application is waiting.
3. **Only `pending` and `suspended` replace the app.** A new account gets the normal shell, which has only the account area and "Become a coach". The header keeps the account menu with Sign out. The bell and the Account item are hidden there.
4. **A failed status read is `null`.** That shows the normal shell. The server still enforces every callable and every rule, so a failed read grants nothing.
5. **The shell waits for the status.** `ShellView` shows a loader until roles and the account status are both known, so a suspended user never sees a page flash.
6. **C-01 roster.** The athlete's name and the "is this athlete on my roster" check come from `coachDashboards`. An athlete who was just accepted has no summary until the summary writer runs. They show as "not on your roster" until then.
7. **C-01 tabs are in state**, not in the URL hash. The Runs tab shows 28 days, today included. A run opens its details and comments below the list, with a "Close run" button.
8. **C-01 ending coaching.** The confirm button calls `relationships.end(athleteId)`. On success the route goes to `/app/coach/`. On failure the error shows and the button is available again. Nothing is changed in the UI until the callable succeeds.
9. **C-02 success state.** `LogRunView` already shows a "Run saved" alert, but it leaves the form in place. C-02 replaces the form with its own success state (the saved date, "Back to this week" to `/app/`, "Log another run" to `/app/log/`). The form is keyed by the planned run, so moving between runs starts a fresh form.
10. **C-02 comments** appear only on an existing run (`?l=`). A run just saved has no comment thread on this page.
11. **Demo comments** sit on the athlete's latest run, and the comment notification links to it with `/app/log/?l=<date>_<logId>`. The messaging demo takes that run as an argument (`buildDemoMessaging(now, log)`).
12. **Demo: Jo Park** is a coach's athlete with no messages. The identity seed keeps Jo as pending with an open application. The admin applications page therefore shows one application.
13. **Demo badge and the dev roles badge** are never shown together. Demo mode ignores `?roles=`.
14. **`next/dynamic` for `DemoBadge`** with a production guard in its loader. Production never fetches it.
15. **Notification bell** is in the shell header, next to the account menu, and uses `next/link` through `renderLink`.
16. **`PlaceholderView`** is kept for the two routes that still use it. `HomeView` is removed.

## Rules

Nothing in `database.rules.json` was changed here. The composition needs these, for the rules agent:

1. `users/{uid}/status`: the owner may read it (`auth.uid === $uid`). Without this, `AuthProvider` reads `null`, so a suspended account sees the normal shell. The callables still refuse it, but the account status page would not show.
2. `endRelationship` must end the coach's access to the athlete's data. Messaging rules check `athleteCoach/{athleteId}`, so the function removes that entry. Plans, logs and comments follow the same check.

## Functions

1. **`endRelationship` (coach only) is required** for C-01's "End coaching". The contract exists (`packages/coaching/src/contracts.ts`). It must: refuse a caller who is not the athlete's coach; set `relationships/{coachId}/{athleteId}` to `ended` with `endedAt`; remove `athleteCoach/{athleteId}`; remove `coachDashboards/{coachId}/{athleteId}`; and return `{ status: "ended", endedAt }`.
2. **Notification links.** The messaging notes suggested `/app/log/?w={id}` for a run. A run that exists is `?l=<date>_<logId>`. `?w=` is a planned workout. Please use `?l=` for comments on a run.

## Requested changes (other owners)

1. **`packages/training/src/memory/demo.ts` (training owner, not edited here; the coach plans agent is in that package).** `export const demoTraining = demoTrainingSeed(...)` runs at import, and the package index re-exports it, so the production bundle carries the training demo data ("Legs felt fine" is in the output). Add `/* @__PURE__ */` before the call, as `packages/messaging/src/memory/demo.ts` now does. That is enough for the bundler to drop it.
2. **HLD and DLD (lead).** Views table: C-01 and C-02 built in `apps/web`; C-03 shell with the account status gate and the bell. Ports: `CoachingPorts.relationships` (`end`); the account status is read through `subscribeToStatus` (`users/{uid}/status`). Environment: `NEXT_PUBLIC_DEMO` (development only). Demo mode is part of the app's composition (`apps/web/src/demo`).
3. **`docs/features.json`.** FR-004 (end coaching) is built pending the function. FR-013 (sign-in, account status) is built.
4. **`docs/development/notes/api.md` A8/A5.** The app now treats a missing status as a new account (`null`). The functions must still refuse role callables for it, as A8 says.

## Tests

| Package or app | Before | After | New |
| --- | --- | --- | --- |
| `apps/web` | 22 | 51 | `src/demo/mode.test.ts` (production guard, URL, storage and environment precedence, the dynamic loader), `src/demo/seeds.test.ts` (cross-package consistency), `src/demo/accounts.test.ts` |
| `packages/identity` | 52 | 55 | `parseUserStatus`, a `null` status, labels for a new account |
| `packages/coaching` | 58 | 60 | `relationships.end` in the memory fake (live roster update, refuses a non-roster athlete) |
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
| `next dev --port 3200`, curl | all 23 routes return 200, including `/app/?demo=athlete` and `/app/coach/athlete/?a=athlete-alex&demo=coach`. The dev log has no errors after the layout fix |

Not run: a browser walk-through of demo mode. The server renders every route, but the client flows (the demo sign-in, the tabs, the confirm button, the bell) have not been clicked through.

_Folded into `docs/high-level-design.md` (v0.13) and `docs/detailed-design.md` (v0.4) on 2026-12-20._
