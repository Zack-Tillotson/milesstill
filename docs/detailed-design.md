# Detailed Level Design: Miles Still

| | |
| --- | --- |
| **Status** | Draft v1.8. The single-owner build: sign-in and the owner claim, the shell and routes, the plan, the race, the diary, Garmin, the functions, the rules, the agent API, and demo mode. Open items are in section 10. |
| **Version** | 1.8 |
| **Date** | 2026-12-31 |
| **Requirements** | `docs/prd.md` (v0.24), `docs/features.json` |
| **Architecture** | `docs/high-level-design.md` (v0.33; sections 5, 7, 8, 9, 10, 12 and 14a) |

---

## 1. Scope of this version

This version describes the build as it stands after the single-owner refactor (D-127). It covers:

- **Sign-in and the owner claim** (FR-013): sections 3 and 4.
- **The shell and routes**: section 2, and the routes in HLD 7.1.
- **Security rules** for the database and Storage, with tests: section 5.
- **Validation, configuration, and dependencies**: sections 6 to 8.
- **Testing and open items**: sections 9 and 10.
- **The Cloud Functions** (callables, the scheduled import, the agent API): section 11.
- **The domain views**, with their states: section 12.
- **Demo mode**: section 13.
- **The one-off migration** of an existing database: HLD 10.13, and the runbook in `docs/development/deployment.md`.

Requirement status is in `docs/features.json`. FR-001 (templates) is deferred (D-075). FR-002, FR-003, FR-004, FR-006, FR-007, FR-012, FR-018 and FR-026 are removed (ADR-026). FR-005, FR-015 and FR-027 are partial (see the `status_note` in `features.json`).

## 2. Routes and navigation

The route registry (`apps/web/src/navigation/routes.ts`) lists every page. The table below is the set of pages as built. The full list, with requirements, is in HLD section 7.1.

| Route | Who can see it | What it shows | Redirects |
| --- | --- | --- | --- |
| `/` | Anyone | The public front page (`apps/web/src/views/Landing/`): one runner's race, the plan and the diary behind it, and the race page for followers. One action, repeated: Open the app. Header: **Log in** when signed out, **Open app** when signed in. A skip link goes to the content. | None. A signed-in account still sees the front page. |
| `/why-miles-still/` | Anyone | The story (`apps/web/src/views/WhyMilesStill/`): what the site is for, the beliefs, the runner's own voice, and the people who follow the race. No sign-in. | None (FR-024). |
| `/sign-in/` | Anyone | The Google sign-in button (V-01). | Signed in with the owner claim: to `/app/`. |
| `/race/?t=` | Anyone with the link | The race page for followers (V-25). | None. |
| `/app/` | Owner | Training (`TrainingView`): the countdown to the race (`RaceCountdown`), this week's workouts, and progress (`PlanProgressSection`). | Signed out: to `/sign-in/`. Signed in without the claim: the private-site page (V-03). |
| `/app/plan/` | Owner | The one plan, edited in place (V-17). | As `/app/`. |
| `/app/check-in/` | Owner | The check-in (C-08): one day's form, with one Save for the diary entry, the drinks and the weight (V-30). The recent days (V-32), the injuries (V-28, V-29), and the drinks and weight charts (V-34, V-35). | As `/app/`. |
| `/app/diary/` | Owner | The old address of the check-in. It redirects to `/app/check-in/`. | As `/app/`. |
| `/app/workout/?w=` | Owner | One planned workout in full (V-36): the plan against the run, how it felt, and the links to log or edit the run. Opened from a card on Training. | As `/app/`. |
| `/app/log/?w=` and `?l=` | Owner | Add a run by hand (V-13), or an existing or imported run (V-14) with its notes and photos. Not in the navigation. | As `/app/`. |
| `/app/strength/?d=` and `?s=` | Owner | Log a strength session by hand, or change one (V-33). | As `/app/`. |
| `/app/race-day/` | Owner | The race (V-24). One race, so no query. | As `/app/`. |
| `/app/garmin/` | Owner | Connect, status, disconnect Garmin (V-23). | As `/app/`. |
| `/app/account/` | Owner | Account details, the distance unit (D-120), agent keys (D-124, V-02), and sign-out. | As `/app/`. |
| `/brand/` | Anyone | Storybook: the brand and component library. | None. |

**Removed** (ADR-026, ADR-027): `/app/messages/`, `/app/coach/` and its pages, `/app/admin/` and its pages, `/app/apply/`, the coach-era check-in page, `/invite/?i=`, and `/coaches/?c=`.

Routes are static pages (ADR-003). Each route is pre-rendered, and decides what to show in the browser, after it knows whether the signed-in account holds the owner claim.

**Signed-in shell.** Every `/app/` page is wrapped by one shell (`src/views/Shell/ShellView.tsx`, C-03). It waits until the owner claim is known. It sends a signed-out visitor to `/sign-in/`, shows the private-site page (V-03) to a signed-in account without the claim, builds the side navigation from the registry, shows the phone bottom bar on phones, and shows the notifications bell (V-22) and the account menu, with Account and Sign out.

**Owner claim in the browser.** The shell reads the claim from the ID token (`getIdTokenResult`, in `packages/firebase/src/auth.ts`). The browser's answer only decides what is shown. The database rules and the functions make the real check (section 5).

**Development override.** `?visitor=1` shows the private-site page to the signed-in owner, so the page can be checked without a second Google account. `?visitor=0` clears it. The choice lasts for the browser tab (`apps/web/src/auth/devVisitor.ts`). In a production build the override is removed.

**Header states**

| Auth status | Header button | Points to |
| --- | --- | --- |
| `loading` | Log in (outlined) | `/sign-in/`. Never disabled, so it works before the state is known. |
| `signed-out` | Log in (outlined) | `/sign-in/` |
| `signed-in` | Open app | `/app/` |

**Installable app.** `apps/web/app/manifest.ts` builds `/manifest.webmanifest` at build time (`dynamic = "force-static"`). `apps/web/src/manifest.test.ts` checks it: the app opens at `/app/` with scope `/`, the colors are the brand ink and match the page's theme color, every icon exists at the size the manifest says, there is a 192 px, a 512 px and a maskable icon, and every shortcut is a real route in the registry. The shortcuts are Training, Plan, Diary and Race. The icons are `apps/web/public/icons/icon-192.png`, `icon-512.png` and `icon-maskable-512.png`, and `apps/web/app/apple-icon.png`. `node scripts/build-app-icons.mjs` renders them from `docs/brand/logo/icon-mi-ink.svg`, using the copy of `sharp` that Next.js installs.

## 3. Authentication

### 3.1 Auth states

The browser holds one of three states: `loading` (the first state, until Firebase reports the current user), `signed-out`, or `signed-in`. Nothing is decided on the server, because the server cannot know who is signed in. Pages show a neutral state while loading.

### 3.2 Sign-in

