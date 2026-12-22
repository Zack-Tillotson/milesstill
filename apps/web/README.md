# @milesstill/web

The Next.js app, built as a static export (`output: "export"`) for Firebase Hosting. This folder routes and composes. The business logic and the screens live in the packages. The app owns the shell, the wiring of every domain's ports, the demo mode, and the few views that combine domains.

## Structure

```text
app/                    Routes (the App Router). Each page.tsx is a short file that reads query parameters and renders a view.
  layout.tsx            Root layout: Mantine, fonts, AuthProvider, DataProviders.
  page.tsx              `/`, the public landing page.
  sign-in/              `/sign-in/`
  invite/, race/, coaches/   Public pages reached by link. They mount their own ports (see data/).
  app/                  Everything signed in, under `/app/`.
    layout.tsx          Wraps every /app page in the signed-in shell.
    page.tsx, log/, progress/, ...   One folder per route in the registry.
    coach/athlete/      C-01, one athlete for their coach (`?a=`).
    log/                C-02, the log page (`?w=` planned run, `?l=` existing run with comments).
  firebase.ts           Reads the NEXT_PUBLIC_FIREBASE_* values into the Firebase app.
src/
  auth/                 AuthProvider: the signed-in user, roles, the account status, and the demo role.
                        devRoles.ts is the dev-only `?roles=` override.
  data/                 DataProviders mounts every domain's ports for the signed-in app. PublicCoachingProvider and
                        PublicRaceDayProvider mount the public pages' ports. useOrigin gives the site origin.
  demo/                 Demo mode (development only). See "Demo mode" below.
  navigation/           The route registry (routes.ts) and the functions that read it.
  views/                App-level views only: Shell (the signed-in frame), NotAvailable, Landing, Shared (SiteHeader),
                        Placeholder (for pages whose feature is not built yet), and the composition views:
                        CoachAthlete (C-01) and LogEntry (C-02). Each composition view is one folder with its own components.
next.config.ts          Static export, the Firebase config check, and the packages Next must compile.
```

## Data

`DataProviders` builds one set of ports for the signed-in user, from the Firebase adapters in `packages/firebase`, and mounts each domain's provider in order: identity, coaching, messaging, garmin, race day, training. A signed-in page reads its data through the hooks of those providers and never touches Firebase itself.

The account status (`users/{uid}/status`) is read by `AuthProvider` through `subscribeToStatus`. Roles are read the same way with `subscribeToRoles`. A missing status is a new account, which gets the normal shell with the account area and "Become a coach". Only an explicit `pending` or `suspended` status shows `AccountStatusView` in place of the app.

## Demo mode

Demo mode runs the whole app without a backend, so each role can be clicked through. It never touches Firebase, and it is for development only.

- Turn it on with `?demo=athlete`, `?demo=coach` or `?demo=admin` (Alex Chen; Sam Rivera; Sam Rivera as coach and admin). The role is remembered for the browser tab in `sessionStorage`. `?demo=off` clears it.
- Or set `NEXT_PUBLIC_DEMO` to one of those values in `.env.local`. It is read at build or dev time and is only used in development.
- In a production build `demoModeFrom` returns `"off"` whatever the URL says, and the demo data is loaded through a dynamic import that a production build never reaches. `src/demo/mode.test.ts` checks the first part.
- The demo data is built from the packages' own demo seeds with the ids in `src/demo/accounts.ts` (`coach-sam`, `athlete-alex`, `athlete-jo`). `src/demo/seeds.test.ts` checks that the seeds agree across packages.
- The shell header shows a "Demo: <role>" badge with a menu to switch role, and "Turn demo off" to leave.

| File | What it does |
| --- | --- |
| `accounts.ts` | The three demo accounts, the ids, and the page each role opens first. |
| `mode.ts` | Reads the demo mode: URL, storage, environment, production guard. |
| `ports.ts` | Loads the demo ports (dynamic import). Also the public pages' demo ports. |
| `buildDemoPorts.ts` | Builds each domain's seed and in-memory ports for one role. |
| `DemoBadge.tsx` | The header badge and role switch (loaded only in development). |

## Rules for this folder

- A page file reads its query parameters (inside `Suspense`) and renders one view. It holds no business logic.
- Every route is in `src/navigation/routes.ts`. `src/navigation/routes.test.ts` fails if a page file and a registry entry disagree.
- A view for a feature lives in its domain package, not here. Only app-level views and composition views (C-xx in `docs/development/views-plan.md`) live in `src/views/`.
- Dynamic records are chosen by query parameter, as `docs/high-level-design.md` section 7 describes.
- Set `?roles=coach,athlete` in development to act as another role without the demo data. It is ignored in production and in demo mode. See `docs/development/feature-guide.md` section 5.

## Commands

```bash
pnpm dev         # http://localhost:3100
pnpm build       # static export to out/ (needs apps/web/.env.local, see the root README)
pnpm test        # vitest: the registry, navigation, demo mode and demo seeds
pnpm typecheck
```

Port 3100 is used because other local projects hold 3000.

Design references: `docs/high-level-design.md` sections 7 and 8, `docs/detailed-design.md` sections 2 and 3.
