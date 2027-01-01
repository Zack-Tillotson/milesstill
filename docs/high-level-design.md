# High-Level Design: Miles Still

| | |
| --- | --- |
| **Status** | Draft v0.35. Decisions marked *Accepted* are settled. Others are *Proposed* and need review. |
| **Version** | 0.35 |
| **Date** | 2026-12-31 |
| **Requirements** | `docs/prd.md` (v0.24), `docs/features.json` |
| **Detailed design** | `docs/detailed-design.md` (v1.3) |

---

## 1. Purpose and scope

This document describes how Miles Still is built: the containers, how they talk to each other and to external services, how data is stored and protected, and the decisions behind those choices. It covers the whole application at a conceptual level. Field-level data, API contracts, and security rules belong in the detailed design.

Miles Still is a training site for one runner, the owner, who is training for one race. The owner keeps one training plan that ends on race day, logs runs and strength sessions, keeps a diary, and imports completed runs from Garmin. The people who follow the race see its race page and can comment. The site has no coaches, no admins, and no invitations (ADR-026, D-127). Section 10.13 describes the one-off migration that moved an earlier database to this shape.

It does not repeat the requirements. Requirement IDs (`FR-`, `NFR-`, `RISK-`) refer to the PRD.

## 2. Context

```
 Owner / Race follower
          │ browser (phone or desktop)
          ▼
 ┌──────────────────────────────────────────────┐
 │ Miles Still                                  │
 │  Static web app ── Firebase Hosting          │
 │  Server functions ── Cloud Functions         │
 │  Data ── Realtime Database                   │
 └──────────────────────────────────────────────┘
     │ Google sign-in                 │ Garmin Personal API (owner's account only)
     ▼                                ▼
 Firebase Auth (Google)          connect.garmin / personal.connectapi.garmin.com
```

| Actor / system | Interaction |
| --- | --- |
| Owner | Uses the web app in a browser, mobile first (NFR-006). Signs in with Google. The account holds the `owner` claim, and it is the only account that can use the site (ADR-026). |
| Race follower | Opens a race link (a UUID, shared offline by the owner). No account. Can read the race and comment (FR-011). |
| AI agent, for the owner | Calls the HTTP API with a personal key the owner makes, within the scopes the owner chooses (ADR-025, amended by ADR-026). |
| Google (via Firebase Auth) | Verifies identity. Only sign-in method. (Accepted, ADR-005) |
| Garmin Personal API | Source of completed activities. Pull only. Authenticated with the owner's Personal API key. Permitted for personal, non-commercial use only, which is how the app is operated (FEAT-005, RISK-003, OQ-17). Connecting is limited to the owner's account (`GARMIN_ALLOWED_UIDS`, D-082). |

## 3. Quality attributes and drivers

| Attribute | Why it matters | Where it's addressed |
| --- | --- | --- |
| **Data isolation** | The owner's data is the owner's. No other account can read or write it, and a follower sees only the race page. (NFR-005, RISK-004) | §8 authorization, ADR-026 |
| **Credential safety** | Garmin keys are personal credentials. (RISK-007, NFR-003) | §9.3, ADR-007 |
| **Fast logging** | Logging a workout in under 60 seconds drives daily use. (NFR-001) | §6 client-side writes, §10 |
| **Accessibility** | WCAG 2.1 AA for all user-facing components. (NFR-002) | §4 Mantine, Storybook checks |
| **Simplicity and cost** | A small team on a managed platform, and one owner. Keep the number of moving parts low. | §4, ADR-001, ADR-026 |
| **Operability** | Garmin import failures must be visible. (NFR-008) | §11 |

## 4. Technology choices

| Area | Choice | Status | Source |
| --- | --- | --- | --- |
| Identity | Firebase Authentication, Google provider only. Access is the `owner` custom claim. | Accepted (ADR-005, ADR-026) | Brief, PRD §14 |
| Data | Firebase Realtime Database | Accepted | Brief |
| Static hosting | Firebase Hosting, serving the built web app | Accepted | Owner decision |
| Server functions | Cloud Functions for Firebase (Node 24): one scheduled job, callable functions, and one HTTP function for the agent API behind a Hosting rewrite of `/api/**`. Firebase App Hosting is not used. | Accepted (ADR-013, ADR-020, ADR-025) | Owner decision, on engineering recommendation |
| Functions bundle | esbuild, one file (`lib/index.js`), built before deploy. Domain code comes in through model and contract subpaths, so the bundle carries no React or Mantine. | Accepted (ADR-021) | — |
| Web framework | Next.js 16, built as a static export | Accepted (see ADR-003, D-055) | Brief |
| Monorepo | Turborepo, with pnpm workspaces (`pnpm-workspace.yaml`) | Accepted (D-055, D-059) | Brief |
| UI | Mantine component library | Accepted | Brief |
| Component workshop | Storybook, local app with a brand demonstration page | Accepted | Brief |
| Language | TypeScript 5.9 throughout (not 7: the Next.js and Storybook tooling uses the TypeScript API) | Accepted (D-055) | Garmin client is Python; re-implemented in TypeScript (ADR-004) |
| Component library | Mantine 9 (theme generated from `docs/brand/tokens.json`), icons from Phosphor (duotone, MIT) | Accepted (D-024 to D-054, D-057) | — |
| Showcase and workshop | Storybook 11, with the accessibility addon. Stories live in `packages/core` and in the domain packages. Served at `/brand/`. | Accepted (D-064) | — |
| Fonts | Manrope, self-hosted through `@fontsource-variable/manrope` (SIL OFL) | Accepted (D-042, D-056) | — |
| Firebase client SDK | `firebase` 13, in `packages/firebase`. Config from `apps/web/.env.local` at build time. | Accepted (D-060) | — |
| Garmin client | Typed client generated from the Garmin contract (`docs/garmin/personal-api.openapi.json`) | Accepted, personal use only (ADR-004) | Review of Garmin's documentation |
| Key encryption | Interim: AES-256-GCM with a data key from an environment variable. Target: Cloud KMS, envelope encryption. | Interim in the build. Target Proposed (ADR-007, D-098) | — |
| Background work | One scheduled function for the hourly Garmin import, which also writes the import notice. No Cloud Tasks, no Cloud Scheduler job of our own, and no database triggers. | Accepted (ADR-019, ADR-026) | — |
| Photos | Cloud Storage for Firebase: private objects under `photos/{uid}/`, written by the owner. The database keeps each photo's path, never a link. The owner gets a 15-minute signed link from a callable that checks the owner claim. | Accepted (ADR-024, D-117; read by the owner only, ADR-026) | Owner decision |
| Agent interface | An HTTP API at `/api/v1` for the owner's personal keys with scopes, and the Claude skill `miles-still` as its client. Keys are hashed, revocable and expire (D-124, D-125). | Accepted (ADR-025, amended by ADR-026) | Owner decision, after a review of MCP, skills and scripts |
| Email | Not needed. Notifications are in-app, and only for imports (OQ-07). Invitation links are removed (ADR-026). | Accepted | PRD §14 |
| Payments | None. Handled separately. | Accepted (out of scope) | PRD §14 |

## 5. Repository structure

A Turborepo monorepo. The Next.js app routes and composes. The business logic and the screens live in domain packages, one per area of the product (D-072). Each folder has a README that says what it is for and how it is laid out.

```
milesstill/
├── apps/
│   ├── web/                  Next.js 16 (static export). Routes, the signed-in shell, page composition.
│   ├── storybook/            Storybook 11. Runs and builds the stories in the packages.
│   └── functions/            Cloud Functions: callables, the scheduled import, the agent API, and the one-off migration script.
├── packages/
│   ├── core/                 Mantine theme, brand tokens, shared UI components (such as TrainingNote), icons, formatters, showcase.
│   ├── firebase/             Firebase config, SDK start, auth, every database path (paths.ts), and the adapters that implement domain ports.
│   ├── shared/               Identifiers and calendar-date keys. The kernel every domain imports.
│   ├── identity/             Sign-in, the owner's session, the private-site page, the Account view, and agent keys. Views V-01 to V-03.
│   ├── training/             The one plan, planned workouts, logs, strength sessions, the diary, the race countdown, progress. Views V-12 to V-15, V-17, V-26, and V-30 to V-33.
│   ├── messaging/            Notifications: the bell and the import notice. Views V-22.
│   ├── media/                Photos on diary entries and injuries: the rules, the picker and gallery, the media port.
│   ├── wellbeing/            Injuries: reported, updated over time, healed. Views V-28 and V-29. Drinks by day, charted by the week (FR-028). View V-34. Weight, one weigh-in a day, in pounds and ounces (FR-029). View V-35.
│   ├── garmin/               Personal API client, connection, import source. Views V-23 and V-27.
│   └── race-day/             The one race, its check-ins, the follower page, comments. Views V-24 and V-25.
├── scripts/                  Hosting build, rules tests, and the package boundary check.
├── docs/                     Source of truth. See §15.
├── firebase.json, .firebaserc
└── turbo.json, pnpm-workspace.yaml
```

**Dependency rule.** Each package may depend only on the packages listed for it in `scripts/check-boundaries.mjs`, which `pnpm test` runs.

| Package | May depend on |
| --- | --- |
| `shared` | nothing |
| `core` | nothing (UI only) |
| `identity` | `shared`, `core` |
| `media` | `shared`, `core` |
| `training` | `shared`, `identity`, `media`, `core` |
| `messaging` | `shared`, `identity`, `media`, `core` |
| `wellbeing` | `shared`, `identity`, `media`, `core` |
| `race-day` | `shared`, `identity`, `core` |
| `garmin` | `shared`, `identity`, `training`, `core` |
| `firebase` (adapter) | `shared`, `identity`, `training`, `garmin`, `race-day`, `messaging`, `media`, `wellbeing` (the packages whose ports it implements) |
| `apps/functions` | Any domain package, through its `model`, `contracts`, `client`, and `source` subpaths, and `@milesstill/firebase/paths`. Not checked by `check-boundaries.mjs` (ADR-021). |

Domain packages (`identity`, `training`, `messaging`, `media`, `wellbeing`, `garmin`, `race-day`) do not import Firebase, Next.js, or `@milesstill/firebase`. They define ports (interfaces for the data they need, for example `PlanReadPort` and `ActivitySource`). `packages/firebase` implements them. The same logic runs in `apps/web`, in `apps/functions`, and in Storybook with in-memory data.

**Views in packages.** Every package, and the app, follows the view pattern: `src/views/<Name>/<Name>View.tsx` (repo rule `use-the-react-view-component-pattern`). A domain package exports its view components. The app route is a one-line file that renders one of them (D-072).

`packages/core` contains no business logic. Domain packages may depend on it; it must not depend on them.

The package `coaching` was removed in the single-owner refactor (ADR-026). The packages `identity`, `training`, `messaging`, `media`, `wellbeing`, `garmin`, `race-day` and `shared`, with `core` and `firebase`, are the set that remains.

## 6. Containers