1. The user presses **Continue with Google** on `/sign-in/`, or **Log in** on the landing page.
2. A Google sign-in window opens, with `prompt: select_account`, so a shared browser does not reuse the last account.
3. On success, the auth state becomes `signed-in`. When the account holds the owner claim, the sign-in page sends the user to `/app/`. Otherwise the private-site page is shown.
4. For the owner, the first sign-in creates the profile (section 4). This runs on every sign-in and is a no-op after the first. An account without the claim gets no profile.

**Sign-in errors** shown to the user (from `describeSignInError`):

| Firebase code | Message shown | Notes |
| --- | --- | --- |
| `auth/popup-closed-by-user`, `auth/canceled-popup-request` | (none) | Closing the window is not an error. |
| `auth/popup-blocked` | Your browser blocked the sign-in window. Allow pop-ups for this site and try again. | |
| `auth/network-request-failed` | Couldn't reach Google. Check your connection and try again. | |
| `auth/unauthorized-domain` | Sign-in isn't set up for this web address yet. | A set-up problem: the domain is not in Firebase's authorized domains. |
| `auth/operation-not-allowed` | Google sign-in isn't turned on for this project. | A set-up problem. |
| `auth/user-disabled` | This account has been suspended. | Shown if Firebase Auth disables the account. The site does not disable accounts itself. |
| Anything else | Couldn't sign you in. Try again. | |

### 3.3 Sign-out

**Sign out** on `/app/`, and on the private-site page, signs the user out and returns them to `/`.

### 3.4 The owner claim

The browser reads the owner claim from the ID token (`subscribeToOwner`, through `getIdTokenResult`), and keeps it in the auth state as `owner`. A second flag, `ownerReady`, is false until the claim has been read. The claim is the only access state the site has. There is no account status, and no roles.

| Claim | What the shell shows |
| --- | --- |
| `owner: true` | The app. The owner's pages, the bell, the account menu, and the phone bottom bar. |
| Absent | The private-site page (`PrivateSiteView`, V-03), with a Sign out button. No page of the app is rendered. |
| Not yet read | A neutral state. No page decides anything before the claim is read. |

The claim is set on the account by `grant-owner` or by the one-off migration, and both revoke the account's refresh tokens. The owner signs out and back in to get a token that carries the claim. A removed claim applies once a new token is issued. The rules and the callables read the claim from the token they receive, and the agent API reads it on every request.

## 4. The user profile

### 4.1 Record

Path: `users/{uid}/profile`

| Field | Type | Required | Rule |
| --- | --- | --- | --- |
| `displayName` | string | yes | 1 to 100 characters. Taken from the Google account, or from the part of the email before `@`. |
| `email` | string | yes | 1 to 254 characters. The verified Google email. |
| `photoURL` | string | no | Up to 2048 characters. Omitted when the Google account has no photo. |
| `createdAt` | number | yes | Set by the database's server timestamp. Written once; it cannot change. |

The owner claim is not in this record. It is set on the account by `grant-owner` or by the migration, which use the Admin SDK (section 3.4).

### 4.2 Creation

`ensureProfileForUser` runs for the owner only, on each sign-in. If the profile exists, nothing is written. If it does not, the profile is created from the Google account. A missing email is an error, because the profile cannot be valid without one. A failure to create the profile is logged and does not sign the user out. An account without the owner claim gets no profile, because the rules would refuse the write.

### 4.3 Preferences

Path: `users/{uid}/preferences`. Written by the owner from the Account view (D-120).

| Field | Type | Required | Rule |
| --- | --- | --- | --- |
| `units` | string | yes | `mi` or `km`. Miles when nothing is stored. Any other value is refused by the rules, and a bad stored value reads as the default. |

The owner writes it directly, without a function, since the rules check the owner and the value. A race can set its own unit for its followers (D-120). Nobody else reads the preference.

## 5. Security rules

The database rules are in `database.rules.json`, and the Storage rules in `storage.rules`. The full list of paths and rules is in `docs/development/notes/rules.md`, a build note (its header says what has changed). Their principles:

1. **Closed by default.** `.read` and `.write` are `false` at the root. A path with no rule is refused.
2. **Owner only.** Every owner path checks `auth != null && auth.token.owner === true && auth.uid === $uid` (ADR-026). There is no relationship clause, and no roles or status claim.
3. **Server-owned paths are written by functions.** The plan (`plan/{uid}`), the workouts, the Garmin status and key, the race record and its links, follower comments, comment limits, agent keys and their bookkeeping have no client write. The Admin SDK bypasses the rules, so the function is the check (HLD section 8).
4. **Shape enforced where the client writes.** The profile, the preference, manual logs, strength sessions, diary entries, injuries and their updates, race check-ins, photos on records, and the read and dismissed times of notifications are checked for fields, types and lengths.
5. **Written records are kept.** Injury history is write-once, and a healed injury is final. An import's `original` is fixed once set. A notification cannot be deleted.
6. **Agent keys and their bookkeeping are server-only.** `private/agentKeys`, `private/agentKeyIndex`, `auditLog`, `idempotency` and `rateLimits` have no client rule. Every client read and write is refused, the owner's included. The API's functions check the key themselves and use the Admin SDK (D-124, D-125, ADR-025).

**Rules by area** (summary; the full list is in `rules.md`):

| Area | Read | Write from the client |
| --- | --- | --- |
| Profile | The owner | The owner, when the record exists. Fields and lengths as in section 6. `createdAt` is fixed. |
| Preferences | The owner | The owner: `units` only, `mi` or `km`. |
| Plan (`plan/{uid}`) | The owner | None. `savePlan` writes it. |
| Workouts (`workouts/{uid}`) | The owner | None. `savePlan` writes them. |
| Logs | The owner | The owner: create, edit and delete manual logs. Edit own Garmin logs, but not `source`, `externalId`, or `original`. |
| Strength sessions | The owner | The owner: create, edit and delete manual sessions. Garmin sessions are written by functions and cannot be changed by the owner (D-123). |
| Diary (`reflections`) | The owner | The owner: one entry a day, with a feeling, a comment or photos, or any of them. |
| Injuries | The owner | The owner: create and change, never delete. A healed injury is final. The start day and creation time are fixed. |
| Injury updates | The owner | The owner: create only. The first entry only with a new injury, and later ones only while it is open. |
| Drinks (`drinks`) | The owner | The owner: one count a day, set, changed or cleared. Not deleted by anyone else. |
| Weight (`weights`) | The owner | The owner: one weight a day, set, changed or cleared. Not deleted by anyone else. |
| Photos on a record | Described in the record. The photo itself is not readable by a client (see Storage rules). | A map of slots 0 to 3, each `{ id, path, contentType, bytes, width, height, alt? }`. The path must be `photos/{the owner's uid}/{id}`, JPEG, PNG or WebP, 5 MB at most. |
| Notifications | The owner | The owner sets `readAt` once, then `dismissedAt` once (after `readAt`). Functions create them. The owner cannot delete. |
| Garmin status (`garminStatus/{uid}`) | The owner | None. |
| Garmin key (`private/garmin`) | None | None |
| Race (`race/{uid}`) | The owner | None. Functions (`saveRaceEvent`, `setCommenting`) write it. |
| Race check-ins (`race/{uid}/checkIns`) | The owner | The owner: manual check-ins, with the note limit and position range. The race must exist. |
| Race comments (`raceComments/{uid}`) | The owner | None. Followers write through `postRaceComment`. |
| Race links, comment limits, agent keys and bookkeeping | None | None |

