# @milesstill/web

The Next.js app, built as a static export (`output: "export"`) for Firebase Hosting. This folder routes and composes. The business logic and the screens live in the packages. The app owns the shell, the wiring of every domain's ports, the demo mode, and the few views that combine domains.

## Structure

```text
app/                    Routes (the App Router). Each page.tsx is a short file that reads query parameters and renders a view.
  layout.tsx            Root layout: Mantine, fonts, and AppProviders (the auth and data providers).
  page.tsx              `/`, the public landing page.
  why-miles-still/      `/why-miles-still/`, the public page about the product.
  sign-in/              `/sign-in/`, Google sign-in.
  race/                 `/race/?t=`, a follower's view of the race. Public, outside the signed-in shell. It mounts its own port.
  app/                  Everything signed in, under `/app/`. layout.tsx wraps every page in the signed-in shell.
    page.tsx            `/app/`, Training: the countdown, this week, and the plan's progress.
    plan/               `/app/plan/`, the one plan, edited in place.
    diary/              `/app/diary/`, the diary, with the injuries panel under the day.
    log/                `/app/log/?w=&l=`: a planned run to log (`w`), or an existing or imported run (`l`).
    strength/           `/app/strength/?d=&s=`: a strength session logged by hand (`d` is the day, `s` a session to edit).
    race-day/           `/app/race-day/`, the owner's one race.
    garmin/             `/app/garmin/`, the owner's Garmin connection.
    account/            `/app/account/`, the owner's account and agent keys.
  firebase.ts           Reads the NEXT_PUBLIC_FIREBASE_* values into the Firebase app.
  manifest.ts, icon.svg, apple-icon.png   The web app manifest and its icons.
src/
  auth/                 AuthProvider: the signed-in user, the owner claim, and the demo role.
                        devVisitor.ts is the dev-only `?visitor=` override.
  data/                 DataProviders mounts the owner's ports for the signed-in app. PublicRaceDayProvider mounts the
                        follower's port for `/race/`. useOrigin gives the site origin.
  demo/                 Demo mode (development only). See "Demo mode" below.
  navigation/           routes.ts is the route registry. navigation.ts builds the sidebar, the phone tabs and the active
                        item from it.
  views/                App-level views only: Shell (the signed-in frame), Landing, WhyMilesStill, Shared (SiteHeader,
                        PageContainer, SkipLink), and the composition views: Plan (the plan page, with the race), Diary
                        (the diary, with the injuries) and LogEntry (the log page). Placeholder is for a route without a
                        built page; no route uses it now.
next.config.ts          Static export, the Firebase config check, and the packages Next must compile.
```

## Auth

`AuthProvider` reads the signed-in user with the Firebase SDK. The owner is the account whose ID token carries the custom claim `owner: true`. `subscribeToOwner` in `packages/firebase` reads that claim with `getIdTokenResult` and calls back with `true` or `false`. A failure to read it counts as not the owner. Only the owner gets a profile, created on the first sign-in. A signed-in account that is not the owner never gets one.

The signed-in shell (`src/views/Shell/ShellView.tsx`) does three things. It sends a signed-out visitor to `/sign-in/`. It shows a loader until the owner claim is known. It shows an account that is not the owner only `PrivateSiteView` from `@milesstill/identity`, with a sign-out button. Navigation is offered only to the owner.

`?visitor=1` is the development override. It makes the app treat the signed-in account as not the owner, so the private-site page can be checked with the owner's own sign-in. It replaces the old `?roles=` override. The choice lasts for the browser tab, `?visitor=0` clears it, and a production build ignores it. The header shows a "Dev: not the owner" badge while it is on.

## Data

`DataProviders` builds one set of ports for the owner, from the Firebase adapters in `packages/firebase`. It mounts each domain's provider in this order: identity (with the session and the units), media, messaging, garmin, race day, training, and wellbeing. It mounts nothing for an account that is not the owner, so that account gets the private-site page and no data. A signed-in page reads its data through the hooks of those providers and never touches Firebase itself.

The bell in the shell is `NotificationsView` from `@milesstill/messaging`. Its only notice kind is an import.

`PublicRaceDayProvider` mounts the follower's port for `/race/`. The public page has no session and no owner ports. There is no coaching provider, and no status or roles subscription.

## Demo mode

Demo mode runs the whole app without a backend, signed in as the owner, so every page can be clicked through. It never touches Firebase, and it is for development only.

- Turn it on with `?demo=owner`. The owner is Alex Chen. The choice is remembered for the browser tab in `sessionStorage`. `?demo=off` clears it.
- Or set `NEXT_PUBLIC_DEMO=owner` in `.env.local`. It is read at build or dev time and is only used in development.
- In a production build `demoModeFrom` returns `"off"` whatever the URL says, and the demo data is loaded through a dynamic import that a production build never reaches. `src/demo/mode.test.ts` checks the first part.
- The demo data is built from the packages' own demo seeds, with the one id in `src/demo/accounts.ts` (`athlete-alex`). `src/demo/seeds.test.ts` checks that each package's demo data agrees with that id.
- The shell header shows a "Demo: owner" badge. Its menu has "Turn demo off", which leaves demo mode.

| File | What it does |
| --- | --- |
| `accounts.ts` | The demo owner (Alex Chen), the id, and the page the demo opens first. |
| `mode.ts` | Reads the demo mode: URL, storage, environment, production guard. |
| `ports.ts` | Loads the demo ports (dynamic import), and the public race page's demo port. |
| `buildDemoPorts.ts` | Builds each domain's seed and in-memory ports for the owner. |
| `DemoBadge.tsx` | The header badge and its turn-off menu (loaded only in development). |

## Rules for this folder

- A page file reads its query parameters (inside `Suspense`) and renders one view. It holds no business logic.
- Every route is in `src/navigation/routes.ts`. `src/navigation/routes.test.ts` fails if a page file and a registry entry disagree.
- A view for a feature lives in its domain package, not here. Only app-level views and composition views (C-xx in `docs/development/views-plan.md`) live in `src/views/`.
- Dynamic records are chosen by query parameter, as `docs/high-level-design.md` section 7 describes.

## Commands

```bash
pnpm dev         # http://localhost:3100
pnpm build       # static export to out/ (needs apps/web/.env.local, see the root README)
pnpm test        # vitest: the route registry and navigation, demo mode and seeds, the manifest, and the landing and why-page views
pnpm typecheck
```

Port 3100 is used because other local projects hold 3000.

Design references: `docs/high-level-design.md` sections 7 and 8, `docs/detailed-design.md` sections 2 and 3.