| Container | Runs on | Responsibility |
| --- | --- | --- |
| **Web app** (`apps/web`) | Firebase Hosting (static files) | Renders every screen. Signs the owner in with the Firebase client SDK. Reads data directly from Realtime Database under rules (§8). Calls functions for privileged operations. |
| **Functions** (`apps/functions`) | Cloud Functions for Firebase | Every privileged write, as callables: the plan, the race and its check-ins, the Garmin connection and key, agent keys, photo links, and the race comments and moderation. The agent API (`api`). The hourly Garmin import, with its import notice. |
| **Realtime Database** | Firebase | Application data. The owner's screens subscribe to the plan, logs, diary and race for live updates. |
| **Storybook** (`apps/storybook`) | Run locally. Not deployed to end users. | Component library, brand demonstration page, and accessibility checks. (NFR-007) |

**Why most reads go straight to the database.** The owner needs quick logging. Reads the owner is allowed to make are cheap and fast this way. Writes that touch secrets, or that must check the rules the database cannot express, go through functions, so the server enforces them.

**Hosting paths.** Firebase Hosting serves `dist/hosting`, built by `pnpm build:hosting`. The app is at `/`, and Storybook at `/brand/` (D-065). `cleanUrls` is off so Storybook's `iframe.html` is served as a file. `firebase.json` rewrites `/api/**` to the agent API function only. The browser calls the other functions as callables through the Firebase SDK (ADR-020), so the race pages use the same path as the rest of the app.

## 7. Views and navigation

The app is a static export, so each route is a shell that loads its data on the client. Dynamic records are selected by query parameter, not by path segment, because a static export can't pre-render every record ID (ADR-003). The owner has one plan and one race, so those pages take no query (ADR-027).

### 7.1 Routes

The route registry (`apps/web/src/navigation/routes.ts`) is the one list of pages. Navigation and the placeholder pages are built from it, and its tests fail if a page file is missing or unlisted (D-073). The registry has no roles column: the signed-in pages are open to the owner claim, and nothing else (ADR-018, amended by ADR-026). The table below is that list.

| Area | Route | Feature | Who | Phase | Build status |
| --- | --- | --- | --- | --- | --- |
| Public | `/` | Front page. It advertises one runner's race: who the site is for, the plan and the diary behind it, and the race page for followers. The one action, repeated, is Open the app. Header: **Log in** when signed out, **Open app** when signed in (D-121). | Anyone | 1 | Built |
| Public | `/why-miles-still/` | The story, with no sign-in: what the site is for, the beliefs, the runner's own voice, and the people who follow the race (FR-024). | Anyone | 1 | Built |
| Public | `/sign-in/` | Google sign-in. The owner goes on to `/app/`. Any other signed-in account sees the private-site page. | Anyone | 1 | Built |
| Public | `/race/?t=` | Race page for followers: read the race, and comment (FR-011). `t` is the link UUID. | Anyone with the link | 3 | Built |
| Owner | `/app/` | Training: the countdown to the race, this week's workouts as a list, and progress over the last twelve weeks (FR-008, FR-010). | Owner | 1 | Built |
| Owner | `/app/plan/` | The one plan, edited in place. Its end is the race date (FR-005, ADR-027). | Owner | 1 | Built |
| Owner | `/app/check-in/` | Check-in: one form a day, with how the day felt, notes, photos, drinks and weight, saved together; the injuries and the trends under it (FR-020 to FR-022, FR-028, FR-029). `/app/diary/` redirects here. | Owner | 1 | Built |
| Owner | `/app/log/?w=` and `?l=` | Add a run by hand, or open a run (FR-009). `w` is a planned workout. `l` is an existing or imported log, `<date>_<logId>`. Not in the navigation: Garmin is the record (D-118). | Owner | 1 | Built |
| Owner | `/app/strength/?d=` and `?s=` | Log a strength session by hand (`d`, the day), or change one (`s`, the session) (FR-025). | Owner | 1 | Built |
| Owner | `/app/race-day/` | The race: its name, date and notes, its unit and goals, the follower link, what is shared with followers, check-ins, and follower comments to hide or show (FR-011). One race, so no query (ADR-027). | Owner | 3 | Built |
| Owner | `/app/garmin/` | Connect, status, disconnect Garmin (FR-014, FR-019). | Owner | 2 | Built |
| Owner | `/app/account/` | Account: the distance unit (D-120), agent keys (D-124), and sign-out (FR-013). | Owner | 1 | Built |

**Removed** in the single-owner refactor (ADR-026, ADR-027): `/app/messages/`, the coach pages under `/app/coach/`, the admin pages under `/app/admin/`, `/app/apply/`, the coach-era check-in page, `/invite/?i=`, and `/coaches/?c=`. The coach profile and the invitation page are gone.

Routes are enforced twice. The shell shows the private-site page to any signed-in account without the owner claim, and the database rules and functions refuse its data. The shell is for usability only. It is not a security control.

Dynamic records are chosen by query parameter. Each route names its parameter in the registry, and the parameter is one letter. A page that is not built yet shows a placeholder with its requirements. The registry lists no placeholder pages.

### 7.2 Navigation

- **Signed-in shell.** Every `/app/` page sits in one shell: a header with the wordmark and an account menu (Account, Sign out), and a side navigation built from the registry. The side navigation has two sections: **Training** (Training, Plan, Check-in, Garmin and Race) and **Account** (Account). Under 48em the side navigation opens from a menu button.
- **Phone bottom bar.** The owner's four main places sit in a bottom bar: Training, Plan, Check-in and Race. Adding a run by hand is a link from a workout, not a tab, because Garmin is the record (D-118). This supports NFR-006.
- **Access.** A signed-in account without the owner claim sees the private-site page (`PrivateSiteView`) in place of the app. The shell waits until the claim is known, so no page flashes before the check is made.
- **Skip link.** The first focusable element moves focus to the main content (NFR-002).
- **Footer.** The public pages' footer is the wordmark and links to the story and to log in. Terms of Service, Privacy, the accessibility statement and a support contact are required for the dispute process (RISK-001) and for NFR-004, and are not built yet; they join the footer when their pages exist.

### 7.3 Demo mode

Demo mode runs the whole app on in-memory data, with no Firebase, so the owner's pages can be clicked through (D-077). It is for development only.

- `?demo=owner` starts it for the browser tab. `?demo=off` leaves it. Without a URL value, the setting remembered for the tab is used, then `NEXT_PUBLIC_DEMO`.
- A production build always returns "off". The demo data loads through a dynamic import that a production build does not reach.
- The public race page (`/race/`) uses demo data too.
- The demo account is Alex Chen (`athlete-alex`), the owner.
- `?visitor=1` (development only) shows the private-site page to a signed-in account, so the page can be checked without a second Google account. `?visitor=0` clears it.

### 7.4 Installable app

The site has a web app manifest (`apps/web/app/manifest.ts`, built to `/manifest.webmanifest`), so a phone or a desktop browser can install it and open it as an app (D-115).

- **Opens on Training.** `start_url` is `/app/`, and the shell sends a signed-out visitor to sign-in. `scope` is `/`, so the front page, sign-in and race links stay inside the app window. The app opens `standalone`, with no browser bar.
- **Brand.** The window color and the splash screen are the brand's ink (`#12161A`). The name and short name are "Miles Still".
- **Icons.** 192 and 512 px icons as drawn, and a 512 px maskable icon with the mark inside the safe zone, so Android can crop it to any shape. They are rendered from `docs/brand/logo/icon-mi-ink.svg` by `scripts/build-app-icons.mjs`, which also renders the 180 px Apple icon. The PNGs are committed.
- **Shortcuts.** Press and hold the icon for Training, Plan, Check-in and Race, the owner's four main places (D-118).
- **iPhone.** `appleWebApp` metadata makes the home screen entry open as an app, with a translucent status bar over the ink.
- **No service worker.** The app has none, so it works only with a connection. Chrome's installability check reports no errors without one. Offline use is not specified in the PRD, so it is a possible later addition, not a gap against a requirement.

## 8. Authorization

Three layers. Each one is necessary. The site has one owner, and the access model is the owner claim alone (ADR-026).

1. **Identity claim.** One Firebase custom claim, `owner`, set to `true` on the owner's account by `grant-owner` (`apps/functions/scripts/grantOwner.ts`), or by the one-off migration (section 10.13). No other account holds it. The claim is small, and it is the only source the rules and the functions trust for access. Browser code reads it from the ID token (`getIdTokenResult`) to decide what the shell shows. Callables read it from the verified token. The agent API reads it from the Admin SDK on every request, so a key stops working as soon as the owner claim is gone. Setting the claim also revokes the owner's refresh tokens, so a removed claim applies once the next token is refreshed. The earlier `roles` and `status` claims, and their copies in the database, are removed.
2. **Database rules.** Each owner path allows a read, and a write where the path is written by the client, only when `auth.token.owner === true && auth.uid === $uid`. There is no relationship clause and no status check. Paths that only functions write (`plan`, `workouts`, the race record, `raceLinks`, `raceCommentLimits`, `private/*`, and the agent bookkeeping) have no client write rule. Rules are tested against the emulator (RISK-004, `pnpm test:rules`).
3. **Function checks.** Every privileged operation is a callable that re-checks the caller before it writes. Each callable's access rule is declared in `apps/functions/src/policy.ts`, and the type check fails if one is missing. The rule is `owner` for every callable except the two follower callables, which are `public`. Functions are the only writers for the plan, the race record and its links, the Garmin key, agent keys, and follower comments.

**Owner only.** There is one account to check. There is no status gate, no last-admin lock and no suspension. A signed-in account without the claim reads nothing: the rules refuse, and the functions refuse with permission-denied. Its sign-in does not write a profile (section 10.1).

**Garmin is owner only.** `connectGarmin` refuses any account not listed in `GARMIN_ALLOWED_UIDS` (PRD section 8). The check runs before the key is checked (D-082).

**Photos.** Storage rules allow a new object only under `photos/{uid}/` by that owner, of an image type (JPEG, PNG or WebP), up to 5 MB. No client reads a photo. `getAttachmentUrls` checks the caller is the owner and that each photo is in the owner's folder, and returns a link that works for 15 minutes (D-117, ADR-024).

**Agent keys (D-124, D-125, ADR-025).** The owner makes keys for an AI agent. A key is `msk_<id>_<secret>`. The function stores only the SHA-256 hash of the secret, and shows the key once. A request is authenticated on the server: the key is found by its id, the hash is compared in constant time, the key must be unrevoked and unexpired, and the owner claim must still be held. The key's scopes are the ones it was made with, from the twelve scopes the model defines. Each route names one scope and runs the same handler the app's write runs. A key is never accepted for claim changes, Garmin connection or disconnection, or key management.

**Public reads.** Two callables need no account: `getRacePublic` and `postRaceComment`. The UUID in the race link is the only key. A follower reads the shared fields, the shared check-ins and the visible comments, and nothing else.