**No claim.** A signed-in account without the owner claim is refused every read and write above. The rules never read the database for a role or a status, because neither exists.

**Storage rules.** `storage.rules` allows one write path, `photos/{uid}/{id}`, to its own `uid` when the token holds the owner claim, for a new object up to 5 MB of type JPEG, PNG or WebP. The owner can delete. No client reads, updates or overwrites. Everything else is refused. Readers use `getAttachmentUrls` (section 11.1).

**Tests.** The rules tests are in `packages/firebase/rules/`, one file per area: `database`, `owner`, `identity`, `training`, `reflections`, `injuries`, `drinks`, `strength`, `garmin`, `race-day`, `messaging`, `agent-keys` and `storage`. They run against the Realtime Database and Storage emulators (`pnpm test:rules`). The emulator needs JDK 21 (section 8). The owner's claim is `{ owner: true }`, and the other accounts hold no claim (`rules/helpers.ts`).

## 6. Validation

| Rule | Where it is enforced | Tested by |
| --- | --- | --- |
| Display name 1 to 100 characters | Database rule; profile builder truncates to 100 | rules test; `profile.test.ts` |
| Email required, 1 to 254 characters | Database rule; profile builder refuses a missing email | rules test; `profile.test.ts` |
| Photo address up to 2048 characters | Database rule; builder omits an absent photo | rules test; `profile.test.ts` |
| `createdAt` a number, fixed once written | Database rule | rules test |
| No unknown fields | Database rule (`$other` refused) | rules test |
| Sets and reps are whole numbers in range. Name up to 80 characters. Zone 1 to 5 | `validateStrengthInput`; database rule | `strength.test.ts`; `strength.rules.test.ts` |
| Strength session needs a time, above zero and up to six hours. No distance is kept | `validateStrengthInput`; database rule | `strength.test.ts`; `strength.rules.test.ts` |

**Field limits across the build.** These limits are assumptions, chosen for display and abuse control. They are not from the PRD (api notes A10). Each one must be confirmed. "Client" is the form; "function" is the callable's input check; "rule" is the database rule. Input is trimmed before it is checked, except where noted.

| Field | Limit | Enforced in |
| --- | --- | --- |
| Diary entry | A feeling 1 to 10, a comment of 1 to 2,000 characters, or a photo: at least one | Client, rule |
| Injury title | 1 to 80 characters | Client, rule |
| Injury severity | `noticed`, `managing` or `needs-attention` | Client, rule |
| Injury start day | A real day, not in the future (client) | Client, rule |
| Injury update note | 1 to 2,000 characters when present | Client, rule |
| Drinks for a day | A whole number from 0 to 50. A day with no record counts as 0. | Client, rule |
| Weight for a day | Entered in whole pounds and whole ounces (ounces 0 to 15), from 44 lb 1 oz to 661 lb 6 oz. Stored as 20 to 300 kg, to the gram. | Client, rule (the rule checks the kilograms) |
| Photos on one diary entry or injury update | 4 at most (slots 0 to 3) | Client, rule |
| Photo size | 25 MB picked; resized to 2048 px on the longest side and re-encoded as a JPEG; 5 MB at most stored | Client, Storage rule |
| Photo type | JPEG, PNG or WebP | Storage rule, database rule |
| Photo description (alt) | 1 to 200 characters when present | Client, rule |
| Photo links asked for in one call | 1 to 8 | Function |
| Run distance | 0 to 1,000,000 m. A run needs a distance and time above zero (client). | Client, function, rule |
| Run duration | 1 to 1,000,000 s (rule). Above zero (client). | Client, rule |
| Run zone | 1 to 5, absent when none | Client, rule |
| Run feeling | 1 to 10, absent when none | Client, rule |
| Run date | Not in the future (client). A real calendar day (path builder). | Client, path builder |
| Plan start and end dates | Real calendar days. The end is the race date once the owner has a race, whatever the request says. Without a race, an end is required. An end before the start is refused. | Function |
| Plan length | At most 364 days, inclusive (client). A workout must fall inside the plan's dates (function). | Client, function |
| Plan description | Client 1,000 characters; function 2,000 characters. **Mismatch, see section 10.** | Client, function |
| Workout title | 120 characters | Client, function |
| Workout notes | 1,000 characters | Client, function |
| Workout distance and duration | 0 to 1,000,000 m and s | Client, function |
| Workouts per plan | 500 | Function |
| Race name | 120 characters | Client, function |
| Race notes | 2,000 characters. A blank value clears the note. | Client, function |
| Race date | A real calendar day. Refused when the owner has a plan that starts after it. | Function |
| Race unit | `mi` or `km`. `null` clears it (D-120). | Function |
| Race goal | Distance 1 to 1,000,000 m; pace 1 to 3,600 seconds per km. `null` clears either (D-120). | Function |
| Race check-in note | 280 characters, in the client and in the rule. | Client, rule |
| Race check-in place | 80 characters, in the client and in the rule. Text only. | Client, rule |
| Race check-in position | Latitude -90 to 90, longitude -180 to 180, when present | Rule |
| Race check-in time | Not more than a minute after now. A datetime that does not exist is refused. | Client |
| Agent key name | 1 to 60 characters, not blank. | Callable, client |
| Agent key scopes | At least one. Each is one of the twelve scopes the app knows (`packages/identity/src/model/agentKeys.ts`). | Callable, client |
| Agent key lifetime | 30, 90 or 365 days. The default is 90. | Callable, client |
| Agent keys per account | Ten live keys (not revoked and not expired). | Callable |
| API race check-in | The note 1 to 280 characters. The place, if sent, is text of 80 characters at most. | API handler |
| API run and session writes | Manual records only. A date later than the allowed day is refused, and so is a distance of zero. Garmin records are changed in Garmin. | API handler |
| Follower name | 1 to 60 characters, trimmed | Client, function |
| Follower comment | 1 to 1,000 characters, trimmed | Client, function |
| Garmin key | 1 to 500 characters, trimmed. Checked with Garmin before storing. | Function |

The function validators (`apps/functions/src/lib/validate.ts`) name the field in each error, and never echo the value.

## 7. Configuration

