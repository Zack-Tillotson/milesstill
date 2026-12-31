# Miles Still

Miles Still is one owner's race-training site, with followers. It is a personal web app for marathon and ultramarathon training. The owner keeps one plan, logs runs, keeps a diary and saves one race. People who follow the race open its link, see the check-ins and leave comments. The internal name is `milesstill`. The product name is **Miles Still**.

The site has one owner: the account that holds the `owner` custom claim. Any other signed-in account sees a private-site page and nothing else. The MVP is the owner's personal, non-commercial app. Payments are handled outside the product.

## Where to read more

The docs are the source of truth for design. This README only says where things are.

| Document | What it covers |
| --- | --- |
| [`docs/prd.md`](docs/prd.md) | Product requirements: the FR and NFR ids used throughout the code. |
| [`docs/features.json`](docs/features.json) | The same requirements as data, with status. |
| [`docs/high-level-design.md`](docs/high-level-design.md) | Architecture: containers, package layout and dependency rule, routes, authorization, data model, ADRs. |
| [`docs/detailed-design.md`](docs/detailed-design.md) | Detail for what is built: sign-in, profile, rules, configuration, tests. |
| [`docs/development/feature-guide.md`](docs/development/feature-guide.md) | How to build a feature here, and the definition of done. |
| [`docs/brand/`](docs/brand/) | Brand: story, personality, identity, logo, tokens. Decisions are in `decisions.md`. |
| [`docs/garmin/`](docs/garmin/) | The Garmin Personal API contract and its constraints. |

## Repository map

```text
apps/
  web/           The Next.js app (static export). Routes, the signed-in shell, page composition, demo mode.
  storybook/     Storybook. Runs and builds the stories in packages. Served at /brand/ when hosted.
  functions/     Cloud Functions: the callables, the agent API, the scheduled Garmin import, the owner scripts. See its README.
packages/
  core/          Mantine theme, brand tokens, shared UI components, icons, formatters.
  firebase/      Firebase config, SDK start, sign-in, the owner claim, the database paths, and the adapters that implement domain ports.
  shared/        Identifiers and calendar-date keys used by every domain.
  identity/      The signed-in session, the owner's preferences, agent keys, the sign-in and private-site pages.
  training/      The one plan, planned workouts, run logs, strength sessions, the diary and the race countdown.
  garmin/        Garmin Personal API client, the owner's Garmin connection, the import source.
  race-day/      The one race, its check-ins, the follower page and its comments.
  messaging/     Notifications for the bell. The only kind is an import notice.
  media/         Photos on diary notes and injuries: the rules, the picker and gallery, the upload port.
  wellbeing/     Injuries: reported, updated over time, and healed.
scripts/         Build, deploy, test, and boundary checks. See scripts/README.md.
docs/            Design documents and brand. The source of truth. See docs/README.md.
firebase.json    Firebase Hosting and emulator configuration.
database.rules.json   Realtime Database security rules.
storage.rules         Cloud Storage security rules (photos).
```

Each folder has its own README that says what it is for and how it is laid out.

## Getting started

**Requirements:** Node 24, pnpm 12 (`corepack enable`, or install pnpm 12.28.0). For the rules tests, a Java 21 or newer JDK (see `docs/detailed-design.md`).

```bash
pnpm install --registry=https://registry.npmjs.org/
```

The default npm registry on the corporate network is a mirror that refuses some packages, so install from the public registry.

**Firebase configuration.** Create `apps/web/.env.local` with the `NEXT_PUBLIC_FIREBASE_*` values from the Firebase console. The file is git-ignored and must never be committed. `apps/web/.env.example` lists the names with blank values. The build fails if a value is missing.

**Functions configuration.** The Cloud Functions read two environment variables (see `apps/functions/README.md`). `GARMIN_KEY_ENCRYPTION_KEY` is the 32-byte base64 key that encrypts Garmin keys. `GARMIN_ALLOWED_UIDS` lists the Firebase uids allowed to connect Garmin, comma separated. Unset, production refuses every account, and the emulator allows all. Set it to the owner's uid before deploying Garmin. Never commit either value.

**The owner.** The app cannot grant the owner claim, so a script sets it. After the owner has signed in to the app once with Google, run the grant script with that email:

```bash
pnpm --filter @milesstill/functions grant-owner -- <email>
```

The script sets the `owner` claim and revokes the account's sessions, so the owner signs in again to get a token that carries it. Against the emulators, set `FIREBASE_DATABASE_EMULATOR_HOST` and `FIREBASE_AUTH_EMULATOR_HOST` first. See `apps/functions/README.md`. A database written under the earlier model needs the one-off migration first. Its runbook, with the order of the steps, is `docs/development/deployment.md`.

Start the app and Storybook:

```bash
pnpm dev              # the app on http://localhost:3100 and Storybook on http://localhost:6006
pnpm dev:web          # the app only
pnpm storybook        # Storybook only
```

## Trying the app

`pnpm dev` starts the app on http://localhost:3100 and Storybook on http://localhost:6006. Open the app in demo mode, which needs no backend and signs in as the owner, Alex Chen:

| Address | Who | What to look at |
| --- | --- | --- |
| `http://localhost:3100/app/?demo=owner` | Alex Chen, the owner | Training, the plan, the diary, Garmin, Race, Account. |

Demo mode uses in-memory data and never touches Firebase. It is for development only: a production build ignores it. The demo is remembered for the browser tab, and `?demo=off` leaves it. To start in demo mode without the address, set `NEXT_PUBLIC_DEMO=owner` in `apps/web/.env.local`. See `apps/web/README.md`.

A real sign-in uses Google at `/sign-in/`. An account that is not the owner sees the private-site page and nothing else. In development, `?visitor=1` shows that page to the owner's own sign-in, and `?visitor=0` clears it.

## Commands

| Command | What it does |
| --- | --- |
| `pnpm test` | Unit tests in every package, then the package boundary check. |
| `pnpm test:rules` | Database rules tests. Starts the Firebase emulator (needs Java 21+). |
| `pnpm typecheck` | TypeScript in every package. |
| `pnpm check:boundaries` | Fails if a package depends on something it may not (`scripts/check-boundaries.mjs`). |
| `pnpm build:hosting` | Builds Storybook and the app and combines them into `dist/hosting`. |
| `pnpm deploy` | Builds the hosting bundle, then deploys hosting, the database and storage rules, and functions. Only when asked. Setup: `docs/development/deployment.md`. |

## Working on the code

- Business rules live in domain packages. The app only routes and composes. A domain package never imports Firebase or Next.js.
- Views follow `src/views/<Name>/<Name>View.tsx` in every package and in the app.
- Routes are listed in `apps/web/src/navigation/routes.ts`. Every page under `/app/` is for the owner only. The signed-in shell enforces that, so a route entry carries no access rule.
- Keep the design documents in step with the code, as `.claude/rules/keep-hld-and-dld-current.md` requires.
- Commit and push only when asked. Deploying is a separate step.