## 9. Data

### 9.1 Storage model

Realtime Database is a single JSON tree. Data is organized by who reads it. Client-written paths are keyed by the owner's uid (`{uid}`), and every path is built in `packages/firebase/src/paths.ts`.

| Top-level path | Contents | Read by | Written by |
| --- | --- | --- | --- |
| `users/{uid}/profile` | Display name, email, photo, creation time | Owner | Owner, once, at first sign-in, when the owner claim is held |
| `users/{uid}/preferences` | The distance unit: `mi` or `km` (D-120) | Owner | Owner, to either unit. Any other field is refused. |
| `plan/{uid}` | The one plan (ADR-027): start date, end date (the race date, set by the server), description, creation and update times | Owner | Functions (`savePlan`, `saveRaceEvent`) |
| `workouts/{uid}/{date}/{workoutId}` | Planned workouts, by date. Saved with the plan, and carrying no plan id. | Owner | Functions (`savePlan`) |
| `reflections/{uid}/{date}` | The diary entry for a day (ADR-027): how the day felt (1 to 10), a comment, and up to four photos. One entry a day. Written before or after a run is imported; the import never changes it (D-111, D-116). The path name predates the diary, and is kept so no data moves. | Owner | Owner, under rules, and the agent API |
| `injuries/{uid}/{injuryId}` | An injury as it stands: title, severity (`noticed`, `managing`, `needs-attention`), `open` or `healed`, the day it started, the trend of its last update. Never deleted; a healed injury is final. | Owner | Owner, under rules |
| `injuryUpdates/{uid}/{injuryId}/{updateId}` | One entry in an injury's history: reported, update or healed, with severity, a note and up to four photos. Written once, in the same update as the injury's new severity. | Owner | Owner, create only |
| `drinks/{uid}/{date}` | How many drinks the owner had on a day: a whole number from 0 to 50, and when it was saved. A day with no record counts as 0. Kept apart from the diary entry and the run. | Owner | Owner, under rules |
| `weights/{uid}/{date}` | The weight on a day, in kilograms to the gram, from 20 to 300, entered and shown in pounds and ounces, and when it was saved. A day with no weigh-in is a gap. Kept apart from the diary entry, the drinks and the run. | Owner | Owner, under rules |
| `logs/{uid}/{date}/{logId}` | Run logs, manual or Garmin. Imported logs keep `original`. | Owner | Owner (manual logs, and edits to own logs). Functions (import). |
| `strengthSessions/{uid}/{date}/{sessionId}` | Strength sessions, manual or Garmin (D-123). No distance. Imported sessions keep the Garmin id and the activity type key. | Owner | Owner creates, edits and deletes manual sessions. Functions write Garmin sessions. |
| `garminStatus/{uid}` | Connection state, last import, last failure. No secrets (D-076). Indexed by `state`. | Owner | Functions |
| `private/garmin/{uid}` | Encrypted Garmin key record | **Nobody on the client.** Functions only. | Functions |
| `race/{uid}` | The one race (ADR-027): name, date, notes, unit and goal distance and pace, which of notes and check-ins are shared, link id, active flag, deactivation time, commenting flag | Owner. Followers through `getRacePublic`, shared fields only. | Functions (`saveRaceEvent`, `setCommenting`) |
| `race/{uid}/checkIns/{checkInId}` | Manual check-ins: time, note, optional place and position | Owner. Followers through `getRacePublic`, when check-ins are shared. | Owner, directly, under rules. The race must exist. |
| `raceLinks/{linkId}` | `{ athleteId: uid }`, the link to the owner's race. The field name is kept from the earlier model. | Functions only | Functions (`saveRaceEvent`) |
| `raceComments/{uid}/{commentId}` | Follower comments: name, text, status (`visible`, `hidden`, `deleted`) | Owner. Followers through `getRacePublic`, visible comments only. | Followers through `postRaceComment`. Owner through `hideComment`. |
| `raceCommentLimits/{linkId}` | Recent comment times, for the rate limit | Functions only | Functions |
| `notifications/{uid}/{notificationId}` | In-app notification: kind (`import` only), text, link, read time, dismissed time | Owner | Functions (create). Owner (sets `readAt`, then `dismissedAt`, once each). |
| `private/agentKeys/{uid}/{keyId}`, `private/agentKeyIndex/{keyId}`, `auditLog/{uid}`, `idempotency/{uid}/{key}`, `rateLimits/{keyId}/{window}` | Agent keys, the key index, the audit log, the write idempotency records and the rate-limit windows | **Nobody on the client** | Functions (the key callables and the agent API) |

**Removed paths** (ADR-026, ADR-027): `relationships`, `athleteCoach`, `invitations`, `applications`, `coachDashboards`, `coachProfiles`, `plans`, `planDrafts`, `conversations`, `comments`, `raceEvents`, `raceEventOwner`, `users/{uid}/roles`, `users/{uid}/status`, `private/adminLock`, and `templates`. The one-off migration (section 10.13) deletes them from the production database.

**Photos.** A photo is an object in Cloud Storage at `photos/{uid}/{photoId}`, written by the owner. The record that holds it (a diary entry or an injury update) stores `{ id, path, contentType, bytes, width, height, alt? }`, in a map of slots `0` to `3`, so a record cannot hold more than four. No link is stored: a link would outlive the right to see the photo (D-117).

**Date keys.** Calendar data is keyed by ISO date (`2026-12-31`). Realtime Database sorts by key, so a date range is a single ordered read.

**Denormalization.** There are no summaries to keep in step. The coach dashboard, its rows and the triggers that wrote them are removed (ADR-026).

**Changes in 0.30.** Keys are the owner's uid. `users/{uid}` keeps `profile` and `preferences` only. Added: `plan/{uid}`, `race/{uid}` with its check-ins, and the owner's diary as one entry a day in `reflections`. `raceLinks/{linkId}` holds `{ athleteId: uid }`, with the field name kept. Removed: the coach, invitation, relationship, application, conversation, comment, template and separate race-event paths (the list above).

### 9.2 Domain model

| Entity | Key attributes | Relationships |
| --- | --- | --- |
| Owner | uid, the `owner` claim, verified Google email. The one account that uses the site. | Owns the plan, the race, the diary, the logs and strength sessions, the injuries, the Garmin connection and the agent keys. |
| Plan | start date, end date (the race date, set by the server), description, created and updated times. One per owner (ADR-027). | Contains planned workouts. Ends on race day. No status: the plan is active by its dates. |
| Planned workout | date, title, type (run types, rest, cross training or strength), distance, duration, zone, notes | Belongs to the plan. Matched by logs. |
| Log | source (manual or garmin), date, distance, duration, zone, feeling, comment, match, `original` for imports | Belongs to the owner. Imported logs keep original values (FR-017). |
| Imported activity | Garmin activity id, start, date, distance, duration, five heart-rate zone times | Becomes a garmin log. The log keeps the dominant zone only (OQ-H9). |
| Garmin connection | state (connected, needs-reconnect, disconnected), last import, last failure reason. The key is encrypted in `private/garmin`. | One per owner. |
| Race | name, date, notes, unit and goal distance and pace, shared fields (notes, check-ins), link UUID, active flag, deactivation time (one month after the event), commenting on or off | One per owner (ADR-027). Has check-ins and follower comments. |
| Race check-in | time, note, optional place, optional position | Belongs to the race. Shared with followers only when check-ins are shared. |
| Race comment | author name (named, not anonymous, OQ-23), text, status (visible, hidden, deleted) | Belongs to the race. Written by followers. |
| Strength session | source (manual or garmin), date, duration, optional name, zone, sets, reps, heart rate, calories, the Garmin id and type key. No distance and no pace (D-123). | Records beside runs. Never matched to a run. |
| Diary entry | day, feeling 1 to 10, comment up to 2,000 characters, up to four photos | One per day (ADR-027). |
| Injury | title, severity, status, start day, trend, healed time | Has a history of updates. |
| Injury update | kind (reported, update, healed), severity, note up to 2,000 characters, up to four photos, time | Belongs to one injury. Never edited or removed. |
| Drinks for a day | count from 0 to 50, time | One per day. Kept apart from the diary entry. |
| Weight for a day | kilograms to the gram (entered and shown in pounds and ounces), time | One per day. A gap when not recorded, never zero. |
| Attachment | id, Storage path, type (JPEG, PNG or WebP), size, width, height, alt text | On a diary entry or an injury update. |
| In-app notification | kind (`import` only), title, body, link, read time, dismissed time | To the owner. |
| Agent key | name, scopes, lifetime, hashed secret, last used time, revoked time | Belongs to the owner. At most ten live keys. |
| Template | **Deferred (D-075). Not in the model.** | — |

Matching an import to a planned workout (FR-016) uses the date. The product is distance running only, so sport is not a matching key. The owner can always change the match. The matching result never overwrites the original import.

## 10. Key flows

Flows that belonged to coaches are kept as headings marked **removed**, so the section numbers and the references to them still resolve. Their text is gone.

### 10.1 Owner signs in (FR-013, ADR-026)

1. The owner signs in with Google on `/sign-in/`. Google is the only provider (ADR-005).
2. The browser reads the owner claim from the ID token (`getIdTokenResult`), and shows no page until it has the answer. A signed-in account without the claim gets the private-site page. Its sign-in writes no profile, and every read it makes is refused by the rules.
3. For the owner, the first sign-in creates `users/{uid}/profile`. This runs on each sign-in and does nothing after the first.
4. The claim is set by `grant-owner`, or by the migration, and each of them revokes the owner's refresh tokens. The owner signs out and back in, so that the new token carries the claim.

### 10.2 Owner connects Garmin (FR-014)

1. The owner enters a Personal API key on `/app/garmin/`. The key goes to `connectGarmin` through the Firebase SDK, and the form clears it after submit.
2. The function refuses any account not listed in `GARMIN_ALLOWED_UIDS`. This check runs first (D-082).
3. The function asks Garmin for a token with the key. A refused key stores nothing. A rate limit or other Garmin error also stores nothing, and the message does not repeat Garmin's reason.
4. The function encrypts the key with AES-256-GCM. The owner's uid is part of the authenticated data, so a ciphertext copied to another path does not open. The data key comes from an environment variable for now (ADR-007, D-098). The function writes the ciphertext to `private/garmin/{uid}`, and `garminStatus/{uid}` as `connected`, in one update.
5. The function returns the status. It never returns or logs the key.

Disconnect deletes the ciphertext, sets the state to `disconnected`, and keeps the last import time. Imports stop. The owner is also told to delete the key in Garmin Connect.

### 10.3 Automatic Garmin import (FR-015, FR-016)