| Variable | Where it is set | Used by | Notes |
| --- | --- | --- | --- |
| `NEXT_PUBLIC_FIREBASE_API_KEY` | `apps/web/.env.local` | web build; browser | Public by design. Restrict the key in Google Cloud to the hosting domains and to the Firebase APIs. |
| `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN` | `apps/web/.env.local` | web build; browser | Required. |
| `NEXT_PUBLIC_FIREBASE_DATABASE_URL` | `apps/web/.env.local` | web build; browser | Required. |
| `NEXT_PUBLIC_FIREBASE_PROJECT_ID` | `apps/web/.env.local` | web build; browser | Required. |
| `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET` | `apps/web/.env.local` | web build; browser | Required. Photos are uploaded to this bucket (D-117). |
| `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID` | `apps/web/.env.local` | web build; browser | Required by the Firebase configuration. Push messaging is not used; notifications are in-app. |
| `NEXT_PUBLIC_FIREBASE_APP_ID` | `apps/web/.env.local` | web build; browser | Required. |
| `NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID` | `apps/web/.env.local` | none | Optional. Analytics is not used. |
| `STORYBOOK_BASE` | build environment | `build-storybook` | `/brand/` for the hosting build. Unset in development. |
| `NEXT_PUBLIC_DEMO` | `apps/web/.env.local` | web build; browser | Optional, development only. `owner` starts demo mode (section 13). Ignored by a production build. |
| `GARMIN_KEY_ENCRYPTION_KEY` | functions environment | `connectGarmin`; the scheduled import | Required for Garmin connect and import. 32 random bytes, base64. Read at call time, never stored or logged. Interim, until Cloud KMS (ADR-007). Rotating it means re-encrypting every record. |
| `GARMIN_ALLOWED_UIDS` | functions environment | `connectGarmin` | Comma-separated Firebase uids allowed to connect Garmin (the owner only, D-082). Unset: production refuses every account, and the emulator allows all. Set it to the owner's uid before the first deploy that uses Garmin. |
| `FUNCTIONS_EMULATOR` | set by the Functions emulator | `connectGarmin` | Read only for the unset case of `GARMIN_ALLOWED_UIDS`. Never set in production. |
| `FIREBASE_DATABASE_EMULATOR_HOST`, `FIREBASE_AUTH_EMULATOR_HOST` | shell, when using emulators | `grant-owner` and `migrate-single-owner` scripts | Point the scripts at the emulators. The emulator ports are in `firebase.json` (database 9100, functions 5101). |
| `GCLOUD_PROJECT` or `FIREBASE_PROJECT_ID` | shell | `grant-owner` and `migrate-single-owner` scripts | The project. Defaults to `miles-still`. |
| `FIREBASE_DATABASE_URL` | shell | `grant-owner` and `migrate-single-owner` scripts | The database URL. Defaults to `https://<project>-default-rtdb.firebaseio.com`. |

`apps/web/next.config.ts` fails the build when a required value is missing, and names each one. `apps/web/.env.example` lists the names with blank values, including `NEXT_PUBLIC_DEMO`. The functions variables are described in `apps/functions/README.md`.

## 8. Dependencies

| Package | Version | Where | Why |
| --- | --- | --- | --- |
| `firebase` | 13.x | `packages/firebase`, `apps/web` | The browser SDK for Auth, the Realtime Database, and callables. |
| `firebase-admin` | 14.7.x | `apps/functions` (runtime) | The Admin SDK. Bypasses the rules, so functions do their own checks. |
| `firebase-functions` | 7.4.x | `apps/functions` (runtime) | Callables, the scheduled import, and the HTTP function for the agent API. |
| `esbuild` | 0.28.x | `apps/functions` (dev) | Bundles the functions into `lib/index.js` before deploy (ADR-021). |
| `tsx` | 4.23.x | `apps/functions` (dev) | Runs the `grant-owner` and `migrate-single-owner` scripts. |
| `@firebase/rules-unit-testing` | 6.x | `packages/firebase` (dev) | Runs the rules tests against the emulator. |
| `@phosphor-icons/react` | 2.1.x | `packages/core`, `apps/web` | Icons. |
| `@mantine/hooks` | 9.9.x | `packages/core`, `apps/web`, `apps/storybook` | `useDisclosure` for the shell's navigation toggle, and other hooks. |
| `@storybook/react-vite` | 11.0.x | `packages/core`, `packages/messaging` (dev) | Types for the stories. Other packages write their stories as plain objects, without it. |
| `vitest` | 5.1.x | Every package and app with tests (dev) | Unit tests. |
| `@milesstill/*` workspace packages | 0.1.0 | Internal | The domain split (HLD section 5). `apps/functions` lists the domain packages as dev dependencies, because the bundle contains them. |

**Java 21 or newer** is required to run the database emulator, which the rules tests use (D-068). `pnpm test:rules` finds a JDK 21 and starts the emulator on port 9100.

## 9. Testing

| Command | What it runs | Result (2026-12-31) |
| --- | --- | --- |
| `pnpm test` (`turbo run test`, then `scripts/check-boundaries.mjs`) | Unit tests in every package and app (table below), then the boundary check | Unit tests: 1,085 tests in 162 files, all passing. Boundary check: "Package boundaries OK (11 packages)". |
| `pnpm typecheck` (`turbo run typecheck`) | TypeScript across the packages and apps | Run with `turbo run typecheck test --continue`: 25 of 25 tasks successful, with the typecheck and test tasks for each package. The pnpm step that runs before each task printed network errors and was skipped (`npm_config_verify_deps_before_run=false`). |
| `pnpm test:rules` | Database and Storage rules tests against the emulators | **Not run in this pass.** The emulator needs JDK 21, and the local JDK is version 11. |
| `pnpm --filter @milesstill/functions build` | Bundles the functions | Not run in this pass. |
| `pnpm build:hosting` | Builds Storybook and the app and combines them | Not run in this pass. |

Unit tests by package (the test counts of the same run):

| Package or app | Files | Tests |
| --- | --- | --- |
| `shared` | 1 | 7 |
| `core` | 24 | 95 |
| `identity` | 4 | 12 |
| `training` | 49 | 311 |
| `messaging` | 2 | 7 |
| `media` | 5 | 27 |
| `wellbeing` | 6 | 34 |
| `garmin` | 9 | 100 |
| `race-day` | 11 | 89 |
| `firebase` | 15 | 94 |
| `functions` | 28 | 254 |
| `web` | 8 | 55 |

**Storybook.** `pnpm --filter @milesstill/storybook build-storybook` builds the stories for every package. The titles are `Package/Views/<Name>` and `Package/Components/<Name>`. The accessibility addon has not been run in a browser (OQ-H22).

**Functions.** The handlers run in unit tests against in-memory fakes of the database, Auth, the clock, and Garmin (a fake `fetch`). They have not run on the emulators (OQ-H20). The migration planner and runner (`apps/functions/scripts/migrateSingleOwner.ts`) are tested against in-memory fakes of the database and Auth.

## 10. Open items

The items below are gathered from the build notes. Each one names what needs a decision or a check.

**Setup, migration and deployment**

