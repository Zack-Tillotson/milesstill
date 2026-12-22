# Miles Still

A personal web app for distance-running coaches and their athletes: marathon and ultramarathon. A coach writes a plan, the athlete follows it and logs runs, and the two talk about them. The internal name is `milesstill`. The product name is **Miles Still**.

The MVP is the owner's personal, non-commercial app. The owner holds the coach and athlete roles, and every role is available to test. Payments are handled outside the product.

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
  web/           The Next.js app (static export). Routes, the signed-in shell, page composition.
  storybook/     Storybook. Runs and builds the stories in packages. Served at /brand/ when hosted.
  functions/     Cloud Functions: the callables (contracts wired, bodies not built yet), triggers, schedules. See its README.
packages/
  core/          Mantine theme, brand tokens, shared UI components, icons, formatters.
  firebase/      Firebase config, SDK start, auth, and the adapters that implement domain ports.
  shared/        Identifiers and calendar-date keys used by every domain.
  identity/      Who a person is and what roles they hold. Roles, approval, suspension.
  coaching/      Coaches, athletes, invitations, the coach-athlete relationship.
  training/      Plans, templates, planned workouts, run logs, matching, progress.
  messaging/     Conversations between coach and athlete, comments (with photos), notifications.
  media/         Photos on notes, comments and injuries: the rules, the picker and gallery, the upload port.
  wellbeing/     Injuries: reported, updated over time, and healed.
  garmin/        Garmin Personal API client, connection, scheduled import.
  race-day/      Race events, check-ins, the follower page and its comments.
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

```bash
pnpm dev              # the app on http://localhost:3100 and Storybook on http://localhost:6006
pnpm dev:web          # the app only
pnpm storybook        # Storybook only
```

## Trying the app

`pnpm dev` starts the app on http://localhost:3100 and Storybook on http://localhost:6006. Open the app as a role with the demo mode, which needs no backend:

| Address | Who | What to look at |
| --- | --- | --- |
| `http://localhost:3100/app/?demo=athlete` | Alex Chen, an athlete | The week, logging a run, messages, progress, Garmin, Race Day. |
| `http://localhost:3100/app/coach/?demo=coach` | Sam Rivera, a coach | The athlete list, one athlete at `/app/coach/athlete/?a=athlete-alex`, invitations, profile. |
| `http://localhost:3100/app/admin/users/?demo=admin` | Sam Rivera, as coach and admin | Users, coach applications. |

Demo mode uses in-memory data and never touches Firebase. It is for development only: a production build ignores it. The role is remembered for the browser tab. The "Demo" badge in the header switches role, and `?demo=off` leaves demo mode. To start in demo mode without the address, set `NEXT_PUBLIC_DEMO=athlete` (or `coach`, or `admin`) in `apps/web/.env.local`. See `apps/web/README.md`.

A real sign-in uses Google at `/sign-in/`. A new account has no roles and no status yet. It sees its account page and "Become a coach", and nothing else. The owner gives roles to an account that has signed in once with the grant script, then the app shows the new roles as soon as they are written:

```bash
pnpm --filter @milesstill/functions grant-role -- <email> admin,coach,athlete
```

See `apps/functions/README.md`. A coach application is reviewed by an admin on `/app/admin/applications/`.

## Commands

| Command | What it does |
| --- | --- |
| `pnpm test` | Unit tests in every package, then the package boundary check. |
| `pnpm test:rules` | Database rules tests. Starts the Firebase emulator (needs Java 21+). |
| `pnpm typecheck` | TypeScript in every package. |
| `pnpm check:boundaries` | Fails if a package depends on something it may not (`scripts/check-boundaries.mjs`). |
| `pnpm build:hosting` | Builds Storybook and the app and combines them into `dist/hosting`. |
| `pnpm deploy` | Builds the hosting bundle, then deploys hosting, database rules and functions. Only when asked. Setup: `docs/development/deployment.md`. |

## Working on the code

- Business rules live in domain packages. The app only routes and composes. A domain package never imports Firebase or Next.js.
- Views follow `src/views/<Name>/<Name>View.tsx` in every package and in the app.
- Routes are listed in `apps/web/src/navigation/routes.ts`. Access follows the roles in that list.
- Keep the design documents in step with the code, as `.claude/rules/keep-hld-and-dld-current.md` requires.
- Commit and push only when asked. Deploying is a separate step.