1. One scheduled Cloud Function runs every 60 minutes (ADR-019, OQ-16). It reads the accounts whose `garminStatus.state` is `connected`, through an index on `state`. After the migration, that is the owner's account alone: the migration sets every other account to disconnected.
2. It imports up to three accounts at a time (OQ-H3). Each account runs in its own try and catch. The run has a 540-second timeout.
3. For each account, the window runs from the last successful import minus a two-day overlap, or the last 14 days for a first import, to tomorrow. All days are UTC (OQ-H12). The overlap catches activities that Garmin finished after the last run. The run reads the key, requests a token, and stores no token (ADR-004).
4. A new activity becomes a garmin log, with the import kept as `original`. A known activity is applied to its existing log. An edited log keeps the owner's values and match. An unedited log follows Garmin, and its `original` is refreshed (D-085). A run that changes nothing is not written. No duplicate is created (FR-015). A new import writes one import notice (kind `import`).
5. Matching (FR-016) uses the training rule: the same date, the closest distance, and rest workouts excluded. The owner's own match is never replaced. An unmatched run is unplanned.
6. On success, the status records the time of the last import and clears the last failure. This happens only while the status is still `connected`. A refused key (401 or 403) sets `needs-reconnect` and stops. A rate limit records nothing, and the next run tries again. Any other failure records the time and a fixed reason, and the status stays `connected` (FR-019). Logs and reasons never hold the key, a token, or a response body.

The activity search response already carries distance, duration, heart rate, training effect, training stress, and time in heart-rate zones, so no per-activity detail call is needed for the fields in FR-015. A Personal API token lasts 24 hours and cannot be refreshed, so each run requests a new one (ADR-004). This flow applies to personal use only (ADR-004). Logs keep the dominant heart-rate zone. The time in each zone is not stored on the log (OQ-H9). Garmin's contract has no live endpoint, so race days use the same hourly rate. `LIVE_EVENT_SPLIT` is a split type on completed activities, which appears only after upload.

### 10.4 The owner's runs and diary (FR-009, FR-020)

Garmin is the owner's record (D-118). The hourly import writes each run. A run Garmin did not record is added by hand from the workout ("Add this run by hand"): the client writes the log directly under the rules, and the database SDK queues the write while offline. When a later import is the same run, which is a manual log for the same planned workout, or the only manual log of the day at about the same distance, the import takes the manual log over instead of adding a second. It becomes a Garmin log with the activity's figures as `original`, and keeps the owner's own figures, comment and workout, so a run that differs from Garmin shows as edited and can be reset. How a day felt is a diary entry (`reflections`, section 10.9), so it never depends on either source.

### 10.5 Messages and run comments (removed)

Removed in the single-owner refactor (commit 37ebaf2, ADR-026, D-127). The conversation, the run comments, their triggers and their notifications are gone. The notification kinds left are `import` alone (section 9.2).

### 10.6 Race Day follower (FR-011, OQ-09, OQ-22, ADR-027)

1. The owner saves the race with `saveRaceEvent`. The app and the agent API (`PUT /v1/me/race`) call the same function. There is one race, `race/{uid}`. Its first save creates the link, a UUID v4 (122 random bits), and writes `raceLinks/{uuid}` in the same update. The race starts with nothing shared (D-106), and commenting starts off (D-089). A later save keeps the link, so a link already shared keeps working.
2. Saving the race sets the plan's end to the race date, when the owner has a plan. A race dated before the plan's start is refused (ADR-027). Saving a race does not create a plan.
3. The owner shares the link offline, for example by text message.
4. The follower opens `/race/?t={uuid}`. The page calls `getRacePublic`, a public callable. It returns the name, the date, the notes and the check-ins, where the owner has shared them, and the visible comments. It never returns the owner's id, the link id, or the deactivation time. The page reloads every 30 seconds while it is visible.
5. A follower posts with `postRaceComment`, a public callable, with a name of 1 to 60 characters and text of 1 to 1,000 characters. The function checks that the link is live and commenting is on, then applies the rate limit: five comments in any ten minutes, and twenty in any 24 hours, per link (D-088). A refused comment writes nothing. Followers are named, not anonymous (OQ-23).
6. The owner can deactivate the link, hide a comment (`hideComment`), or turn commenting off (`setCommenting`). The owner writes check-ins directly under the rules, to `race/{uid}/checkIns`. Spam is handled by hand, comment by comment (OQ-23).
7. The link ends one month after the event. `deactivatesAt` is the start of the UTC day after the same date one month later. No scheduled job runs. Each call checks whether the link is live. An unknown, inactive, or ended link returns not-found, and the page shows the same words for all three (D-087). Deactivation and expiry give the same result.

### 10.7 Coach approval (removed)

Removed in the single-owner refactor (ADR-026, D-127). There are no coach applications, approvals, roles or statuses. The `decideApplication`, `submitApplication`, `setRoles` and `setStatus` callables are removed.

### 10.8 Coach roster summary (removed)

Removed in the single-owner refactor (ADR-026, D-127). The coach dashboard, its rows, and the triggers that wrote them (`refreshSummaryOn*`) are removed, and so is the roster.

### 10.9 The owner keeps the diary (FR-020, FR-021, FR-022)

The owner writes the diary entry for a day: a feeling, a comment, and photos, for a day with a run or without one. There is one entry a day, at `reflections/{uid}/{date}` (ADR-027). The diary lists the days, newest first, and opening a day shows its entry and its injuries. The app writes these directly, under the rules.

Each photo is resized in the browser (2048 px, JPEG, with the location removed) and uploaded to Storage as it is chosen, so saving writes only the descriptions. An injury and its first entry are written in one update. An update writes the injury's new severity and trend and a new entry in the same update, and healing writes `healed`, the time, and a last entry. The rules make a healed injury final and the history write-once. No function is involved, and nobody is notified.

### 10.10 A photo is read (D-117)

A view asks `getAttachmentUrls` for the photos on a record. The function checks that the caller is the owner, and that each photo is in the owner's folder (`photos/{uid}/`). It then returns a signed link that works for 15 minutes. The client keeps the links until a minute before they expire. Nothing reads Storage directly.

### 10.11 The owner edits the plan (FR-005, ADR-027)

1. The owner edits the one plan on `/app/plan/`. The editor holds the plan's start date, its description, and its workouts. There is no athlete preview, and no template. When the owner has a race, the race's date shows as the end date, read only.
2. The app calls `savePlan`. The agent API (`PUT /v1/me/plan`) calls the same function. The function checks the owner claim, then the input: the start date, the optional end date, the description, and the workouts (at most the workout limit), each with a date inside the plan's dates.
3. When the owner has a race, its date is the end date, whatever the request says. Without a race, the request must give an end date. A plan that ends before it starts is refused.
4. The function writes `plan/{uid}` and the workouts in one update. A stored workout that is no longer in the plan is removed from its day. A run matched to a removed workout keeps the run and loses the match (D-126). Workouts keep no plan id, because there is one plan.

### 10.12 The owner saves the race (FR-011, ADR-027)

Section 10.6 describes the race, its link and the followers. Saving the race also keeps the plan's end in step (step 2 of 10.6). The save is one update, which writes the race fields, the link and, when there is a plan, the plan's end date and update time.

### 10.13 One-off migration of the production database (ADR-026, ADR-027)

The production database was written in the earlier model, with coaches, admins, invitations, several plans and several races. `apps/functions/scripts/migrateSingleOwner.ts` moves it to the single-owner shape, once. It is a dry run by default. It reads the database, plans every write, and prints a JSON report.

With `--apply` and `--backup <file>`, where the file does not exist yet, the script:

- writes a backup of the whole database to that file;
- sets the owner claim, and revokes the owner's refresh tokens, if the claim is not already set;
- makes one multi-path update;
- reads the database back and reports what is left to change (nothing, on a clean run).

A second run changes nothing. The migration refuses rather than guess: when the owner has several plans or several races, without `--plan` or `--race`; when there is a plan and no race; when a plan starts after the race; when the race has no link id; and when `race/{uid}` already exists. A refusal writes nothing.

What it keeps and what it removes: one plan (`plan/{uid}`, ending on the race date), and one race (`race/{uid}`) with its check-ins. The race's link is kept, so a link already shared keeps working. Follower comments move to `raceComments/{uid}`. The removed paths (section 9.1) and the notifications of removed kinds are deleted. Other accounts keep their data, and their Garmin connection is set to disconnected. The owner's agent keys have their scopes mapped to the current set, and a key left with no scope is revoked.

The runbook, with the flags and the deploy order, is `docs/development/deployment.md`. The migration is run once, after a backup, with the functions, the database and storage rules, and the hosting deployed in that order. Between the migration and the rules deploy, the old rules deny the owner.

**Status: the migration has not been run against the production database** (OQ-H30).

## 11. Operations and observability

- **Environments.** Planned: three Firebase projects, `dev`, `staging`, and `prod`. In use: one project, `miles-still` (D-066). Local development uses the Firebase Emulator Suite. `firebase.json` starts the database (port 9100) and functions (port 5101) emulators. The Auth emulator is not in `firebase.json` yet (OQ-H20). Rule tests run against the database emulator (RISK-004).
- **Logging.** Functions log structured events: sync start, sync end with counts, and errors. Garmin errors are logged with the owner's uid, the error class, and the status number. Key values, tokens, response bodies, and personal health data are never logged. No automated log filter test exists yet (OQ-H21).
- **Alerting.** The brief says nothing about alerting. Proposed: alert on sync failure rate per hour and on any function error rate above a threshold. Thresholds are TBD (OQ-H6).
- **Backups.** Daily export of Realtime Database to a separate bucket. Retention is set before other users (OQ-11).
- **Performance.** Targets are TBD (OQ-12). The design's main cost is Garmin polling. It scales with the number of connected accounts and the interval.

**The agent API.** Every request to `api` is recorded in `auditLog/{uid}` with the key id, route, status and time, never the body or the key. Each key is limited to 60 requests a minute and 2,000 a day (`rateLimits`). A write with an `Idempotency-Key` keeps its answer for 24 hours (`idempotency`). None of these paths has a client rule. Their cleanup is not built (OQ-H29).

## 12. Architecture decisions

Each decision is listed with its status. Accepted decisions are not edited in place. A changed decision gets a new ADR that supersedes the old one.

**ADR index**