- The Google sign-in provider and the authorized domains must be set in the Firebase console. The code cannot check them, and it reports the problem when they are missing.
- The single-owner rules, functions and hosting have not been deployed to the live project. The migration has not been run against the production database (OQ-H30, `docs/development/deployment.md`). Run it after a backup, reading the dry run first.
- The deployment order is the migration, then functions, then database and storage rules, then hosting, then the owner signs in again (OQ-H27). `pnpm deploy` does not use this order, so the migration uses the separate commands in the runbook.
- `firebase.json` has no Auth emulator entry, so `--only auth` does not start it. Functions run on Node 24, and the standalone Firebase CLI bundles Node 20, so use `firebase-tools` from npm for the emulator (OQ-H20).
- The deployed functions folder needs its own `package.json` without workspace references (`apps/functions/README.md`). Not done.
- The lockfile check (`pnpm install`) needs the public registry on some machines: `pnpm install --registry=https://registry.npmjs.org/`.

**Verification not yet done**

- Functions and rules on the emulators, with the real Admin SDK transactions, ordered queries, and multi-location writes (OQ-H20). The migration's planner and runner are tested against in-memory fakes only.
- Storybook accessibility addon run on the views (OQ-H22).
- Visual check of the pages in a browser, at 360 px. The demo mode has not been clicked through for the single-owner pages.
- The log filter test for NFR-008 (OQ-H21).

**Decisions and data to confirm**

- Race event commenting starts off (D-089, OQ-H8).
- Logs keep the dominant heart-rate zone only (OQ-H9). The applied freeze is whole-log (OQ-H10).
- Time zones: "today" is the UTC day (OQ-H12).
- Garmin: key lifetime, the key-creation steps in the connect view, and the activity types (OQ-H24, OQ-H25).
- Plan description limit: the editor allows 1,000 characters, `savePlan` allows 2,000 (OQ-H17).
- The race pages read the whole race and every comment (OQ-H19).

**Code and design follow-ups**

- `planImport` still builds a log shape that nothing writes (OQ-H11).
- Two devices editing one run can lose an edit (OQ-H23).
- The public race reads, `getRacePublic` and `postRaceComment`, are the only callables with no sign-in (OQ-H19).
- Garmin key encryption: move to Cloud KMS, and re-encrypt every record (OQ-H7).
- Proposed ADRs that the build follows: ADR-007, ADR-008, ADR-012 (OQ-H28).
- Stale comments in `packages/firebase/src/paths.ts` describe the removed `status` and admin paths.
- Two entries in `packages/identity/package.json` export `./model/records` and `./model/users`, and no such files are in `packages/identity/src/model`. Check the entries, and remove them if nothing imports them.

**Accepted for the MVP.** None is open. The claim lag in `acceptInvitation`, the admin lock and the coach summary triggers were removed with the coach model (ADR-026).

**Agent API (D-124, ADR-025)**
- Photos are not in the API. Diary entries and injury updates are written without them.
- Drinks are not in the API. They are logged in the app only.
- `auditLog`, `idempotency` and `rateLimits` have no cleanup job, so they grow with use.
- The owner's own key is tried first, against the deployed `/api/v1/me/week`, before a key is used by an agent.
- No MCP server. The same routes can carry one later.

### Strength sessions (D-123)

A strength session is recorded at `strengthSessions/{uid}/{date}/{sessionId}`. The owner writes manual sessions under the rules. Functions write Garmin sessions. A Garmin session keeps the Garmin id and the activity type key it came from, and the owner cannot change it.

The importer searches Garmin's `fitness_equipment` parent type as well as `running`, and sends each strength activity through `toStrengthSession`. A strength search that fails does not stop the runs from importing (the child key is not confirmed on a live account, OQ-28).

## 11. Cloud Functions

The functions are in `apps/functions`. They are described in `apps/functions/README.md`, and the build notes `docs/development/notes/functions.md` and `functions2.md` (their headers say what has changed). Each callable runs in this order: its access rule (`policy.ts`), its input check (`validate.ts`), then its work. Errors use these codes: `unauthenticated` (no sign-in), `permission-denied` (not the owner, or not allowed for the key), `failed-precondition` (the state does not allow it), `not-found` (an id that does not exist, or a link that is not live), `resource-exhausted` (rate limit), and `invalid-argument` (input).

### 11.1 Callables

The contracts are in `packages/<domain>/src/contracts.ts`. The browser adapters and the handlers use the same contract. Every callable except the two follower callables is `owner` in `policy.ts`.

| Callable | Access | Input | Output | What it does |
| --- | --- | --- | --- | --- |
| `savePlan` | Owner | `{ startDate, endDate?, description?, workouts }` | `{ savedAt, workoutCount, clearedRunCount }` | Writes `plan/{uid}` and the workouts, in one update. The end is the race date when there is a race (ADR-027). Removes a stored workout that is no longer in the plan, and clears the match of a run that pointed to it (D-126). Workout dates must be inside the plan's dates. Ids are unique. |
| `saveRaceEvent` | Owner | `{ name, date, notes?, units?, goalDistanceMetres?, goalPaceSecondsPerKm?, shareFields?, commentsEnabled?, active? }` | The race, with `linkId` | Saves `race/{uid}` and its link (`raceLinks/{linkId}`), in one update. The first save creates the link, and later saves keep it. Sets the plan's end to the race date when there is a plan. A blank note is cleared. `units`, the goal and the sharing choices are kept when left out, and cleared by `null` (D-120). Commenting starts off on create (D-089). Check-ins are kept. |
| `setCommenting` | Owner | `{ commentsEnabled }` | `{ commentsEnabled }` | Turns follower comments on or off. |
| `hideComment` | Owner | `{ commentId, status: visible \| hidden }` | `{ status }` | Hides or shows a follower comment. A deleted comment is refused. |
| `postRaceComment` | Public | `{ linkId, authorName, text }` | `{ commentId, createdAt }` | Live link, commenting on, rate limit, then a visible comment. A refused comment writes nothing. |
| `getRacePublic` | Public | `{ linkId }` | `PublicRace` | Only the shared fields, shared check-ins (without `source`), and visible comments. Not live: `not-found`. |
| `connectGarmin` | Owner, in `GARMIN_ALLOWED_UIDS` | `{ apiKey }` | `{ status }` | Checks the key with Garmin, encrypts it, writes the key and `garminStatus`. A refused key stores nothing. |
| `disconnectGarmin` | Owner | none | `{ status }` | Deletes the key and sets `disconnected`. Keeps the last import time. |
| `getAttachmentUrls` | Owner | `{ athleteId, paths }` (1 to 8). `athleteId` is the owner's uid. | `{ urls: { [path]: { url, expiresAt } } }` | The caller must be the owner, and each photo must be in the owner's folder. Returns a 15-minute V4 signed URL for each, or refuses all of them with one message. |
| `createAgentKey` | Owner | `{ name, scopes, lifetimeDays? }` | `{ keyId, key, expiresAt }` | Makes a key: a random 256-bit secret, stored as its SHA-256 hash, with the index entry, in one update. `key` is returned once. Refuses a scope the app does not know, a lifetime off the list, and an eleventh live key. |
| `listAgentKeys` | Owner | none | `{ keys }` | The owner's keys, newest first, without the hash or the secret. |
| `revokeAgentKey` | Owner (own key) | `{ keyId }` | `{ revokedAt }` | Sets `revokedAt`. The key stops working on its next request. Another key reads as not found. |