| ADR | Title | Status |
| --- | --- | --- |
| 001 | Firebase as the platform | Accepted |
| 002 | Turborepo, Next.js, Mantine, Storybook | Accepted |
| 003 | Next.js as a static export | Accepted, for Hosting |
| 004 | Garmin via the Personal API, TypeScript port | Accepted, personal use only. Amended by ADR-026 |
| 005 | Google sign-in only | Accepted. Amended by ADR-026 |
| 006 | No payment processing | Accepted |
| 007 | Garmin key storage: envelope encryption | Proposed. Interim environment data key in the build (D-098) |
| 008 | Authorization in three layers | Proposed (built as §8). Amended by ADR-026 |
| 009 | Scheduled import with per-athlete tasks | Superseded by ADR-019 |
| 010 | Race Day through a UUID link and a function | Superseded by ADR-020 |
| 011 | Delegated access as grants | Superseded by ADR-016 |
| 012 | Client-rendered views in place of server components | Proposed (built as described) |
| 013 | Cloud Functions for Firebase for server functions | Accepted |
| 014 | Roles as a set on one account | Superseded by ADR-026 |
| 015 | Athlete invitations by UUID link | Superseded by ADR-026 |
| 016 | Delegated access removed for the MVP | Superseded by ADR-026 |
| 017 | Domain packages own their rules and views | Accepted. Amended by ADR-026 |
| 018 | The route registry drives navigation and access | Accepted. Amended by ADR-026 |
| 019 | Hourly Garmin import in one scheduled function | Accepted. Supersedes ADR-009 |
| 020 | Race Day through callable functions | Accepted. Supersedes ADR-010. Amended by ADR-027 |
| 021 | Functions import domain code through subpaths | Accepted. Amended by ADR-026 |
| 022 | Data layer: per-domain adapters and providers | Accepted. Amended by ADR-026 |
| 023 | Role claims as a map of true values | Superseded by ADR-026 |
| 024 | Cloud Storage for photos, read through signed links | Accepted. Extends ADR-001. Amended by ADR-026 |
| 025 | A personal HTTP API for agents, with scoped keys | Accepted (D-124, D-125). Amended by ADR-026 |
| 026 | Owner-only access (one owner claim) | Accepted (D-127). Supersedes ADR-014, ADR-015, ADR-016 and ADR-023 |
| 027 | One race owns one plan | Accepted (D-127). Records the diary and the removal of messaging |

### ADR-001 Firebase as the platform
**Status:** Accepted. **Context:** The brief specifies Firebase. **Decision:** Use Firebase Auth, Realtime Database, Hosting, and Functions. **Consequences:** Realtime Database security rules are the main authorization surface. Costs depend on connections and downloads.

### ADR-002 Turborepo, Next.js, Mantine, Storybook
**Status:** Accepted. **Context:** The brief. **Decision:** As in §4 and §5. **Consequences:** Business logic is in packages, so the Next.js app is replaceable.

### ADR-003 Next.js as a static export
**Status:** Accepted, for Hosting. **Context:** Static built artifacts on Firebase Hosting (owner decision). A static export can't use server actions, route handlers, middleware, or dynamic routes without pre-rendering every record. **Decision:** Build `apps/web` with `output: 'export'`. Records are selected by query parameter (§7). All server work goes through functions. **Consequences:** Views load data on the client. This departs from the repo's view-component pattern, which is "typically" server components (ADR-012).

### ADR-004 Garmin via the Personal API, TypeScript port
**Status:** Accepted, for personal, non-commercial use only (PRD §14). Garmin's FAQ says the Personal API is not for commercial applications serving multiple end users (PRD §8), so this ADR must be revisited if the app is opened to other people or used commercially (OQ-17). **Context:** The Personal API uses a user-created key, exchanged for an OAuth2 token valid for 24 hours or until the key expires. It is pull-only. The Garmin contract (`docs/garmin/personal-api.openapi.json`, with `docs/garmin/README.md`) is the API reference. **Decision:** Generate a typed TypeScript client from the Swagger spec into `packages/garmin`. Don't run the Python package. Don't use its file-based token cache, which is written for one user's machine. Request a new token for each import run, because there are no refresh tokens. **Scope:** Only the athlete role calls Garmin. Coach and Admin roles read the imported data from the database. **Consequences:** Import code is isolated behind an `ActivitySource` interface in `packages/garmin`, so a different source (Developer Program, uploaded files) can replace it without touching other packages.

**Amended 2026-12-31 (ADR-026).** Only the owner calls Garmin. The coach and admin roles, which read imported data from the database, are removed.

### ADR-005 Google sign-in only
**Status:** Accepted. **Context:** Owner decision (PRD §14). **Decision:** Firebase Auth with the Google provider only. **Consequences:** No password storage or reset flows. An invitation is accepted by the Google account that opens it (FR-004).

**Amended 2026-12-31 (ADR-026).** Invitations are removed, so the Google account that opens an invitation has no meaning here. Google sign-in is the only sign-in, and the owner's account is the only account that may use the site.

### ADR-006 No payment processing
**Status:** Accepted. **Context:** Owner decision. **Decision:** No payment provider integration. Pricing is display text. **Consequences:** No payment data is stored. Disputes (RISK-001) cover services only.

### ADR-007 Garmin key storage: envelope encryption
**Status:** Proposed. Interim in the build: the data key comes from the `GARMIN_KEY_ENCRYPTION_KEY` environment variable, as AES-256-GCM, until Cloud KMS is in place (D-098). **Context:** Garmin keys are personal credentials that must survive between scheduled runs (RISK-007). **Decision:** Encrypt each key with a Cloud KMS data key. Store the ciphertext under `private/garmin/{athleteId}`. No client can read that path. Only functions use KMS. **Alternatives considered:** Secret Manager secret per athlete. Works, but adds one secret per user and more admin overhead at scale. Revisit if the key count or audit needs change. **Consequences:** A leak of the database alone doesn't expose keys. Access to KMS is the control to guard.

### ADR-008 Authorization in three layers
**Status:** Proposed. **Context:** NFR-005 and RISK-004. **Decision:** Claims, rules, and function checks, as in §8. Sensitive writes only through functions. **Consequences:** More functions to maintain. Easier to audit.

**Amended 2026-12-31 (ADR-026).** Layer one is the single `owner` claim, not the `roles` and `status` claims. Layer two checks that claim, and the relationship checks and the status gate are removed. Layer three is unchanged. The last-admin lock and suspension are removed. Section 8 describes the layers as built.

### ADR-009 Scheduled import with per-athlete tasks
**Status:** Superseded by ADR-019. **Context:** Garmin is pull-only. Its rate limits exist but are unpublished (PRD §8). A single long job would time out and burst requests. **Decision:** A scheduler enqueues one Cloud Task per due athlete, with a queue concurrency limit. **Consequences:** Import latency is at least the scheduler interval. Garmin's limits are unknown, so the concurrency value is a tuning parameter.

### ADR-010 Race Day through a UUID link and a function
**Status:** Superseded by ADR-020. (Accepted, for the MVP, when written. PRD FR-011, OQ-09.) **Context:** FR-011 needs a public page with no account, and followers who can comment. **Decision:** The link is a UUID v4. It is active from creation until one month after the event, and the athlete can deactivate it earlier. Public reads and follower comments go through functions (`GET /api/race/{uuid}`, `POST /api/race/{uuid}/comments`). The database is never readable by public users. **Consequences:** Two public endpoints to protect with rate limits and moderation (RISK-008). Strong control over what followers see.

### ADR-011 Delegated access as grants
**Status:** Superseded by ADR-016. **Context:** Owner decision: "trainer means athlete" (PRD §4.1, confirmed). **Decision:** A coach grants an athlete account delegated access, and assigns clients to that delegate. Rules check the grant and the assignment. **Consequences:** No separate role. Changing the model later needs a new ADR that supersedes this one.

### ADR-012 Client-rendered views in place of server components
**Status:** Proposed. **Context:** The repo rule "use-the-react-view-component-pattern" recommends React Server Components for data fetching. A static export can't use them. The rule permits client-only views "when server fetched data is not available", and that's the case here. **Decision:** Keep the view-folder structure (`views/[name]/` with `queries.ts`, `actions.ts`, `use*.ts`). Data fetching happens in client hooks that call the database or functions. **Consequences:** More work on the client during first load. Use Mantine skeletons and cached data to keep it fast.

### ADR-013 Cloud Functions for Firebase for server functions
**Status:** Accepted. **Context:** The brief named App Hosting for functions. App Hosting runs a containerized server-rendered app built from Git. It does not host Realtime Database triggers or scheduled jobs, and both are needed for Garmin import (ADR-009) and notifications (§10.5). Cloud Functions for Firebase supports triggers, schedules, callable functions, and HTTP endpoints behind Hosting rewrites. **Decision:** Use Cloud Functions for Firebase for everything in `apps/functions`. App Hosting is not used. **Consequences:** Functions deploy with the Firebase CLI alongside Hosting. The static export (ADR-003) needs no server runtime of its own.

### ADR-014 Roles as a set on one account
**Status:** Superseded by ADR-026 (2026-12-31), which removes roles. The encoding of the `roles` claim was superseded by ADR-023. **Context:** The owner is both coach and athlete, and the product keeps separate roles (PRD §4, §14). A single `role` claim can't express that. **Decision:** Store roles as a set in the `roles` claim and in `users/{uid}`. Rules check membership, not equality. A coach's role does not grant the athlete role or the reverse; each view is limited to what its role may do. **Consequences:** The coach and athlete views are separate areas, with no switch control (OQ-26). Rules tests must cover accounts with both roles.

### ADR-015 Athlete invitations by UUID link
**Status:** Superseded by ADR-026 (2026-12-31). Invitations are removed. **Context:** Owner decision (PRD §14, OQ-03): the coach creates a personal link, sends it outside the app, and the athlete signs in and accepts. Each athlete has one coach. **Decision:** `invitations/{uuid}` holds each invitation. Functions create, accept, and revoke it. The invitee reads it only through a function, by UUID. **Consequences:** No email provider is needed for the MVP. Links are valid for one day and single-use (OQ-20). Forwarded links are a risk (RISK-009).

### ADR-016 Delegated access removed for the MVP
**Status:** Superseded by ADR-026 (2026-12-31), which removes the coach role this decision left in place. The removal of delegated access stands. **Context:** The owner judged delegated access overkill for the MVP (PRD §14). It supersedes ADR-011. **Decision:** No delegated access. A coach works directly with their athletes. Remove the `delegations` path, the client-assignment entity, and delegate checks from the rules and functions. **Consequences:** Rules are simpler, and only the athlete and their coach can reach an athlete's data.

### ADR-017 Domain packages own their rules and views
**Status:** Accepted (D-072). **Context:** A single app folder would collect every feature, and parallel work on it would collide. The owner wants business logic and components in packages, split by area of the business, with the app limited to routing and orchestration. **Decision:** One package per domain (`identity`, `coaching`, `training`, `messaging`, `garmin`, `race-day`) and a small `shared` kernel. Each domain package holds its rules, its ports, and its views, in the view pattern. `packages/firebase` implements the ports. `apps/web` routes and composes. Allowed dependencies are fixed in `scripts/check-boundaries.mjs`. **Consequences:** Features can be built in parallel with little shared-file contention. Domain logic is testable without the emulator or the browser. A new package needs a decision and an entry in the checker. Views in a domain package take links and callbacks as props, so they do not import Next.js.

**Amended 2026-12-31 (ADR-026, ADR-027).** The `coaching` package is removed, and `messaging` keeps only notifications. The package list is in section 5.

### ADR-018 The route registry drives navigation and access
**Status:** Accepted (D-073). **Context:** The shell, the access checks, and the placeholder pages each need the list of pages and the roles that open them. Three copies drift apart. **Decision:** One registry, `apps/web/src/navigation/routes.ts`, lists every page with its path, label, icon, section, roles, requirements, and phase. Navigation and access are computed from it by pure functions. Tests fail if a registry entry has no page file, or a page file has no entry. **Consequences:** Adding a page is one registry entry and one page file. The registry is a shared file, so a route change goes in its own change. Access is still enforced by the database rules and functions, as ADR-008 requires.

**Amended 2026-12-31 (ADR-026).** The registry has no `roles` field, and the navigation has two sections, Training and Account. Access to the signed-in pages is the owner claim, checked by the shell, the database rules and the functions. The registry's tests still fail when a page and its entry disagree.

### ADR-019 Hourly Garmin import in one scheduled function
**Status:** Accepted. Supersedes ADR-009. **Context:** ADR-009 proposed a scheduler that enqueues one Cloud Task per due athlete, every 15 minutes. The owner agreed to an hourly import (OQ-16), and the built import does not need a queue. Garmin is pull-only, and its limits are unpublished (PRD section 8). **Decision:** One scheduled Cloud Function runs every 60 minutes, with a 540-second timeout. It reads the athletes whose `garminStatus.state` is `connected`, through an index on `state`. It imports three athletes at a time (`IMPORT_CONCURRENCY`), and each athlete runs in its own try and catch, so one failure does not stop the others. A rate limit is retried inside the Garmin client (four attempts, capped backoff), and then waits for the next run. **Kept from ADR-009:** the athlete is the unit of work, the concurrency is a tuning value (OQ-H3), Garmin is not called in bursts, and a failure is visible in `garminStatus` (FR-019). **Consequences:** No Cloud Tasks queue and no Cloud Scheduler job of our own. Import latency is up to one hour plus the run time. One run must finish inside 540 seconds. If the roster grows past that, the design needs a new decision. The function has been tested only against in-memory fakes (OQ-H20).

### ADR-020 Race Day through callable functions
**Status:** Accepted. Supersedes ADR-010. Its consequence that there are no HTTP routes is superseded by ADR-025. **Context:** FR-011 needs a public page with no account, and followers who can comment. ADR-010 named two HTTP endpoints, `GET /api/race/{uuid}` and `POST /api/race/{uuid}/comments`. The build uses callables, described by the same typed contract as every other function, so the browser calls and the handlers cannot drift apart. No Hosting rewrite is used. **Decision:** The link is a UUID v4. It is live while the event is active and before its deactivation time, which is the start of the UTC day after the same date one month later. The athlete can deactivate it earlier. Public reads and follower comments are public callables (`getRacePublic`, `postRaceComment`), and the athlete's actions are role callables (`saveRaceEvent`, `setCommenting`, `hideComment`). The database is never readable by followers. Each call checks liveness. An unknown, inactive, and ended link all return not-found, so a follower cannot tell them apart. Comments are rate limited per link, with a sliding window: five in ten minutes and twenty in 24 hours, checked in one transaction (RISK-008). **Consequences:** No HTTP routes to protect or version. The access rule of each callable is in `policy.ts`. There is no scheduled deactivation job. Two public callables need rate limits and moderation (RISK-008). `getInvitationPreview` has no rate limit yet (OQ-H26).

**Amended 2026-12-31 (ADR-027).** The race is one record, `race/{uid}`. `saveRaceEvent` takes no event id, and `setCommenting` and `hideComment` act on the owner's race. The public reads and follower comments are unchanged.

### ADR-021 Functions import domain code through subpaths
**Status:** Accepted. **Context:** `apps/functions` bundles the domain packages it uses, into one file. A package's index also exports its views, which pull in React and Mantine. The first build carried about 415 KB of them. **Decision:** The functions import values from a domain package only through a subpath: `@milesstill/<domain>/model` (or `/model/records`, `/model/users`), `/contracts`, `/roles`, `/client`, `/source`, and `@milesstill/firebase/paths`. A type-only import from an index is allowed, because the build erases it. A domain export that the functions need gets a subpath first. **Consequences:** On this branch the bundle is about 84 KB and holds no React or Mantine strings. The rule is kept by review and by checking the bundle, because `apps/functions` is not in `scripts/check-boundaries.mjs`. A lint or boundary check would make it automatic.

**Amended 2026-12-31 (ADR-026).** The `roles` subpath is removed with `packages/identity/src/roles.ts`. The subpaths in use are `model`, `contracts`, `client`, `source`, and `@milesstill/firebase/paths`.

### ADR-022 Data layer: per-domain adapters and providers
**Status:** Accepted. **Context:** ADR-017 has each domain package define its ports and `packages/firebase` implement them. It does not say where each adapter lives, or how the app supplies the ports to the views. **Decision:** Each domain has one adapter folder, `packages/firebase/src/<domain>/`, with a `create<Domain>Ports(deps)` function (and public variants for the pages with no sign-in: `createCoachingPublicPorts`, `createRaceDayPublicPorts`). Paths come from `packages/firebase/src/paths.ts` only. Each domain package exports a provider and a hook. `apps/web/src/data/DataProviders.tsx` mounts the providers inside the signed-in session, and builds the ports once per set of deps (`useMemo`). The public pages mount their own providers. Demo mode swaps in the in-memory ports (D-077). **Consequences:** A new domain is one adapter folder, one provider line, and its tests. Adapters take a small store seam, so tests run on a fake database. A view that is rendered outside its provider throws, so the wiring is checked when a page loads.

**Amended 2026-12-31 (ADR-026).** `packages/coaching` and its public ports (`createCoachingPublicPorts`) are removed. Messaging's adapter covers notifications only, and the owner's pages are mounted inside the signed-in session.

### ADR-023 Role claims as a map of true values
**Status:** Superseded by ADR-026 (2026-12-31). The `roles` and `status` claims are removed, and the `owner` claim replaces them. Supersedes ADR-014 in its claim encoding only. **Context:** ADR-014 says roles are a set in the `roles` claim. A custom claim is a JSON object, and the database rules need a simple membership test. **Decision:** The `roles` claim is a map. Each role the account holds is a key set to `true`, and a role not held is absent, never `false`. The keys are `admin`, `coach`, and `athlete`. The `status` claim is a string (`active`, `suspended`, `pending`) and is absent for a new account. Every write sends the whole account state, because `setCustomUserClaims` replaces every claim. The database copy `users/{uid}/roles` stays an array of role names, for display. **Consequences:** The rules test `auth.token.roles.<role> === true` and `auth.token.status === 'active'`. The `grant-role` script writes the same shape. The principle of ADR-014 is unchanged: one account can hold several roles, rules check membership, and one role does not grant another.

### ADR-024 Cloud Storage for photos, read through signed links
**Status:** Accepted (D-117). Extends ADR-001, which names Auth, Realtime Database, Hosting and Functions. **Context:** Athletes attach photos to notes, comments and injuries. Injury photos are health data. Storage rules cannot read the Realtime Database, so they cannot check the coaching relationship. A download URL with a token would work for anyone who held it, for ever, including a coach after coaching ends. **Decision:** Add Cloud Storage. Photos are private objects at `photos/{uid}/{id}`, written by their author under rules that check the role, the size and the type, and read by no client. The database stores each photo's description and path, never a link. A callable, `getAttachmentUrls`, checks the relationship in the database and returns a V4 signed URL that lasts 15 minutes. The browser resizes and re-encodes each photo, which removes its location. **Consequences:** Access follows the relationship at the moment of reading. Each view costs one function call, cached by the client until near expiry. The functions' service account needs the Service Account Token Creator role to sign. Signed URLs cannot be tested in the emulator, so they are checked after a deploy. An upload whose record write fails leaves an unreferenced object, and a sweeper is not built yet.

**Amended 2026-12-31 (ADR-026).** Only the owner writes and reads photos. Photos are on diary entries and injury updates, and comments are removed. `getAttachmentUrls` checks the owner claim, and the link still lasts 15 minutes. The question of a coach's access after coaching ends no longer arises.