**Removed callables** (ADR-026, ADR-027): `submitApplication`, `decideApplication`, `setRoles`, `setStatus`, `createInvitation`, `revokeInvitation`, `getInvitationPreview`, `acceptInvitation`, `endRelationship`, `assignPlan`, `removePlan`, `deleteDraft`, and the coach profile and conversation callables. `savePlan` is the only plan writer.

### 11.2 Triggers and the scheduled import

There are no database triggers. The only scheduled function is the import, and the only notification it writes is the import notice.

| Function | Trigger | What it does |
| --- | --- | --- |
| `importGarminActivities` | Every 60 minutes, 540-second timeout | Imports each account whose `garminStatus.state` is `connected`. Up to three at a time. Each account in its own try and catch. Writes the import notice for the runs it adds. |

**Import notice.** One notice for each import that adds runs. Its text says one run was imported, or how many runs were, and links to the run (a single run) or to the week view (several). Notifications are never sent to anyone else, and they do not collapse.

**Garmin import rules.** The range is the last successful import minus two days, or the last 14 days for a first import, to tomorrow (UTC). A new activity becomes a `garmin` log, with its import as `original`. A known activity goes through `applyImport`: an edited log keeps the owner's values and match, and an unedited log follows Garmin and refreshes `original` (D-085). A run that changes nothing is not written. A success sets `lastImportAt` and clears the last failure, only while the status is still `connected`. A refused key (401 or 403, or a key that cannot be read) sets `needs-reconnect` and stops. A rate limit records nothing, and the next run tries again. Logs and reasons never hold the key, a token, or a response body.

**Garmin key record.** `private/garmin/{uid}` holds AES-256-GCM ciphertext, a random 12-byte IV, and a 16-byte auth tag. The owner's uid is the additional authenticated data. The record names its key source as `kmsKeyName: "env:GARMIN_KEY_ENCRYPTION_KEY"`, and `wrappedDataKey` is empty. A KMS-wrapped key must be readable alongside this form when the KMS change lands (OQ-H7).

**Race comment rate limit.** Per link: five comments in any ten minutes, and twenty in any 24 hours. A sliding window kept in `raceCommentLimits/{linkId}` (at most 20 entries, for 24 hours). The check and the write are one transaction, so two posts at the same moment cannot both pass (RISK-008).

**Garmin state changes.** `connect` gives `connected` from any state. `disconnect` gives `disconnected` from any state. `auth-failed` moves `connected` to `needs-reconnect` and leaves other states alone, so a late failure cannot reconnect a disconnected account. A successful import changes only `lastImportAt`. Only `connected` accounts are imported (ADR-019).

### 11.3 The agent API

`api` (`apps/functions/src/api/http.ts`) is one HTTP function, reached at `/api/v1/...` through the Hosting rewrite of `/api/**` (`firebase.json`). It sets no CORS headers. Each request goes through one pipeline (`router.ts`): match the route, or 404 → authenticate the key (`auth.ts`), or 401 or 403 → check the route's scope, or 403 → check the per-key limit (`ratelimit.ts`, 429 with `Retry-After`) → for a write with an `Idempotency-Key`, claim it, or replay the stored answer (`idempotency.ts`) → run the handler → record the outcome in `auditLog/{uid}` (`audit.ts`), with the key id, the route, the status and the time, never the body or the key.

A key is accepted only while the owner claim is held, checked with the Admin SDK on each request. Scopes are the ones the key was made with. There are twelve scopes: `plan:read`, `plan:write`, `runs:read`, `runs:write`, `strength:read`, `strength:write`, `diary:read`, `diary:write`, `injuries:read`, `injuries:write`, `race:read` and `race:write` (`packages/identity/src/model/agentKeys.ts`).

Every route is under `/v1/me`, and it acts for the key's owner. The routes (`apps/functions/src/api/routes.ts`):

| Route | Scope | Handler and notes |
| --- | --- | --- |
| `GET /v1/me/plan` | `plan:read` | The one plan. |
| `PUT /v1/me/plan` | `plan:write` | `savePlan`, the same callable the app saves with. |
| `GET /v1/me/week?from&to` | `plan:read` | Planned workouts in the range. |
| `GET /v1/me/logs?from&to` | `runs:read` | Run logs in the range. |
| `POST /v1/me/logs` | `runs:write` | A manual run (`validateRunLog`, not in the future). |
| `PATCH` / `DELETE /v1/me/logs/{date}/{id}` | `runs:write` | Manual runs only. A Garmin run is refused. |
| `GET /v1/me/strength?from&to` | `strength:read` | Strength sessions in the range. |
| `POST /v1/me/strength`, `PATCH` / `DELETE /v1/me/strength/{date}/{id}` | `strength:write` | Manual sessions only (`validateStrengthInput`). |
| `GET /v1/me/diary?from&to` | `diary:read` | Diary entries in the range. |
| `PUT /v1/me/diary/{date}` | `diary:write` | A diary entry. An empty entry removes the day's entry. |
| `GET /v1/me/injuries` | `injuries:read` | The owner's injuries. |
| `POST /v1/me/injuries`, `POST .../{id}/updates`, `POST .../{id}/heal` | `injuries:write` | Injury lifecycle (`reportInjury`, `updateInjury`, `healInjury`). No change once healed. |
| `GET /v1/me/race` | `race:read` | The one race. |
| `PUT /v1/me/race` | `race:write` | `saveRaceEvent`, the same callable the app saves with. |
| `POST /v1/me/race/check-ins` | `race:write` | A manual race check-in, with an optional place. |

Twenty routes in all. The coach routes (`/v1/coach/*`) and the message and run-comment routes are removed. A key is never accepted for claim changes, Garmin connection or disconnection, or key management.

## 12. Domain views

The views are in the domain packages (`packages/<domain>/src/views/<Name>/`). Each one takes its data through ports and its links and callbacks as props. The route file is one line, except the pages that read a query parameter, which are client pages in `Suspense`. Each view has a story with in-memory ports. The states are listed from the build notes, and each view's story file has the current set. "Not mounted" means that no page renders the view now, although the view is still exported. Views marked removed were deleted with the coach model (ADR-026).