### ADR-025 A personal HTTP API for agents, with scoped keys
**Status:** Accepted (D-124, D-125). Supersedes ADR-020 in part: its consequence that the app has no HTTP routes no longer holds. Its decision that Race Day uses callables stands. **Context:** An AI agent should be able to read and change a person's training. ADR-020 chose callables and no HTTP routes, so no agent could reach the app. Admin credentials would give an agent every account's data, since the Admin SDK skips the rules. A person's sign-in token lasts an hour and cannot be renewed by a script. **Decision:** One HTTP function, `api`, serves `/api/v1/...`, reached through a Hosting rewrite of `/api/**`. A caller sends `Authorization: Bearer msk_...`. A signed-in athlete or coach makes a key, with scopes and a lifetime, and the key is stored as a hash. Each route reuses the handler the app's callable or write uses, plus the server checks the rules cannot make (ownership, the coaching relationship, manual-only edits, the model's limits). The function sets no CORS headers, so a browser on another site cannot call it. **Consequences:** The function is public because it checks keys itself, so every route must name a scope and every write must check ownership. The rewrite and the function are new deploy steps. An agent's host holds the key, so the person owns that risk (RISK-011). `auditLog`, `idempotency` and `rateLimits` grow with use and need a cleanup job, which is not built yet. Photos and Garmin connection are not in the API.

**Amended 2026-12-31 (ADR-026).** The keys are the owner's. Their scopes are the twelve in `packages/identity/src/model/agentKeys.ts`: plan read and write, runs, strength, diary, injuries and race, each read and write. Scopes are no longer cut by roles, because roles are removed, and the owner claim is checked on each request. The coach and message routes are removed, and so are the `messages`, `roster` and `athletes` scopes. `notes` is now `diary`, and `plans:write` is now `plan:write`.

### ADR-026 Owner-only access (one owner claim)
**Status:** Accepted (D-127, 2026-12-31). Supersedes ADR-014, ADR-015, ADR-016 and ADR-023. Amends ADR-004, ADR-005, ADR-008, ADR-017, ADR-018, ADR-021, ADR-022, ADR-024 and ADR-025, as the dated notes under each one say. **Context:** The product was built for three kinds of user: admins, coaches and athletes. It had roles and an account status in the claims, coach applications, invitations, coach and athlete relationships, a last-admin lock, several plans and races, messages, and run comments. In practice the site serves one runner, who is also their own coach, training for one race, with friends and family following. For one account, the roles, the relationship checks and the admin lock protect nothing that the owner does not already control. **Decision:** The site has one owner. The owner is the account that holds the custom claim `owner: true`, set by `grant-owner` or by the one-off migration. That claim is the only access check. The rules compare `auth.token.owner === true` with `auth.uid` on each owner path. Callables use the same claim, through the access rule in `policy.ts`. The agent API reads the claim on each request. Removed: the `roles` and `status` claims, the copies in the database, the status gate, the last-admin lock, suspension, invitations, coach applications, coach and athlete relationships, the `athleteCoach` link, coach summaries, messages, run comments, and the admin, coach and apply pages. The two follower callables, `getRacePublic` and `postRaceComment`, stay public, and only the race link is the key. A signed-in account without the claim sees the private-site page and reads no data. **Alternatives considered:** Keep the roles, with the owner holding every role. That keeps the coach code and its rules for a product nobody else uses. Keep the claims and remove only the screens. The rules would still accept stale `roles` claims, and the tests would still need them. **Consequences:** Every owner rule is one check, and the rules tests need one kind of account for the owner and one for everyone else. A removed claim applies once the owner's token is refreshed, and the claim-setting scripts revoke the refresh tokens. The API checks the claim on every request, so it stops at once. Other accounts keep their data in the database, which the migration leaves in place, but they have no access to it. A future coach product needs a new ADR that supersedes this one.

### ADR-027 One race owns one plan
**Status:** Accepted (D-127, 2026-12-31). It records the diary, which replaces the check-in notes, and the removal of messaging. **Context:** The product had several plans (drafts and assignment to athletes), several race events, and race notes written by a coach apart from the plan. A race and its plan are two views of one training block, which runs up to race day. The check-in notes were the athlete's notes for the coach, one per day. Messages were the conversation with the coach. **Decision:** The owner has one plan, `plan/{uid}`, and one race, `race/{uid}`. The plan's end date is the race date. The server keeps the two in step: a plan saved while there is a race takes the race's date as its end, whatever the request says, and saving a race moves the end of an existing plan. A race dated before the plan starts is refused. The race keeps its link once it has one, so a link already shared keeps working. Race check-ins are at `race/{uid}/checkIns`, and follower comments at `raceComments/{uid}`. The diary is one entry a day, at `reflections/{uid}/{date}`. The path name predates the diary, and it is kept so that no data moves (D-111). Messages and run comments are removed (commit 37ebaf2). The only notification kind left is `import`. The one-off migration (section 10.13) moves the production database to this shape. **Alternatives considered:** Several plans, with one of them active by date. Every read would need to choose the active plan, and the race list would need its own selection. The owner's training is one block, so one plan is enough. A race as an event separate from the plan. The two dates would then need a check on every change. **Consequences:** Without a race, a plan needs an end date given by the owner. Moving the race date moves the plan's end, in the same update. Followers see the race and never the plan. The diary's entries are one a day, so a second entry for the same day is an edit of the first.

## 13. Open questions and technical items

| ID | Question | Owner |
| --- | --- | --- |
| OQ-H3 | Garmin concurrency limits. Garmin's limits are unpublished. The import interval is agreed at one hour (PRD OQ-16). Three accounts at a time now. Start conservative and tune. | Owner, then engineering |
| OQ-H6 | Alert thresholds for sync failures and function errors. | Engineering |
| OQ-H7 | Garmin key: move from the environment data key to Cloud KMS (ADR-007), and re-encrypt every stored key. Needed before any account other than the owner's. | Engineering |
| OQ-H8 | Race events start with commenting off (D-089). The race notes assumed it would start on. Confirm. | Owner |
| OQ-H9 | Logs keep the dominant heart-rate zone only. FR-015 asks for heart-rate zone time. Store the five zone times, or accept the dominant zone (OQ-06)? | Owner |
| OQ-H10 | An edited import freezes distance, duration, and zone together (a whole-log check in `applyImport`). FR-017 allows field-by-field correction. Confirm the whole-log freeze, or change it. | Owner |
| OQ-H11 | `planImport` still builds a log shape that nothing writes, and has its own default matcher. Remove both, or keep `planImport` as the decision step only. | Engineering |
| OQ-H12 | Time zones. "Today" is the UTC day for the summaries, the import window, and the race deactivation. The owner's time zone is not stored. Store it in the profile? | Owner, then engineering |
| OQ-H13 | Removed with run comments (ADR-026): there is no comment record, so its date no longer needs a field. | Closed |
| OQ-H14 | Removed with coach applications and invitations (ADR-026). The applicant's account status and invitation activation no longer apply. | Closed |
| OQ-H15 | Removed with plan assignment (ADR-026, ADR-027). The owner's plan needs no athlete, and `savePlan` takes the race date as its end. | Closed |
| OQ-H16 | Removed with plan assignment (ADR-026). Re-assigning a plan no longer happens. | Closed |
| OQ-H17 | Plan description limit: the editor allows 1,000 characters, `savePlan` allows 2,000. Pick one. | Engineering |
| OQ-H18 | Removed. Application decisions are not notified, because coach applications are removed (ADR-026). The only notification kind is `import` (ADR-027). | Closed |
| OQ-H19 | `getRacePublic` and `postRaceComment` read the race, its check-ins, and every comment. Bound the read when comments grow. | Engineering |
| OQ-H20 | The functions have run only against in-memory fakes. Run the handlers, transactions, and multi-location writes on the emulators (needs JDK 21, and `firebase-tools` on Node 24). Add the Auth emulator to `firebase.json`. | Engineering |
| OQ-H21 | No automated log filter test for NFR-008 yet. | Engineering |
| OQ-H22 | The Storybook accessibility addon has not been run on the stories (identity, training, garmin, race-day, wellbeing, media). | Engineering |
| OQ-H23 | Two devices editing one run can lose an edit: the update reads, then writes, without a transaction. A transaction on the log path would close it. | Engineering |
| OQ-H24 | Garmin key lifetime: no key expiry is recorded (`keyExpiresAt` is never set). Decide how the lifetime is known. Check the key-creation steps in the connect view against Garmin Connect. | Owner |
| OQ-H25 | Garmin activity types: running, trail running, and strength sessions are kept (D-123). The strength child key and whether the parent filter returns it are checked on a live account (OQ-28). How Garmin's subtypes behave under the parent filter is unconfirmed. Check with a real account. | Owner |
| OQ-H26 | Removed with invitations (ADR-026). The public reads of a race are `getRacePublic` and `postRaceComment` (OQ-H19). | Closed |
| OQ-H27 | Deployment order for the single-owner release: the migration (dry run, then apply after a backup), then functions, database and storage rules, hosting, and the owner signs in again (`docs/development/deployment.md`). Not yet run. | Engineering |
| OQ-H28 | ADR-007, ADR-008, and ADR-012 are Proposed, and the build follows them. Accept them, or change them. | Owner |
| OQ-H29 | Agent API. Photos through the API are not built. The `auditLog`, `idempotency` and `rateLimits` paths have no cleanup job. The owner's own key must be tried against the deployed `/api/v1/me/week` before anyone else makes a key. | Open. Owner and engineering. |
| OQ-H30 | The one-off migration (section 10.13) has not been run against the production database. Run it after a backup, reading the dry run first. | Owner and engineering |

Closed with the coach model (ADR-026): the claim lag in `acceptInvitation`, the admin lock, and the coach summary triggers no longer exist.

Answered and removed from this table: invitation expiry and single use (one day, single use, OQ-20), follower comment moderation (named, hide or disable, manual spam handling, OQ-23), units and heart-rate zones (athlete picks, Garmin's zones, OQ-21), and the separate-views question (OQ-26). Earlier: email provider (not needed for the MVP), notification channel (in-app, OQ-07), and Race Day link expiry (one month after the event, OQ-09 and OQ-22). Built since 0.12, so removed: ending a relationship (`endRelationship`, the coach's End coaching control), the scheduled import (ADR-019), the coach roster summaries (§10.8), and the race link end (computed on each call, §10.6).

## 14. Risks

| ID | Risk | Mitigation |
| --- | --- | --- |
| RISK-003 (PRD) | Garmin's FAQ limits the Personal API to personal, non-commercial use. FEAT-005 is acceptable only while the app stays personal. | Keep the import behind an `ActivitySource` interface. Connecting is limited to the owner's account (`GARMIN_ALLOWED_UIDS`). Revisit before any other person or commercial use (OQ-17). Manual logging does not depend on Garmin. |
| RISK-004 (PRD) | Rules errors expose data across clients. | Rule tests in the emulator for the owner, a signed-in account that is not the owner, and a signed-out visitor (NFR-005, `pnpm test:rules`). Writes that the owner cannot make directly go through functions (ADR-008, ADR-026). |
| RISK-007 (PRD) | Garmin key leak. | ADR-007. Interim: an environment data key, not KMS (OQ-H7). No key in logs, client state, or responses. |
| RISK-008 (PRD) | Race Day followers comment without an account, which invites spam and abuse. | Rate limit per link: five comments in ten minutes, twenty in a day (D-088). Followers are named. The owner can hide comments or turn commenting off. Spam is handled manually, comment by comment (OQ-23). Links end one month after the event. |
| RISK-009 (PRD) | An invitation link is forwarded to someone else. | Removed with invitations (ADR-026). No link admits anyone to the owner's data. The race link is the only public key, and it shows only what the owner shares. |
| RISK-010 (new) | Photos of injuries are health data. A link that is forwarded, or an account other than the owner's, would expose them. | Private objects, no stored links, an owner check on every read, 15-minute links, EXIF removed in the browser (ADR-024, ADR-026). Photos are not on public pages. Deletion on request and Storage backup are open (OQ-11). |
| RISK-011 (PRD) | An agent key leaks, or an agent acts beyond what the person intended. The key can read injury notes and diary entries. | Keys are hashed and shown once. They are scoped, expire in 90 days by default, and are revoked at once. A key is limited per minute and per day. The skill asks for the smallest scope and asks before any deletion, and the audit log records routes and outcomes, never bodies or keys (ADR-025). |
| Cost | Realtime Database bandwidth and Garmin polling scale with users. | Date-keyed reads, and a per-account import interval. Monitor from the first release. |
| Lock-in | The design depends on Firebase. | Domain packages depend on interfaces (§5), so the adapter in `packages/firebase` is the only Firebase code in business logic. |

## 14a. Configuration (summary; the full table is in the DLD, section 7)

| Variable | Where | Used by | Notes |
| --- | --- | --- | --- |
| `NEXT_PUBLIC_FIREBASE_API_KEY` | `apps/web/.env.local` | web build, browser | Public by design. Restrict the key in Google Cloud (HTTP referrer, Firebase APIs). |
| `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`, `_DATABASE_URL`, `_PROJECT_ID`, `_STORAGE_BUCKET`, `_MESSAGING_SENDER_ID`, `_APP_ID` | `apps/web/.env.local` | web build, browser | Required. The build fails, naming each missing one (`next.config.ts`). |
| `NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID` | `apps/web/.env.local` | none yet | Optional. Analytics is not used. |
| `STORYBOOK_BASE` | build environment | `build-storybook` | `/brand/` for the hosting build. Unset for local dev. |
| `NEXT_PUBLIC_DEMO` | `apps/web/.env.local` | web, development only | `owner` starts demo mode (section 7.3). A production build ignores it. |
| `GARMIN_KEY_ENCRYPTION_KEY` | functions environment | `connectGarmin`, scheduled import | 32 random bytes, base64. Interim data key for the Garmin key (ADR-007). Never committed or logged. |
| `GARMIN_ALLOWED_UIDS` | functions environment | `connectGarmin` | Comma-separated uids allowed to connect Garmin (owner only). Unset, production refuses every account. Set it before the first deploy that uses Garmin. |
| `FUNCTIONS_EMULATOR` | set by the Functions emulator | `connectGarmin` | Read only for the unset case of `GARMIN_ALLOWED_UIDS`. Never set in production. |

`.env.local` is git-ignored. `apps/web/.env.example` lists the names with blank values, including `NEXT_PUBLIC_DEMO`. The functions variables are described in `apps/functions/README.md`.

## 15. Documentation

This HLD and the detailed design are the source of truth for design. `docs/prd.md` and `docs/features.json` are the source of truth for requirements. Keep them in step with the code, as `.claude/rules/keep-hld-and-dld-current.md` requires.

## 16. Change log

| Date | Version | Change |
| --- | --- | --- |
| 2026-12-20 | 0.1 | First draft from PRD v0.2. Firebase platform, monorepo layout, routes, authorization model, data model, key flows, ADR-001 to ADR-012. |
| 2026-12-20 | 0.2 | Server functions moved to Cloud Functions for Firebase (ADR-013), App Hosting dropped. OQ-H1 closed. Delegated-access ADR (ADR-011) accepted. Garmin multi-athlete terms kept open (OQ-15). |
| 2026-12-20 | 0.3 | Reviewed the local Garmin documentation. ADR-004 put on hold because the Personal API is not for multi-user commercial use. Activity fields confirmed from the Swagger spec (OQ-H4 closed). Token behavior recorded: 24-hour tokens, no refresh. |
| 2026-12-20 | 0.4 | ADR-004 accepted for personal, non-commercial use, following the owner's confirmation that Last Seen is their personal app and they are both coach and athlete. FEAT-005 unblocked. |
| 2026-12-20 | 0.5 | Garmin contract added at `docs/garmin/`, replacing the downloaded Garmin site. Only the athlete role calls Garmin (ADR-004). |
| 2026-12-20 | 0.6 | Applied the Long Walk decisions. Invitations by UUID link, not email (ADR-015). Roles as a set, so the owner holds coach and athlete (ADR-014). Race Day: UUID link, follower comments through a function, deactivation one month after the event (ADR-010). Email removed for the MVP. Notifications in-app. Distance running only. Open questions updated. |
| 2026-12-20 | 0.7 | Applied the answers to OQ-16, OQ-20, OQ-21, OQ-23, OQ-25, OQ-26. Invitations: one day, single-use, revocable. Race Day comments are named; the athlete hides them or turns commenting off. Import interval one hour; the Garmin contract has no live endpoint, so race days use the same rate. Separate coach and athlete views. Name: Long Walk. |
| 2026-12-20 | 0.8 | Delegated access removed for the MVP (ADR-016 supersedes ADR-011). Routes, data model, rules, and key flows updated to a coach working directly with their athletes. |
| 2026-12-20 | 0.9 | Built the scaffold and first deploy: monorepo (pnpm, Turborepo), Next.js static export, Storybook at `/brand/`, Mantine 9 theme, Phosphor icons, Firebase config from `.env.local`, Firebase Hosting (`miles-still`). Repository tree, technology table, and configuration table updated to what exists (D-055 to D-066). |
| 2026-12-20 | 0.10 | Routes: `/` is the public landing page, `/sign-in/` the sign-in page, `/app/` the signed-in app (D-069). Detailed design created (`docs/detailed-design.md`), with sign-in, the profile record, and the rules. |
| 2026-12-20 | 0.11 | Repository split into domain packages (ADR-017, D-072): `shared`, `identity`, `coaching`, `training`, `messaging`, `garmin`, `race-day` skeletons, with the allowed-dependency rule checked by `pnpm check:boundaries`. Role type moved to `identity`. Routes under `/app/` with the route registry and the signed-in shell (ADR-018, D-073). Views and routes updated to match. |
| 2026-12-20 | 0.12 | Plan templates deferred after the MVP (D-075): removed from the navigation, marked in the data model. Garmin connection status stored at `garminStatus/{clientId}` so a coach can see it read-only (D-076). Messages confirmed as direct database writes under rules. |
| 2026-12-20 | 0.13 | Built the MVP domains, the functions, and the rules, and folded the build notes into the design. §7: routes marked built, demo mode (§7.3). §8: claims as a map (ADR-023), the status gate, the last-admin lock, owner-only Garmin. §9: storage and domain model to the build, keyed by `athleteId`. §10: two-claim invitation accept, ending coaching, the hourly import (ADR-019), Race Day callables (ADR-020), the roster summary, the notifications. §12: ADR index; ADR-009, ADR-010 superseded; ADR-014 claim encoding superseded; new ADR-019 to ADR-023. §13 and §14: open items and risks. §14a: the Garmin, demo, and emulator variables. |
| 2026-12-21 | 0.14 | Brand applied to the public pages. The logo is drawn from the SVG files in `docs/brand/logo/` (`Wordmark`, `BrandMark`). The front page is built: an ink band with the dusk ridge hero (`DuskRidge`), then the story, how it works, the beliefs, the coach's voice, the people behind you, and a closing band. The favicon and Apple icon come from the app icon. |
| 2026-12-21 | 0.15 | Notifications can be dismissed. The owner sets `dismissedAt` once, after `readAt`; the bell hides dismissed items and the record stays. "Clear all" dismisses every item. The owner still cannot delete a notification. |
| 2026-12-21 | 0.16 | Front page rebuilt from the foundation up: one page column shared by the header, every section and the footer; an animated hero scene (`HeroScene`, one lime point, reduced motion shows the final frame); a product section showing a sample Training progress page built from the real components; the sign-in button is never disabled. `DuskRidge` removed (replaced by `HeroScene`). |
| 2026-12-21 | 0.17 | The hero scene (`HeroScene`) is a large yellow sun behind the light purple ridge, not a lime point, and the scene pans in from the side. The trail is thicker. Decision D-113. |
| 2026-12-21 | 0.18 | The hero's sun rises after the camera pan has settled, and the pan is slower. Everything ends within five seconds (WCAG 2.2.2). Decision D-113. |
| 2026-12-21 | 0.19 | The hero's sun rises at a constant speed, and the trail is drawn over 4.4 s, twice as slow as before. Everything still ends within five seconds. Decision D-113. |
| 2026-12-21 | 0.20 | Footer simplified: the wordmark and links only. The non-commercial wording is removed from the front page; the Garmin limit (ADR-004, RISK-003) is unchanged. |
| 2026-12-21 | 0.21 | The hero is minimal line art: two lilac ridge lines that scroll sideways for ever, slowly, with a pause control, and one flat yellow sun that does not move. The trail is removed. The product frame has no panel or shadow. Decision D-114, which supersedes the moving sun of D-113. |
| 2026-12-21 | 0.22 | The app is installable: a web app manifest, 192, 512 and maskable icons, an Apple icon, shortcuts, and iOS home screen metadata (section 7.4, D-115). The icons are generated by `scripts/build-app-icons.mjs`. No service worker. |
| 2026-12-21 | 0.23 | Check-in, injuries and photos (D-116 to D-118, ADR-024). New packages `media` (photos) and `wellbeing` (injuries). Cloud Storage added, with private photos read through signed links. Notes gain photos, comments gain photos, and injuries are reported, updated and healed, with the coach reading them on a Health tab, a roster flag for an injury that needs attention, and two notification kinds. Garmin is the record: Check-in replaces Log a run in the phone bar, and an import takes over a matching manual log. Sections 4, 5, 7, 8, 9, 10.4, 10.9, 10.10 and 14 updated. |
| 2026-12-21 | 0.24 | Internal name and repository corrected to `milesstill` (D-119): the `@milesstill/*` packages, the root package, the storage keys and the repository. |
| 2026-12-22 | 0.25 | Units (D-120): the account's distance unit at `users/{uid}/preferences`, miles by default. A race can set its own unit and a goal distance and pace. The Account view and the race editor show the choice. |
| 2026-12-22 | 0.26 | The front page sells the product (D-121): athletes first, the training week framed in the hero, the plan, the check-in and the coach's view, what is different, plain facts, a coach route. The story moves to `/why-miles-still/` (FR-024). The sample run is in miles (D-122). |
| 2026-12-24 | 0.27 | Strength training (D-123, FR-025, FR-026): `strengthSessions` beside `logs`, with its own rules. Garmin's strength activities import as sessions. A strength workout never matches, completes or misses a run. |
| 2026-12-24 | 0.28 | Agent access (D-124, D-125, ADR-025): a personal HTTP API at `/api/v1`, behind a Hosting rewrite, with scoped, hashed, revocable keys that athletes and coaches make on the Account view. The Claude skill `miles-still` is its first client. Sections 4, 8, 11, 12, 13 and 14 updated. ADR-020's no-HTTP consequence is superseded. |
| 2026-12-25 | 0.29 | A coach can remove a plan from an athlete, and delete a draft (D-126). Removing deletes the plan's workouts and clears matches to them, and keeps the runs. Section 7 and the agent API section are updated. |
| 2026-12-31 | 0.33 | Weight is entered and shown in pounds and ounces (FR-029). It is still stored in kilograms, now to the gram, so an ounce reads back exactly. The distance unit no longer decides the weight unit. |
| 2026-12-31 | 0.32 | Weight check-in (FR-029). A supplementary part of the diary, like drinks: the `weights` record, the weight log and line chart under the list (V-35), and the domain and data tables. Shown in pounds or kilograms by the distance unit. Not in the agent API. |
| 2026-12-31 | 0.31 | Drinks, logged per day and charted by the week (FR-028). A secondary part of the diary: the `drinks` record, the drinks panel under the list (V-34), and the domain model and data tables. Not in the agent API. |
| 2026-12-31 | 0.30 | One owner, one site (D-127). Access is the `owner` claim alone. Roles, status, the status gate, the last-admin lock, invitations, applications, relationships, messages, run comments, coach summaries, and the coach and admin pages are removed (ADR-026, which supersedes ADR-014, ADR-015, ADR-016 and ADR-023, and amends ADR-004, ADR-005, ADR-008, ADR-017, ADR-018, ADR-021, ADR-022, ADR-024 and ADR-025). One plan and one race: `plan/{uid}` ends on race day, `race/{uid}` replaces the event list, the diary (`reflections`) takes one entry a day, notifications are for imports only, and a one-off migration moves the database (ADR-027, section 10.13). Sections 1 to 10, 12, 13, 14 and 14a updated. The migration has not been run against production. |
| 2026-12-31 | 0.34 | The front page's hero is text only. Its Open the app button is removed; the one action is repeated between the sections and in the closing band. |
| 2026-12-31 | 0.35 | The check-in: one daily form at `/app/check-in/`, with one Save for the diary entry, the drinks and the weight (drinks and weight only for the last twelve weeks). The Diary name is retired in the navigation and shortcuts; `/app/diary/` redirects. Plan and Training show the week as a strip, and the week's card opens the workout in full. |