| ID | View | Route | Package | States |
| --- | --- | --- | --- | --- |
| V-01 | `SignInView` | `/sign-in/` | identity | Signed out, signing in, error (sign-in messages, section 3.2) |
| V-02 | `AccountView` | `/app/account/` | identity | Default, no profile yet, loading, error. The distance unit choice (miles or kilometers). The agent access panel (D-124). |
| V-03 | `PrivateSiteView` | Shell, for a signed-in account without the owner claim | identity | The private-site page, with sign out. Replaces the earlier account status page. |
| V-04, V-05, V-06 | Apply, admin applications, admin users | — | identity | Removed (ADR-026) |
| V-07 to V-11 | Invitation, coach invitations, coach athletes, coach profile, public coach profile | — | coaching | Removed (ADR-026). The package is gone. |
| V-12 | `WeekPlanView` | Removed. The week on `/app/` is `ThisWeekSection`, in `TrainingView`. | training | — |
| V-13 | `LogRunView` | `/app/log/?w=` | training | Default, from a planned run, planned run not found, saved, loading, error |
| V-14 | `ImportedRunView` | `/app/log/?l=` | training | Imported with edits, imported unedited, manual run, not found, loading, error |
| V-15 | `ProgressView` | Removed. The progress on `/app/` is `PlanProgressSection`, with the week strip (V-37). | training | — |
| V-16 | `CoachPlansView` | — | training | Removed (ADR-026) |
| V-17 | `PlanEditorView` | `/app/plan/` (through `PlanView`, C-07) | training | New plan, adding a workout, editing, validation errors, saving, saved, save error, not found, loading, error. The race date shows as the end, read only, when there is a race. |
| V-18, V-19 | Templates | — | training | Deferred (D-075). Not built. |
| V-20, V-21 | `ConversationView`, `CommentThreadView` | — | messaging | Removed (ADR-026: messages and run comments) |
| V-22 | `NotificationsView` | The bell in the shell header | messaging | Unread, empty, loading, read error. Import notices only (ADR-027). |
| V-23 | `GarminView` | `/app/garmin/` | garmin | Connected, connected with no import yet, key expiring soon, not connected, not connected after a failure, needs reconnect, loading, load error, connecting, connect refused, disconnect failed |
| V-24 | `RaceEditorView` | `/app/race-day/` | race-day | New race, saved with link, ended race, moderation with hidden comments, loading, error |
| V-25 | `RaceFollowerView` | `/race/?t=` | race-day | Loading, live race, comments off, not found, ended, rate limited, posting a comment |
| V-26 | `RunListView` | Removed (not mounted) | training | — |
| V-27 | `GarminStatusView` | Not mounted | garmin | Connected, needs reconnect, not connected, loading, load error, card only |
| V-28 | `InjuriesView` | Under the day's form, on `/app/check-in/` | wellbeing | Default, no injuries, loading, error. Report form inside. |
| V-29 | `InjuryDetailView` | In place of the check-in, from V-28 | wellbeing | Open, healed, not found, loading, error |
| V-30 | `CheckInDay`: `DiaryFields`, `DrinkField`, `WeightField`, one Save | `/app/check-in/`, one day | apps/web, training, wellbeing | Blank day, a day with an entry, a day outside the trend window (drinks and weight read only), invalid drinks or weight, saved, a part not saved, loading, error |
| V-31 | `DayNotesView` | Removed | training | — |
| V-32 | Recent days (in `CheckInView`) | `/app/check-in/`, the last fourteen days | apps/web | With entries and photos, no entries (shows nothing), loading, error |
| V-33 | `StrengthLogView` | `/app/strength/` | training | See its story file. Added with D-123. |
| V-34 | `DrinksView` | Under the check-in, on `/app/check-in/` | wellbeing | Default, nothing logged, loading, error. The twelve-week chart; the count is entered on the day's form. |
| V-35 | `WeightView` | Under the drinks, on `/app/check-in/` | wellbeing | Default, nothing recorded, loading, error. The twelve-week line chart; the weigh-in is entered on the day's form. |
| V-36 | `WorkoutDetailView` | `/app/workout/?w=` | training | Loading, not in the plan, not logged yet, rest day, on plan, longer, shorter, cut short (with a link to how it felt), zone differs, loading error |
| V-37 | `PlanWeekStrip` (in `PlanProgressSection`, and the front page sample) | `/app/` (progress) | training | Selectable, read only, nothing planned, this week |

Shared components: `AttachmentPicker` and `AttachmentGallery` (media), `SeverityBadge` and `SeverityPicker` (wellbeing), `RunNotes` (training), which holds the run's photos, and `RaceCountdown` (training), which shows on `/app/` and on the plan editor. `DiaryFields` (training), `DrinkField` and `WeightField` (wellbeing) are the check-in's controlled fields, and `WeekEntryCard` (training) is a week's card.

Composition views in `apps/web/src/views/`:

| ID | View | Route | Combines | States |
| --- | --- | --- | --- | --- |
| C-02 | `LogEntryView` | `/app/log/` | V-13, V-14 | Form, saved (the saved date, back to this week, add another run), imported, not found. A run's notes are saved after the run, so a notes failure never makes a second run. |
| C-03 | `ShellView` | Every `/app/` page | V-22, V-03 | Loading, private-site page, normal shell. Sections: Training and Account. |
| C-04 | `LandingView`, `SiteHeader` | `/` and the public header | none | The front page advertises one runner's race: the text-only hero, the product screens (plan, check-in and race page), what is different, the facts, and the closing band. Footer links to Why Miles Still and log in. Terms and privacy are not built. |
| C-06 | `WhyMilesStillView`, `SiteHeader` | `/why-miles-still/` and the public header | none | The story page (FR-024): the page header, the story, the beliefs, the runner's voice, the people who follow the race, and the closing band. |
| C-07 | `PlanView` | `/app/plan/` | V-17 | The one plan, edited in place. |
| C-08 | `CheckInView`, `CheckInDay` (`apps/web/src/views/CheckIn/`) | `/app/check-in/` | V-30, V-32, V-28, V-29, V-34, V-35 | The day's form with one Save, the recent days, the injuries, and the drinks and weight charts under them. Drinks and weight are read only for a day older than twelve weeks. `/app/diary/` redirects here. |

The earlier composition views C-01 (the coach's athlete page) and C-05 (the check-in page) are removed. Their parts are in the views above.

## 13. Demo mode

Demo mode runs the whole app on in-memory data, with no Firebase (D-077). It is for development only.

- **Turn on.** `?demo=owner` sets demo mode for the tab (kept in `sessionStorage` under `milesstill.demo`). `?demo=off` clears it, and turns demo off for that load. Without a URL value: the remembered setting, then `NEXT_PUBLIC_DEMO`, then off. The only demo role is `owner` (`apps/web/src/demo/accounts.ts`).
- **Production.** `demoModeFrom` returns `off` when `NODE_ENV` is `production`. The demo ports load through a dynamic import that a production build does not reach. `apps/web/src/demo/mode.test.ts` checks this.
- **Account.** Alex Chen (`athlete-alex`) is the owner. The other demo accounts of the earlier build are removed.
- **Switch.** The header badge shows the demo owner, and "Turn demo off" goes to `/?demo=off`. Sign out in demo mode clears the tab's setting and goes to `/`.
- **Photos in the demo.** The media port is in memory: an uploaded photo is kept as a `data:` link for the tab, and a photo from a seed is a drawn sample (two ridge lines and a sun). No photograph is shipped.
- **Public page.** `/race/` uses the in-memory race port in demo mode.
- **Consistency.** `apps/web/src/demo/seeds.test.ts` checks that the seed data agrees across packages, with the owner's id.
- **Bundle.** After `next build`, the messaging, identity, and demo UI strings are absent from the output. The training demo seed is marked pure, so a production build drops it. Not re-checked in this version.

## 14. Change log

| Date | Version | Change |
| --- | --- | --- |
| 2026-12-20 | 0.1 | First version: sign-in, sign-out, profile creation, routes, security rules and their tests, configuration. |
| 2026-12-20 | 0.2 | Signed-in shell and routes under `/app/`: a route registry drives navigation, access, and placeholder pages (section 2, HLD 7.1, ADR-018). Roles read live from `users/{uid}/roles`. Development role override with `?roles=`. The Role type moved to `@milesstill/identity`. Test counts updated. |
| 2026-12-20 | 0.3 | Plan templates deferred (D-075). The admin templates page is not in the navigation. The route registry marks it deferred. |
| 2026-12-20 | 0.4 | The built MVP, folded in from the build notes. §2: all routes as built, the account status and the shell. §3.4: account status. §5: rules by area, the claim checks, the suspended owner. §6: field limits as assumptions. §7 and §8: configuration and dependencies. §9: test counts. §10: open items. New §11 (functions), §12 (domain views), §13 (demo mode). Matches HLD 0.13 and ADR-019 to ADR-023. |
| 2026-12-21 | 0.5 | The front page and the brand on public pages. Logo drawn from `docs/brand/logo/` through generated data (`scripts/build-logo-data.mjs`, tested against the files). New core components: `Wordmark`, `BrandMark`, `DuskRidge`. Tokens: `rule`, `brandViolet`, and the `--milesstill-*` CSS variables. The header and the front page use the same column. |
| 2026-12-21 | 0.6 | Front page rebuilt: one page column for the header, sections and footer; animated hero scene (`HeroScene`, reduced motion shows the final frame); a sample Training progress section (`PlanProgressPreview`, fixed sample data); CTA never disabled; footer links only to pages that exist. `DuskRidge` removed. `ghostOnInk` moved to core (`ink.ts`). |
| 2026-12-21 | 0.7 | Hero scene: yellow sun behind the far ridge (D-113), horizontal pan in on load, thicker trail. The scene is a single component with a story, and it is decorative only. |
| 2026-12-21 | 0.8 | Hero timings: the pan takes 3.2 s, then the sun rises. Both end within five seconds (tested). |
| 2026-12-21 | 0.9 | Hero timings: the trail draws over 4.4 s, and the sun rises linearly once the pan has settled. |
| 2026-12-22 | 0.10 | Units (D-120): `users/{uid}/preferences` (section 4.3), the unit and goals on `saveRaceEvent`, and the Account view's unit choice. |
| 2026-12-22 | 0.11 | The front page sells the product (D-121) and the story moves to `/why-miles-still/` (C-06, FR-024). `ProductFrame` frames the product screens. |
| 2026-12-24 | 0.12 | Strength training (D-123): `strengthSessions` (rules, section 5), the strength validation (section 6), Garmin import of strength sessions (section 11.2), the route `/app/strength/` (V-27). |
| 2026-12-24 | 0.13 | Agent access (D-124, D-125, ADR-025): the `api` HTTP function and its routes (section 11.3), the agent key callables (section 11.1), the Account view's Agent access panel (section 2), the server-only key and bookkeeping paths (section 5, rule 7), and the race check-in limits now the same in the client and the rule (section 6). |
| 2026-12-25 | 0.14 | Remove a plan from an athlete, and delete a draft (D-126): the `removePlan` and `deleteDraft` callables (section 11.1), the two DELETE routes (section 11.3), and the Coach plans screen's remove and delete actions. Matched runs keep their runs and lose their match. |
| 2026-12-21 | 1.0 | Internal name and repository corrected to `milesstill` (D-119): the `@milesstill/*` packages, the root package, the `milesstill.demo` session key, and the repository. |
| 2026-12-21 | 1.0 | Hero scene reduced to line art: the sun is static, the trail is removed, and the only animation is the ridges' endless slow scroll, animated on the compositor, with a pause control and no motion under reduced motion (D-114). |
| 2026-12-21 | 1.1 | Web app manifest, install icons and Apple icon, iOS home screen metadata, and `scripts/build-app-icons.mjs` (section 2, D-115). |
| 2026-12-21 | 1.2 | Check-in, injuries and photos (D-116 to D-118, ADR-024). New packages `media` and `wellbeing`, Storage rules and the photo rules, `getAttachmentUrls`, the injury triggers and notices, the Health tab, and Garmin-first logging (an import takes over a matching manual log). Sections 2, 5, 6, 7, 9, 11, 12 and 13 updated. |
| 2026-12-31 | 1.3 | The single-owner build (D-127, ADR-026, ADR-027). Access is the owner claim, read from the ID token and checked by the rules and the functions. Sections 2 (routes and the shell), 3 (the owner claim), 4 (the profile), 5 (rules by area and the Storage rules), 6 (field limits for the plan, the race and the diary), 7 (configuration and script variables), 9 (test counts for this run, and the rules tests not run), 10 (open items), 11 (callables, the import notice, the agent API routes and scopes), 12 (views, with removed views marked), and 13 (demo mode) updated. The migration has not been run against production. |
| 2026-12-31 | 1.4 | Drinks, logged and charted (FR-028): `drinks/{uid}/{date}` with its rules, the `DrinksPort` in wellbeing, the drinks log and the last-twelve-weeks chart under the diary list (V-34), and the demo drinks. Not in the agent API. Sections 2 (the diary route), 5 (rules), 6 (field limits), 12 (views) and 13 (demo) updated. |
| 2026-12-31 | 1.5 | Weight check-in (FR-029): `weights/{uid}/{date}` with its rules, the `WeightPort` in wellbeing, the weight log and the twelve-week line chart under the diary list (V-35), shown in lb with miles and kg with kilometres, and the demo weights. Not in the agent API. Sections 2 (the diary route), 5 (rules), 6 (field limits), 12 (views) and 13 (demo) updated. |
| 2026-12-31 | 1.6 | Weight is entered and shown in pounds and ounces (FR-029), not by the distance unit. The stored value is still kilograms in `weights/{uid}/{date}`, now to the gram instead of 0.1 kg, so an ounce reads back exactly. The rule and existing records are unchanged. Sections 6 (field limits) and 12 (views) updated. |
| 2026-12-31 | 1.8 | The check-in: one daily form at `/app/check-in/` (C-08, V-30), with one Save for the diary entry, the drinks and the weight, the recent days, and the injuries and trends under it. Drinks and weight are entered on that form, and only for the last twelve weeks; the drinks and weight views (V-34, V-35) are charts. `/app/diary/` redirects to it. The race follower's check-ins are called updates. Workout detail at `/app/workout/?w=` (V-36). The Plan page's and Training's By week lists are the week strip (V-37). The training views that nothing mounted are removed (V-12, V-15, V-26, V-31). |
| 2026-12-31 | 1.7 | The front page's hero is text only: its Open the app button is removed, and the one action is repeated between the sections and in the closing band (`Hero` takes no action). The test counts two actions. |
