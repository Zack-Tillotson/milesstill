# Detailed Level Design: Miles Still

| | |
| --- | --- |
| **Status** | Draft v0.4. The built MVP: sign-in, the shell and routes, identity, coaching, training, messaging, Garmin, Race Day, the functions, the rules, and demo mode. Open items are in section 10. |
| **Version** | 0.4 |
| **Date** | 2026-12-20 |
| **Requirements** | `docs/prd.md` (FR-001 to FR-019), `docs/features.json` |
| **Architecture** | `docs/high-level-design.md` (sections 7, 8, 9, 10, 12, 14a) |

---

## 1. Scope of this version

This version describes the build as it stands. It covers:

- **Sign-in and profile** (FR-012, FR-013): sections 3 and 4.
- **The shell and routes** (FR-013 and the rest): section 2, and the routes in HLD 7.1.
- **Security rules** for the database, with tests: section 5.
- **Validation, configuration, and dependencies**: sections 6 to 8.
- **Testing and open items**: sections 9 and 10.
- **The Cloud Functions** (callables, triggers, scheduled import): section 11.
- **The domain views**, with their states: section 12.
- **Demo mode**: section 13.

Requirement status is in `docs/features.json`. FR-001 (templates) is deferred (D-075). FR-002 to FR-019 are built, except FR-005 and FR-015, which are partial (see the `status_note` in `features.json`).

## 2. Routes and navigation

The route registry (`apps/web/src/navigation/routes.ts`) lists every page. The table below is the set of pages as built. The full list, with roles and requirements, is in HLD section 7.1.

| Route | Who can see it | What it shows | Redirects |
| --- | --- | --- | --- |
| `/` | Anyone | The public front page (`apps/web/src/views/Landing/`): a text hero (the promise, who it is for, and the log-in and apply actions) with the dusk scene behind it; how it works; the plan, check-in and coach screens (`ProductShowcase`, `ProductFrame`); what is different; plain facts; a coaches section; and a closing band. Header: **Log in** when signed out, **Open app** when signed in. A skip link goes to the content. | None. A signed-in user still sees the front page. |
| `/why-miles-still/` | Anyone | The story (`apps/web/src/views/WhyMilesStill/`): what the app is for, the beliefs, the coach's voice, and the people behind the athlete. No sign-in. Its own metadata. | None (FR-024). |
| `/sign-in/` | Anyone | The Google sign-in button (V-01). | Signed in: to `/app/`. |
| `/invite/?i=` | Anyone with the link | The invitation: preview, then accept when signed in (V-07). | None. |
| `/race/?t=` | Anyone with the link | The Race Day follower page (V-25). | None. |
| `/coaches/?c=` | Anyone with the link | A coach's public profile (V-11). | None. |
| `/app/` | Athlete | This week's planned workouts (V-12). | Signed out: to `/sign-in/`. |
| `/app/check-in/` | Athlete | Check-in (C-05): the day's note with photos (V-30), and injuries (V-28), which open in place (V-29). | As `/app/`. |
| `/app/strength/?d=` and `?s=` | Athlete | Log a strength session by hand (`d`: the day), or change one (`s`): a time, and optionally a name, zone, sets and reps (V-27). | As `/app/`. |
| `/app/log/?w=` and `?l=` | Athlete | Add a run by hand (V-13), or an existing or imported run (V-14) with its comments and photos (C-02). Not in the navigation. | As `/app/`. |
| `/app/messages/` | Athlete | Conversation with the coach (V-20). | As `/app/`. |
| `/app/garmin/` | Athlete | Connect, status, disconnect Garmin (V-23). | As `/app/`. |
| `/app/race-day/?e=` | Athlete | Race events, sharing, check-ins, comment moderation (V-24). | As `/app/`. |
| `/app/coach/` | Coach | Athletes and who needs attention (V-09). | As `/app/`. |
| `/app/coach/athlete/?a=&t=` | Coach | One athlete: week, progress, runs, health, messages, Garmin status, end coaching (C-01). `t` opens a tab. | As `/app/`. |
| `/app/coach/plans/?p=` | Coach | Plan list and assignment (V-16), and the plan editor (V-17). | As `/app/`. |
| `/app/coach/invitations/` | Coach | Create and revoke invitations (V-08). | As `/app/`. |
| `/app/coach/profile/` | Coach | The coach's profile and pricing (V-10). | As `/app/`. |
| `/app/admin/users/` | Admin | Users, roles, suspension (V-06). | As `/app/`. |
| `/app/admin/applications/` | Admin | Coach applications (V-05). | As `/app/`. |
| `/app/admin/templates/` | Admin | A placeholder. Templates are deferred (D-075). | As `/app/`. |
| `/app/account/` | Any signed-in user | Account details, the distance unit (D-120), agent access (D-124), and sign-out (V-02). | As `/app/`. |
| `/app/apply/` | Any signed-in user | Apply for a coach account (V-04). | As `/app/`. |
| `/brand/` | Anyone | Storybook: the brand and component library. | None. |

A role the user lacks shows "not available to your account" inside the shell. A pending or suspended account sees the status page (section 3.4) in place of the app.

Routes are static pages (ADR-003). Each route is pre-rendered, and decides what to show in the browser, after it knows who is signed in.

**Signed-in shell.** Every `/app/` page is wrapped by one shell (`src/views/Shell/ShellView.tsx`, C-03). It waits until the user's roles and account status are both known. It sends a signed-out visitor to `/sign-in/`, builds the side navigation from the registry and the user's roles, shows the athlete bottom bar on phones when the user is an athlete, and replaces a page the roles do not allow with a "not available" view. It shows the notifications bell (V-22) and the account menu, with Account and Sign out.

**Roles in the browser.** The shell reads `users/{uid}/roles` through a live subscription (`subscribeToRoles`). A read error gives no roles, so a failure never grants access. The database rules allow a user to read only their own roles and never write them (section 5).

**Development role override.** To test an area that the owner's account does not hold, add `?roles=coach,athlete` to a development URL. The choice lasts for the browser tab. `?roles=` clears it. The code is removed from production builds, and the shell shows a "Dev roles" badge while it is active. Demo mode ignores `?roles=` (section 13).

**Header states**

| Auth status | Header button | Points to |
| --- | --- | --- |
| `loading` | Log in (outlined) | `/sign-in/`. Never disabled, so it works before the state is known. |
| `signed-out` | Log in (outlined) | `/sign-in/` |
| `signed-in` | Open app | `/app/` |

**Installable app.** `apps/web/app/manifest.ts` builds `/manifest.webmanifest` at build time (`dynamic = "force-static"`). `apps/web/src/manifest.test.ts` checks it: the app opens at `/app/` with scope `/`, the colors are the brand ink and match the page's theme color, every icon exists at the size the manifest says, there is a 192 px, a 512 px and a maskable icon, and every shortcut is a real route in the registry. Chrome's own check (`Page.getInstallabilityErrors`) reports no errors on the built site. The icons are `apps/web/public/icons/icon-192.png`, `icon-512.png` and `icon-maskable-512.png`, and `apps/web/app/apple-icon.png`. `node scripts/build-app-icons.mjs` renders them from `docs/brand/logo/icon-mi-ink.svg`, using the copy of `sharp` that Next.js installs.

## 3. Authentication

### 3.1 Auth states

The browser holds one of three states: `loading` (the first state, until Firebase reports the current user), `signed-out`, or `signed-in`. Nothing is decided on the server, because the server cannot know who is signed in. Pages show a neutral state while loading.

### 3.2 Sign-in

1. The user presses **Continue with Google** on `/sign-in/`, or **Log in** on the landing page.
2. A Google sign-in window opens, with `prompt: select_account`, so a shared browser does not reuse the last account.
3. On success, the auth state becomes `signed-in`, and the sign-in page sends the user to `/app/`.
4. On first sign-in, the user's profile is created (section 4). This runs on every sign-in and is a no-op after the first.

**Sign-in errors** shown to the user (from `describeSignInError`):

| Firebase code | Message shown | Notes |
| --- | --- | --- |
| `auth/popup-closed-by-user`, `auth/canceled-popup-request` | (none) | Closing the window is not an error. |
| `auth/popup-blocked` | Your browser blocked the sign-in window. Allow pop-ups for this site and try again. | |
| `auth/network-request-failed` | Couldn't reach Google. Check your connection and try again. | |
| `auth/unauthorized-domain` | Sign-in isn't set up for this web address yet. | A set-up problem: the domain is not in Firebase's authorized domains. |
| `auth/operation-not-allowed` | Google sign-in isn't turned on for this project. | A set-up problem. |
| `auth/user-disabled` | This account has been suspended. | Shown if Firebase Auth disables the account. An admin suspends an account with `setStatus` (section 3.4). |
| Anything else | Couldn't sign you in. Try again. | |

### 3.3 Sign-out

**Sign out** on `/app/` signs the user out and returns them to `/`.

### 3.4 Account status

The browser also reads `users/{uid}/status` live. The value is `active`, `suspended`, or `pending`. No value means a new account. The auth provider exposes it as `accountStatus` and `accountStatusReady`. (`status` is the sign-in state, so the account status has its own name.)

| Status | What the shell shows |
| --- | --- |
| `pending` | The status page: "Your coach application is waiting for an admin". The app is replaced. |
| `suspended` | The status page: "Contact the owner of Miles Still to ask about it." The app is replaced. |
| No value (new account) | The normal shell: the account pages and "Become a coach". The bell and the Account item are hidden. |
| `active` | The normal shell. |

A read error gives no value, so the shell shows the normal shell. The server still refuses every call and every rule that needs the role or an active status, so a failed read grants nothing. The shell waits for roles and status before it shows a page, so a suspended user never sees a page flash.

A suspended account can still complete Google sign-in. Suspension revokes its refresh tokens, so the session ends at the next refresh. The status page explains the state.

## 4. The user profile

### 4.1 Record

Path: `users/{uid}/profile`

| Field | Type | Required | Rule |
| --- | --- | --- | --- |
| `displayName` | string | yes | 1 to 100 characters. Taken from the Google account, or from the part of the email before `@`. |
| `email` | string | yes | 1 to 254 characters. The verified Google email. |
| `photoURL` | string | no | Up to 2048 characters. Omitted when the Google account has no photo. |
| `createdAt` | number | yes | Set by the database's server timestamp. Written once; it cannot change. |

### 4.3 Preferences

Path: `users/{uid}/preferences`. Written by the owner from the Account view (D-120).

| Field | Type | Required | Rule |
| --- | --- | --- | --- |
| `units` | string | yes | `mi` or `km`. Miles when nothing is stored. Any other value is refused by the rules, and a bad stored value reads as the default. |

The owner writes it directly, without a function, since the rules check the owner, the value and a suspended account. Admins can read it through the user list, as they can read the profile. Coaches never read it: a coach sees an athlete's runs in the coach's own unit.

Roles and status are **not** in this record. Only server code may write them (HLD section 8), and they will be stored under `users/{uid}/roles` and `users/{uid}/status`, which the owner cannot write.

### 4.2 Creation

`ensureUserProfile` checks whether the profile exists. If it does, nothing is written. If it does not, the profile is created from the Google account. A missing email is an error, because the profile cannot be valid without one. A failure to create the profile is logged and does not sign the user out.

A suspended owner cannot write the profile (section 5). A new account has no status claim yet, so its first sign-in still creates the profile.

## 5. Security rules

The rules are in `database.rules.json`. The full list of paths and rules is in `docs/development/notes/rules.md`. Their principles:

1. **Closed by default.** `.read` and `.write` are `false` at the root. A path with no rule is refused.
2. **Access by claim.** A role rule checks the claims: `auth.token.roles.<role> === true` and `auth.token.status === 'active'` (ADR-023). The rules never read the database copies of roles or status to decide access.
3. **Owner or participant only.** A user reads their own records. An athlete and their coach read the athlete's records, and only while the relationship is `active`. The rules check the relationship, so an ended one grants nothing.
4. **Server-owned paths are written by functions.** Roles, status, applications, invitations, relationships, `athleteCoach`, summaries, assigned plans, drafts, the Garmin key, race links, and comment limits have no client write. The Admin SDK bypasses the rules, so the function is the check (HLD section 8).
5. **Shape enforced where the client writes.** Profiles, coach profiles, manual logs, messages, comments, check-ins, notes, injuries and their updates, photos, and notification read and dismissed times are checked for fields, types, and lengths.
6. **Sent records are kept.** Messages and log comments can be created, but not edited or deleted. Garmin logs cannot be deleted from the client. The `original` of an import is fixed once set.
7. **Agent keys and their bookkeeping are server-only.** `private/agentKeys`, `private/agentKeyIndex`, `auditLog`, `idempotency` and `rateLimits` have no client rule. Every client read and write is refused, the owner's included. The API's functions check the key themselves and use the Admin SDK (D-124, D-125, ADR-025).

**Rules by area** (summary; the full list is in `rules.md`):

| Area | Read | Write from the client |
| --- | --- | --- |
| Profile, roles, status | The owner. Admins read `users` for the user list. | Profile: the owner, when the record exists, not suspended, `createdAt` fixed. Roles and status: none. |
| Applications | The owner. Admins read the list. | None. |
| Coach profile | Anyone, including signed-out visitors (public fields, D-096). | The coach, own record only, with a fixed shape. |
| Invitations | The coach who created one (a query on `coachId`). | None. |
| Relationships, `athleteCoach`, summaries | The parties to the relationship. | None. |
| Plans and workouts | The athlete, and the coach while active. | None. |
| Drafts (`planDrafts`) | The coach only. | None (functions write drafts, D-092). |
| Logs | The athlete, and the coach while active. | The athlete: create, edit, and delete manual logs. Edit own Garmin logs, but not `source`, `externalId`, or `original`. |
| Strength sessions | The athlete, and the coach while active. | The athlete: create, edit, and delete manual sessions. Functions write Garmin sessions, and the athlete cannot change them (D-123). | Garmin import (functions). |
| Conversations and comments | The two participants. | The two participants: create only. Text 1 to 4,000 (messages) and 1 to 2,000 (comments) characters, not only spaces. A comment may be photos alone: it needs text or a photo. |
| Notes (`reflections`) | The athlete, and the coach while active. | The athlete: a feeling, a comment or photos, one record a day. |
| Injuries (`injuries`) | The athlete, and the coach while active. | The athlete: create and change, never delete. A healed injury is final. The start day and creation time are fixed. |
| Injury updates (`injuryUpdates`) | The athlete, and the coach while active. | The athlete: create only. The first entry only with a new injury, and later ones only while it is open. |
| Photos on a record | Described in the record. The photo itself is not readable by a client (see Storage rules). | A map of slots 0 to 3, each `{ id, path, contentType, bytes, width, height, alt? }`. The path must be `photos/{the writer's uid}/{id}`, JPEG, PNG or WebP, 5 MB at most. |
| Notifications | The owner. | The owner sets `readAt` once, then `dismissedAt` once (after `readAt`). Functions create. The owner cannot delete. |
| Garmin status | The athlete, and the coach while active (read-only). | None. The key (`private/garmin`) has no client read or write. |
| Race Day events | The athlete, and the coach while active. | None. Functions write events. |
| Race check-ins | The athlete and the coach. | The athlete: manual check-ins, with the note limit and position range. |
| Race comments | The athlete, and the coach while active, through `raceEventOwner`. | None. Followers write through `postRaceComment`. |
| Race links, comment limits, admin lock | None. | None. |

**Suspended owner.** The owner's profile write is refused when `auth.token.status === 'suspended'` (D-101). The first sign-in still works, because a new account has no status claim. The owner can still read their own roles, status, and application while suspended, so the app can explain the state.

**Storage rules.** `storage.rules` allows one write path, `photos/{uid}/{id}`, to its own `uid` when the account is an active athlete or coach, for a new object up to 5 MB of type JPEG, PNG or WebP. The author can delete. No client reads, updates or overwrites. Everything else is refused. Readers use `getAttachmentUrls` (section 11.1).

The rules are tested in `packages/firebase/rules/`, against the Realtime Database and Storage emulators (`pnpm test:rules`, 173 tests in 10 files, 10 of them for Storage). There is a test file per domain: `database`, `identity`, `coaching`, `training`, `messaging`, `garmin`, and `race-day`. The domain tests check each role the domain has, such as the owner, the coach of the athlete, another coach, another athlete, and a signed-out visitor. The first profile suite was run with a deliberately weakened read rule, and two tests failed as expected, so the tests are sensitive to the rule.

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
| Message text | 1 to 4,000 characters, not only spaces. The rule counts spaces only, so tabs and newlines pass the rule. | Client (trimmed), rule |
| Log comment | 0 to 2,000 characters, and then it needs a photo | Client, rule |
| Check-in note | A feeling 1 to 10, a comment of 1 to 2,000 characters, or a photo: at least one | Client, rule |
| Injury title | 1 to 80 characters | Client, rule |
| Injury severity | `noticed`, `managing` or `needs-attention` | Client, rule |
| Injury start day | A real day, not in the future (client) | Client, rule |
| Injury update note | 1 to 2,000 characters when present | Client, rule |
| Photos on one note, comment or update | 4 at most (slots 0 to 3) | Client, rule |
| Photo size | 25 MB picked; resized to 2048 px on the longest side and re-encoded as a JPEG; 5 MB at most stored | Client, Storage rule |
| Photo type | JPEG, PNG or WebP | Storage rule, database rule |
| Photo description (alt) | 1 to 200 characters when present | Client, rule |
| Photo links asked for in one call | 1 to 8 | Function |
| Run distance | 0 to 1,000,000 m. A run needs a distance and time above zero (client). | Client, function, rule |
| Run duration | 1 to 1,000,000 s (rule). Above zero (client). | Client, rule |
| Run zone | 1 to 5, absent when none | Client, rule |
| Run feeling | 1 to 10, absent when none | Client, rule |
| Run date | Not in the future (client). A real calendar day (path builder). | Client, path builder |
| Plan name | 120 characters | Client, function |
| Plan description | Client 1,000 characters; function 2,000 characters. **Mismatch, see section 10.** | Client, function |
| Workout title | 120 characters | Client, function |
| Workout notes | 1,000 characters | Client, function |
| Workout distance and duration | 0 to 1,000,000 m and s | Client, function |
| Workouts per plan | 500 | Function |
| Plan length | At most 364 days, inclusive (client). A workout must fall inside the plan's dates (function). | Client, function |
| Application reason | 1 to 1,000 characters | Client, function |
| Admin decision note | 0 to 500 characters | Function |
| Invitation label | 0 to 100 characters, trimmed; an empty label is left out | Function |
| Coach profile | Name 1 to 100; bio 0 to 2,000; photo https URL up to 2,048; qualifications 1 to 200 each, at most 20; offerings at most 20, with name 100, description 500, and price text 100 | Client, rule |
| Race event name | 120 characters | Client, function |
| Race coach notes | 2,000 characters. A blank value clears the note. | Client, function |
| Race check-in note | 280 characters, in the client and in the rule. | Client, rule |
| Race check-in place | 80 characters, in the client and in the rule. Text only. | Client, rule |
| Race check-in position | Latitude -90 to 90, longitude -180 to 180, when present | Rule |
| Race check-in time | Not more than a minute after now. A datetime that does not exist is refused. | Client |
| Agent key name | 1 to 60 characters, not blank. | Callable, client |
| Agent key scopes | At least one. Each is a scope the app knows, and each is allowed by the account's roles at the moment the key is made. | Callable, client |
| Agent key lifetime | 30, 90 or 365 days. The default is 90. | Callable, client |
| Agent keys per account | Ten live keys (not revoked and not expired). | Callable |
| API race check-in | The note 1 to 280 characters. The place, if sent, is text of 80 characters at most. The event must be the athlete's own. | API handler |
| API run and session writes | Manual records only. A date later than the allowed day is refused, and so is a distance of zero. Garmin records are changed in Garmin. | API handler |
| Follower name | 1 to 60 characters, trimmed | Client, function |
| Follower comment | 1 to 1,000 characters, trimmed | Client, function |
| Garmin key | 1 to 500 characters, trimmed. Checked with Garmin before storing. | Function |
| Notification and comment author name | 100 characters (the display-name limit) | Rule, adapter |

The function validators (`apps/functions/src/lib/validate.ts`) name the field in each error, and never echo the value.

## 7. Configuration

| Variable | Where it is set | Used by | Notes |
| --- | --- | --- | --- |
| `NEXT_PUBLIC_FIREBASE_API_KEY` | `apps/web/.env.local` | web build; browser | Public by design. Restrict the key in Google Cloud to the hosting domains and to the Firebase APIs. |
| `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN` | `apps/web/.env.local` | web build; browser | Required. |
| `NEXT_PUBLIC_FIREBASE_DATABASE_URL` | `apps/web/.env.local` | web build; browser | Required. |
| `NEXT_PUBLIC_FIREBASE_PROJECT_ID` | `apps/web/.env.local` | web build; browser | Required. |
| `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET` | `apps/web/.env.local` | web build; browser | Required. Photos are uploaded to this bucket (D-117). |
| `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID` | `apps/web/.env.local` | web build; browser | Required. Messaging is not used yet. |
| `NEXT_PUBLIC_FIREBASE_APP_ID` | `apps/web/.env.local` | web build; browser | Required. |
| `NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID` | `apps/web/.env.local` | none | Optional. Analytics is not used. |
| `STORYBOOK_BASE` | build environment | `build-storybook` | `/brand/` for the hosting build. Unset in development. |
| `NEXT_PUBLIC_DEMO` | `apps/web/.env.local` | web build; browser | Optional, development only. `athlete`, `coach`, or `admin` starts demo mode (section 13). Ignored by a production build. |
| `GARMIN_KEY_ENCRYPTION_KEY` | functions environment | `connectGarmin`; the scheduled import | Required for Garmin connect and import. 32 random bytes, base64. Read at call time, never stored or logged. Interim, until Cloud KMS (ADR-007). Rotating it means re-encrypting every record. |
| `GARMIN_ALLOWED_UIDS` | functions environment | `connectGarmin` | Comma-separated Firebase uids allowed to connect Garmin (owner only, D-082). Unset: production refuses every account, and the emulator allows all. Set it to the owner's uid before the first deploy that uses Garmin. |
| `FUNCTIONS_EMULATOR` | set by the Functions emulator | `connectGarmin` | Read only for the unset case of `GARMIN_ALLOWED_UIDS`. Never set in production. |
| `FIREBASE_DATABASE_EMULATOR_HOST`, `FIREBASE_AUTH_EMULATOR_HOST` | shell, when using emulators | `grant-role` script | Point the script at the emulators. The emulator ports are in `firebase.json` (database 9100, functions 5101). |

`apps/web/next.config.ts` fails the build when a required value is missing, and names each one. `apps/web/.env.example` lists the names with blank values, including `NEXT_PUBLIC_DEMO`. The functions variables are described in `apps/functions/README.md`.

## 8. Dependencies

| Package | Version | Where | Why |
| --- | --- | --- | --- |
| `firebase` | 13.x | `packages/firebase`, `apps/web` | The browser SDK for Auth, the Realtime Database, and callables. |
| `firebase-admin` | 14.7.x | `apps/functions` (runtime) | The Admin SDK. Bypasses the rules, so functions do their own checks. |
| `firebase-functions` | 7.4.x | `apps/functions` (runtime) | Triggers, the scheduled import, and callables. |
| `esbuild` | 0.28.x | `apps/functions` (dev) | Bundles the functions into `lib/index.js` before deploy (ADR-021). |
| `tsx` | 4.23.x | `apps/functions` (dev) | Runs the `grant-role` script. |
| `@firebase/rules-unit-testing` | 6.x | `packages/firebase` (dev) | Runs the rules tests against the emulator. |
| `@phosphor-icons/react` | 2.1.x | `packages/core`, `apps/web` | Icons. |
| `@mantine/hooks` | 9.9.x | `packages/core`, `apps/web`, `apps/storybook` | `useDisclosure` for the shell's navigation toggle, and other hooks. |
| `@storybook/react-vite` | 11.0.x | `packages/core`, `packages/messaging` (dev) | Types for the stories. Other packages write their stories as plain objects, without it. |
| `vitest` | 5.1.x | Every package and app with tests (dev) | Unit tests. |
| `@milesstill/*` workspace packages | 0.1.0 | Internal | The domain split (HLD section 5). `apps/functions` lists the domain packages as dev dependencies, because the bundle contains them. |

**Java 21 or newer** is required to run the database emulator, which the rules tests use (D-068). `pnpm test:rules` finds a JDK 21 and starts the emulator on port 9100.

## 9. Testing

| Command | What it runs | Result (2026-12-20) |
| --- | --- | --- |
| `pnpm -r test` | Unit tests in every package and app (table below) | 1,285 tests in 167 files, all passing |
| `pnpm test:rules` | Database and Storage rules tests against the emulators, 10 files | 173 passing |
| `pnpm test` | `turbo run test`, then `scripts/check-boundaries.mjs` | Unit tests, then the boundary check |
| `pnpm check:boundaries` | Package dependency rule, and no Firebase or Next.js import in domain packages | "Package boundaries OK (11 packages)" |
| `pnpm typecheck` | TypeScript across all 14 packages and apps (run with `--force`, not from the cache) | 14 tasks passing |
| `pnpm --filter @milesstill/functions build` | Bundles the functions | 84 KB. No React or Mantine strings. |
| `pnpm build:hosting` | Builds Storybook and the app and combines them | Not run in this pass. The lead runs it. |

Unit tests by package:

| Package or app | Files | Tests |
| --- | --- | --- |
| `shared` | 1 | 7 |
| `core` | 23 | 88 |
| `identity` | 8 | 55 |
| `coaching` | 7 | 66 |
| `training` | 41 | 261 |
| `messaging` | 4 | 53 |
| `media` | 5 | 27 |
| `wellbeing` | 6 | 35 |
| `garmin` | 9 | 95 |
| `race-day` | 8 | 70 |
| `firebase` | 18 | 134 |
| `functions` | 30 | 326 |
| `web` | 7 | 68 |

**Storybook.** `pnpm --filter @milesstill/storybook build-storybook` builds the stories for every package. The titles are `Package/Views/<Name>` and `Package/Components/<Name>`. The accessibility addon has not been run in a browser (OQ-H22).

**Functions.** The handlers run in unit tests against in-memory fakes of the database, Auth, the clock, and Garmin (a fake `fetch`). They have not run on the emulators (OQ-H20).

## 10. Open items

The items below are gathered from the build notes. Each one names what needs a decision or a check.

**Setup and deployment**

- The Google sign-in provider and the authorized domains must be set in the Firebase console. The code cannot check them, and it reports the problem when they are missing.
- The rules have not been deployed to the live project. The live database is still closed by its current rules.
- The first release needs this order: rules, functions, environment variables, hosting (OQ-H27). Set `GARMIN_ALLOWED_UIDS` and `GARMIN_KEY_ENCRYPTION_KEY` before the first deploy that uses Garmin.
- `firebase.json` has no Auth emulator entry, so `--only auth` does not start it. Functions run on Node 24, and the standalone Firebase CLI bundles Node 20, so use `firebase-tools` from npm for the emulator (OQ-H20).
- The deployed functions folder needs its own `package.json` without workspace references (`apps/functions/README.md`). Not done.
- The lockfile check (`pnpm install`) needs the public registry on some machines: `pnpm install --registry=https://registry.npmjs.org/`.

**Verification not yet done**

- Functions and rules on the emulators, with the real Admin SDK transactions, ordered queries, and multi-location writes (OQ-H20).
- Storybook accessibility addon run on the views (OQ-H22).
- Visual check of the pages in a browser, at 360 px. The demo mode has not been clicked through.
- The log filter test for NFR-008 (OQ-H21).

**Decisions and data to confirm**

- Race event commenting starts off (D-089, OQ-H8).
- Logs keep the dominant heart-rate zone only (OQ-H9). The applied freeze is whole-log (OQ-H10).
- Time zones: "today" is the UTC day (OQ-H12).
- Account rules for applicants and invitations (OQ-H14). Re-assignment (OQ-H16).
- Plan description limit: the editor allows 1,000 characters, `savePlan` allows 2,000 (OQ-H17).
- `savePlan` needs an athlete (OQ-H15). `LogComment` has no `logDate` (OQ-H13).
- Garmin: key lifetime, the key-creation steps in the connect view, and the activity types (OQ-H24, OQ-H25).
- Application decisions are not notified in-app (OQ-H18).

**Code and design follow-ups**

- `planImport` still builds a log shape that nothing writes (OQ-H11).
- The race pages read the whole event and every comment (OQ-H19).
- Two devices editing one run can lose an edit (OQ-H23).
- `getInvitationPreview` has no rate limit (OQ-H26).
- Garmin key encryption: move to Cloud KMS, and re-encrypt every record (OQ-H7).
- Proposed ADRs that the build follows: ADR-007, ADR-008, ADR-012 (OQ-H28).

**Accepted for the MVP.** `acceptInvitation` can leave the claims behind the database for a rare failure, until the next role or status change (section 11). The admin lock is a 10-second lease. Two triggers that race can leave a coach's summary one change behind.

**Agent API (D-124, ADR-025)**
- Photos are not in the API. Notes and comments are written without them.
- `auditLog`, `idempotency` and `rateLimits` have no cleanup job, so they grow with use.
- The owner's own key is tried first, against the deployed `/api/v1/me/week`, before anyone else is given a key.
- No MCP server. The same routes can carry one later.

### Strength sessions (D-123)

A strength session is recorded at `strengthSessions/{athleteId}/{date}/{sessionId}`. The athlete writes manual sessions under the rules. A coach with an active relationship reads them. Functions write Garmin sessions. A Garmin session keeps the Garmin id and the activity type key it came from, and the athlete cannot change it.

The importer searches Garmin's `fitness_equipment` parent type as well as `running`, and sends each strength activity through `toStrengthSession`. A strength search that fails does not stop the runs from importing (the child key is not confirmed on a live account, OQ-28).

## 11. Cloud Functions

The functions are in `apps/functions`. They are described in `apps/functions/README.md` and `docs/development/notes/functions.md` and `functions2.md`. Each callable runs in this order: its access rule (`policy.ts`), its input check (`validate.ts`), then its work. Errors use these codes: `unauthenticated` (no sign-in), `permission-denied` (suspended, not active, wrong role, or not on the coach's roster), `failed-precondition` (the state does not allow it), `not-found` (an id that does not exist, or a link that is not live), `resource-exhausted` (rate limit), `invalid-argument` (input), and `unavailable` or `internal` (Garmin or configuration).

### 11.1 Callables

The contracts are in `packages/<domain>/src/contracts.ts`. The browser adapters and the handlers use the same contract.

| Callable | Access | Input | Output | What it does |
| --- | --- | --- | --- | --- |
| `submitApplication` | Signed in, not suspended | `{ reason }` | `{ status: "pending", createdAt }` | Creates the application as pending, once. Name and email come from Auth, not from the browser. |
| `decideApplication` | Admin | `{ uid, decision: approved \| rejected, note? }` | `{ status, decidedAt }` | Approve: adds `coach`, status `active`, claims in one step. Reject: no coach role, status `active`. A decided or suspended application is refused. |
| `setRoles` | Admin | `{ uid, roles }` | `{ roles }` | Replaces the roles, and the claims. Refuses removing the last active admin (lock). |
| `setStatus` | Admin | `{ uid, status: active \| suspended }` | `{ status }` | Sets the status and the claims. Suspending revokes refresh tokens. Refuses the last active admin, and a pending account. |
| `createInvitation` | Coach, active | `{ athleteLabel? }` | `{ invitationId, expiresAt }` | A pending invitation, expiring 24 hours later. The coach's name comes from the profile, then Auth. |
| `revokeInvitation` | Coach, active (own invitation) | `{ invitationId }` | `{ status: "revoked" }` | Only a pending, unexpired invitation, in a transaction. |
| `getInvitationPreview` | Public | `{ invitationId }` | `{ coachDisplayName, athleteLabel?, status, expiresAt }` | The derived status. Unknown id: `not-found`. |
| `acceptInvitation` | Signed in, not suspended | `{ invitationId }` | `{ coachId, coachDisplayName, startedAt }` | Two claims, then one update (HLD 10.1, D-094). |
| `endRelationship` | Coach, active (own athlete) | `{ athleteId }` | `{ status: "ended", endedAt }` | Ends the relationship, removes `athleteCoach` and the summary row. A relationship that has ended is refused. |
| `savePlan` | Coach, active relationship with the athlete | `{ athleteId, planId?, plan, workouts }` | `{ planId, updatedAt, workoutCount }` | Writes the whole draft to `planDrafts`. Workout dates must be in the plan's dates. Ids are unique. |
| `assignPlan` | Coach, active relationship | `{ planId, athleteId }` | `{ assignedAt, workoutCount }` | Writes the plan and its workouts for the athlete, and removes this plan's older workouts in the old and new ranges. Keeps the draft. Writes the plan notification. |
| `removePlan` | Coach, active relationship, assigned by this coach | `{ planId, athleteId }` | `{ removedAt, workoutCount, clearedRunCount }` | Deletes the plan and each workout that carries its id, in the athlete's week, and clears `plannedWorkoutId` and `matchedBy` on each run matched to one of them. The run is kept (D-126). Refused for a plan the athlete does not have, and for a plan another coach assigned. |
| `deleteDraft` | Coach (own draft) | `{ planId }` | `{ deletedAt }` | Deletes the coach's draft. The athlete's assigned copy is not touched, and nothing reaches the athlete (D-126). A draft that is not the coach's reads as not found. |
| `connectGarmin` | Athlete, owner only (`GARMIN_ALLOWED_UIDS`) | `{ apiKey }` | `{ status }` | Checks the key with Garmin, encrypts it, writes the key and `garminStatus`. A refused key stores nothing. |
| `disconnectGarmin` | Athlete | none | `{ status }` | Deletes the key and sets `disconnected`. Keeps the last import time. |
| `getAttachmentUrls` | Athlete or coach, active | `{ athleteId, paths }` (1 to 8) | `{ urls: { [path]: { url, expiresAt } } }` | The caller must be that athlete, or their coach with an active relationship. Each photo must be in the athlete's folder, in a folder of a coach the athlete has had (an athlete), or in the coach's own (a coach). Returns a 15-minute V4 signed URL for each, or refuses all of them with one message. |
| `saveRaceEvent` | Athlete | `{ eventId?, name, date, coachNotes?, units?, goalDistanceMetres?, goalPaceSecondsPerKm?, shareFields, commentsEnabled?, active? }` | `RaceEvent` (with `linkId`) | Create: a new event, its link, and the owner index. Update: the event's own fields. Check-ins are kept. A blank note is cleared. `units` is `mi` or `km`; the three settings are kept when left out and cleared by `null` (D-120). Commenting starts off on create (D-089). |
| `setCommenting` | Athlete, own event | `{ eventId, commentsEnabled }` | `{ commentsEnabled }` | Turns follower comments on or off. |
| `hideComment` | Athlete, own event | `{ eventId, commentId, status: visible \| hidden }` | `{ status }` | A deleted comment is refused. |
| `postRaceComment` | Public | `{ linkId, authorName, text }` | `{ commentId, createdAt }` | Live link, commenting on, rate limit, then a visible comment. A refused comment writes nothing. |
| `getRacePublic` | Public | `{ linkId }` | `PublicRace` | Only the shared fields, shared check-ins (without `source`), and visible comments. Not live: `not-found`. |
| `createAgentKey` | Athlete or coach, active | `{ name, scopes, lifetimeDays? }` | `{ keyId, key, expiresAt }` | Makes a key: a random 256-bit secret, stored as its SHA-256 hash, with the index entry, in one update. `key` is returned once. Refuses a scope the roles do not allow, a lifetime off the list, and an eleventh live key. |
| `listAgentKeys` | Athlete or coach, active | none | `{ keys }` | The caller's keys, newest first, without the hash or the secret. |
| `revokeAgentKey` | Athlete or coach, active (own key) | `{ keyId }` | `{ revokedAt }` | Sets `revokedAt`. The key stops working on its next request. Another person's key reads as not found. |

### 11.2 Triggers and the scheduled import

These are not callables, so they have no access rule in `policy.ts`. Each is a thin wrapper over a handler that tests call directly, with in-memory fakes.

| Function | Trigger | What it does |
| --- | --- | --- |
| `refreshSummaryOnLog`, `refreshSummaryOnWorkout` | Write to `logs/{athleteId}/{date}/{logId}`, `workouts/{athleteId}/{date}/{workoutId}` | Recomputes the athlete's row for their coach (`coachDashboards`). Nothing when there is no coach. |
| `refreshSummaryOnMessage`, `refreshSummaryOnComment` | Create under `conversations/{athleteId}/messages/`, `comments/{athleteId}/{logId}/` | As above. |
| `refreshSummaryOnRelationship` | Write to `relationships/{coachId}/{athleteId}` | An active relationship gets its row. An ended or removed one loses it. |
| `refreshSummaryOnInjury` | Write to `injuries/{athleteId}/{injuryId}` | As above. Adds the open injuries and the worst severity to the row. |
| `notifyOnInjuryUpdate` | Create under `injuryUpdates/{athleteId}/{injuryId}/` | Notifies the coach (`kind: injury`): reported, updated or healed, without the note. Collapses within five minutes. Links to the athlete's Health tab. |
| `notifyOnNote` | Write to `reflections/{athleteId}/{date}` | Notifies the coach (`kind: note`) when a note says something new. Clearing a note, or saving it unchanged, tells nobody. Collapses within five minutes. |
| `notifyOnMessage` | Create under `conversations/{athleteId}/messages/` | Notifies the other party (`kind: message`), or updates a collapsed one. |
| `notifyOnComment` | Create under `comments/{athleteId}/{logId}/` | Notifies the other party (`kind: comment`). Links to the run with `?l=<date>_<logId>`. |
| `importGarminActivities` | Every 60 minutes, 540-second timeout | Imports each athlete whose `garminStatus.state` is `connected`. Three at a time. Each athlete in its own try and catch. |

**Summary rules.** The window is the seven days before today (UTC). A run is a non-rest workout. A run is completed when its day has a log, and missed when its day has passed with no log. Two runs on one day count twice. Unread messages are the athlete's messages after the coach's last one. Unread comments are the athlete's comments on a run in the last 14 days, after the coach's last comment on that run. Every trigger recomputes from the database, so there are no counters.

**Notification rules.** Never sent to the sender. Plain sentences, no exclamation marks. A message or comment within five minutes of an unread notification of the same kind and link updates that notification to the plural form ("New messages from ..."), and adds nothing. Plan and import notifications never collapse. Notification ids are a 13-digit time followed by a UUID, so they sort by time.

**Garmin import rules.** The range is the last successful import minus two days, or the last 14 days for a first import, to tomorrow (UTC). A new activity becomes a `garmin` log, with its import as `original`. A known activity goes through `applyImport`: an edited log keeps the athlete's values and match, and an unedited log follows Garmin and refreshes `original` (D-085). A run that changes nothing is not written. A success sets `lastImportAt` and clears the last failure, only while the status is still `connected`. A refused key (401 or 403, or a key that cannot be read) sets `needs-reconnect` with a fixed reason. A rate limit records nothing. Any other failure records `lastFailureAt` and a fixed reason, and the status stays `connected`. No log line, reason, or status holds the key, a token, or Garmin's response body.

**Garmin key record.** `private/garmin/{athleteId}` holds AES-256-GCM ciphertext, a random 12-byte IV, and a 16-byte auth tag. The athlete id is the additional authenticated data. The record names its key source as `kmsKeyName: "env:GARMIN_KEY_ENCRYPTION_KEY"`, and `wrappedDataKey` is empty. A KMS-wrapped key must be readable alongside this form when the KMS change lands (OQ-H7).

**Race comment rate limit.** Per link: five comments in any ten minutes, and twenty in any 24 hours. A sliding window kept in `raceCommentLimits/{linkId}` (at most 20 entries, for 24 hours). The check and the write are one transaction, so two posts at the same moment cannot both pass (RISK-008).

**Garmin state changes.** `connect` gives `connected` from any state. `disconnect` gives `disconnected` from any state. `auth-failed` moves `connected` to `needs-reconnect` and leaves other states alone, so a late failure cannot reconnect a disconnected account. A successful import changes only `lastImportAt`. Only `connected` accounts are imported (ADR-019).

### 11.3 The agent API

`api` (`apps/functions/src/api/http.ts`) is one HTTP function, reached at `/api/v1/...` through the Hosting rewrite of `/api/**` (`firebase.json`). It sets no CORS headers and runs up to 10 instances. Each request goes through one pipeline (`router.ts`): match the route, or 404 → authenticate the key (`auth.ts`), or 401 or 403 → check the route's scope, or 403 → check the per-key limit (`ratelimit.ts`, 429 with `Retry-After`) → for a write with an `Idempotency-Key`, claim it, or replay the stored answer (`idempotency.ts`) → run the handler → record the outcome in `auditLog/{uid}` (`audit.ts`, never throws) → respond. Errors have one shape, `{ error: { code, message } }` (`errors.ts`). Validation messages name the field.

A key is accepted only while the account's status is `active`. Scopes are cut to the roles the account holds at each request.

| Route | Scope | Handler and notes |
| --- | --- | --- |
| `GET /v1/me/plan` | `plan:read` | The athlete's plans, newest first. |
| `GET /v1/me/week?from&to` | `plan:read` | Planned workouts in the range. |
| `GET /v1/me/logs?from&to` | `runs:read` | Run logs in the range. |
| `POST /v1/me/logs` | `runs:write` | A manual run (`validateRunLog`, not in the future). |
| `PATCH` / `DELETE /v1/me/logs/{date}/{id}` | `runs:write` | Manual runs only. A Garmin run is refused. |
| `GET` / `POST /v1/me/logs/{logId}/comments` | `messages:read` / `messages:write` | Comments on the athlete's own runs. The coach must be active. |
| `GET /v1/me/strength?from&to` | `strength:read` | Strength sessions in the range. |
| `POST /v1/me/strength`, `PATCH` / `DELETE /v1/me/strength/{date}/{id}` | `strength:write` | Manual sessions only (`validateStrengthInput`). |
| `GET /v1/me/notes?from&to`, `PUT /v1/me/notes/{date}` | `notes:read` / `notes:write` | Feeling and comment. Empty removes the day's notes. |
| `GET /v1/me/injuries` | `injuries:read` | The athlete's injuries. |
| `POST /v1/me/injuries`, `POST .../{id}/updates`, `POST .../{id}/heal` | `injuries:write` | Injury lifecycle (`reportInjury`, `updateInjury`, `healInjury`). No change once healed. |
| `GET` / `POST /v1/me/messages` | `messages:read` / `messages:write` | The athlete's conversation. Writing needs an active coach. |
| `GET /v1/me/races`, `PUT /v1/me/races/{id}` | `race:read` / `race:write` | `saveRaceEvent`, the same handler as the app. |
| `POST /v1/me/races/{id}/check-ins` | `race:write` | A manual check-in with optional place. The event must be the athlete's own. |
| `GET /v1/coach/roster` | `roster:read` | The coach's roster rows. |
| `GET /v1/coach/athletes/{id}/plan`, `week`, `logs`, `strength`, `notes`, `injuries` | `athletes:read` | Reads for one athlete. Each checks the active relationship first, since the Admin SDK skips the rules. |
| `GET` / `POST /v1/coach/athletes/{id}/messages` | `messages:read` / `messages:write` | Messages with the athlete. |
| `GET` / `POST /v1/coach/athletes/{id}/logs/{logId}/comments` | `messages:read` / `messages:write` | Comments on one athlete's run. |
| `POST /v1/coach/athletes/{id}/plans`, `POST .../plans/{planId}/assign` | `plans:write` | `savePlan` and `assignPlan`, the same handlers as the app. |
| `DELETE /v1/coach/athletes/{id}/plans/{planId}` | `plans:write` | `removePlan`, the same handler as the app (D-126). The coach must still coach the athlete. |
| `DELETE /v1/coach/plans/{planId}` | `plans:write` | `deleteDraft`, the same handler as the app (D-126). |

A key is never accepted for role or status changes, application decisions, Garmin connection or disconnection, or key management.


## 12. Domain views

The views are in the domain packages (`packages/<domain>/src/views/<Name>/`). Each one takes its data through ports and its links and callbacks as props. The route file is one line, except the pages that read a query parameter, which are client pages in `Suspense`. Each view has a story with in-memory ports. The states listed are the stories.

| ID | View | Route | Package | States |
| --- | --- | --- | --- | --- |
| V-01 | `SignInView` | `/sign-in/` | identity | Signed out, signing in, error (sign-in messages, section 3.2) |
| V-02 | `AccountView` | `/app/account/` | identity | Default, no profile yet, loading, error. The distance unit choice (miles or kilometers). |
| V-03 | `AccountStatusView` | Shell, for `pending` and `suspended` | identity | Pending, suspended |
| V-04 | `ApplyCoachView` | `/app/apply/` | identity | Apply, pending, decided, error |
| V-05 | `AdminApplicationsView` | `/app/admin/applications/` | identity | List, empty, loading, error, not an admin |
| V-06 | `AdminUsersView` | `/app/admin/users/` | identity | List, empty, loading, error. Switches disabled, with the reason, for the last active admin. |
| V-07 | `InviteAcceptView` | `/invite/?i=` | coaching | Valid signed out, valid signed in, expired, revoked, accepted, not found, incomplete link, loading, error checking |
| V-08 | `CoachInvitationsView` | `/app/coach/invitations/` | coaching | Default, empty, loading, load error, narrow |
| V-09 | `CoachAthletesView` | `/app/coach/` | coaching | Default, empty, needing attention, loading, load error |
| V-10 | `CoachProfileEditorView` | `/app/coach/profile/` | coaching | Default, new profile, loading, load error |
| V-11 | `PublicCoachProfileView` | `/coaches/?c=` | coaching | Default, not found, missing link, loading, load error |
| V-12 | `WeekPlanView` | `/app/`, and C-01 with `athleteId` and `readOnly` | training | Default, rest day, missed run, logged, read only for coach, no plan, loading, error |
| V-13 | `LogRunView` | `/app/log/?w=` | training | Default, from a planned run, planned run not found, saved, loading, error |
| V-14 | `ImportedRunView` | `/app/log/?l=` | training | Imported with edits, imported unedited, manual run, not found, loading, error |
| V-15 | `ProgressView` | `/app/progress/`, and C-01 | training | Default, empty, loading, error |
| V-16 | `CoachPlansView` | `/app/coach/plans/` | training | Default, empty, no athletes, assigning, assigned, loading, error |
| V-17 | `PlanEditorView` | `/app/coach/plans/?p=` | training | New plan, new plan with no athletes, adding a workout, editing, validation errors, saving, saved, save error, not found, loading, error |
| V-18, V-19 | Templates | — | training | Deferred (D-075). Not built. |
| V-20 | `ConversationView` | `/app/messages/`, and C-01 | messaging | Default, empty, no coach, long conversation, sending, send error, loading, read error, coach view |
| V-21 | `CommentThreadView` | Inside C-02 and C-01 | messaging | Default, no comments, loading, read error |
| V-22 | `NotificationsView` | The bell in the shell header | messaging | Unread, empty, loading, read error |
| V-23 | `GarminView` | `/app/garmin/` | garmin | Connected, connected with no import yet, key expiring soon, not connected, not connected after a failure, needs reconnect, loading, load error, connecting, connect refused, disconnect failed |
| V-24 | `RaceEventEditorView` | `/app/race-day/?e=` | race-day | List empty, list with events, list loading, list error, new race, saved with link, ended event, moderation with hidden comments |
| V-25 | `RaceFollowerView` | `/race/?t=` | race-day | Loading, live race, comments off, not found, ended, rate limited, posting a comment |
| V-26 | `RunListView` | Inside C-01 (no route) | training | Default, selectable, empty, loading, error |
| V-27 | `GarminStatusView` | Inside C-01 (no route) | garmin | Connected, needs reconnect, not connected, loading, load error, card only |
| V-28 | `InjuriesView` | Inside C-05 and C-01 | wellbeing | Default, no injuries, read only for coach, loading, error. Report form inside. |
| V-29 | `InjuryDetailView` | Inside C-05 and C-01 | wellbeing | Open, healed, read only for coach, not found, loading, error |
| V-30 | `DayCheckInView` | Inside C-05 | training | Default with recent notes, first time |
| V-31 | `DayNotesView` | Inside C-01 (day detail and run detail) | training | Notes, photos, none (shows nothing) |
| V-32 | `RecentNotesView` | Inside C-01 (Health tab) | training | With notes and photos, no notes, loading, error |

Shared components: `AttachmentPicker` and `AttachmentGallery` (media), `SeverityBadge` and `SeverityPicker` (wellbeing), and `RunNotes` (training), which now holds photos.

Composition views in `apps/web/src/views/`:

| ID | View | Route | Combines | States |
| --- | --- | --- | --- | --- |
| C-01 | `CoachAthleteView` | `/app/coach/athlete/?a=&t=` | V-12, V-15, V-20, V-26, V-27, V-21, V-28, V-29, V-31, V-32, and the end coaching control | Tabs: week, progress, runs, health, messages, Garmin. Runs show 28 days. Health shows injuries (read only) and the last 28 days of notes. |
| C-02 | `LogEntryView` | `/app/log/` | V-13, V-14, V-21 | Form, saved (the saved date, back to this week, add another run), imported, not found. A run's notes are saved after the run, so a notes failure never makes a second run. |
| C-05 | `CheckInView` | `/app/check-in/` | V-30, V-28, V-29 | The day's note and recent notes, then injuries. An injury opens in place of the list. |
| C-03 | `ShellView` and `NotAvailableView` | Every `/app/` page | V-22, `AccountStatusView` | Loading, status page, normal shell, not available |
| C-04 | `LandingView`, `SiteHeader` | `/` and the public header | none | The front page sells the product (D-121): the hero, how it works, the three product screens, what is different, facts, the coach section, and the closing band. Footer links to Why Miles Still and log in; terms and privacy not built. |
| C-06 | `WhyMilesStillView`, `SiteHeader` | `/why-miles-still/` and the public header | none | The story page (FR-024): the page header, then the story, beliefs, coach voice, people behind the athlete, and the closing band. |

## 13. Demo mode

Demo mode runs the whole app on in-memory data, with no Firebase (D-077). It is for development only.

- **Turn on.** `?demo=athlete`, `?demo=coach`, or `?demo=admin` sets the role for the tab (kept in `sessionStorage` under `milesstill.demo`). `?demo=off` clears it, and turns demo off for that load. Without a URL value: the remembered role, then `NEXT_PUBLIC_DEMO`, then off.
- **Production.** `demoModeFrom` returns `off` when `NODE_ENV` is `production`. The demo ports load through a dynamic import that a production build does not reach. `apps/web/src/demo/mode.test.ts` checks both.
- **Accounts.** `athlete` is Alex Chen (`athlete-alex`). `coach` is Sam Rivera (`coach-sam`). `admin` is Sam Rivera with the coach and admin roles. Jo Park (`athlete-jo`) is a second athlete of Sam's, with no messages, and a pending application.
- **Switch.** The header badge is a menu of plain links, so each choice loads the page again. "Turn demo off" goes to `/?demo=off`. Sign out in demo mode clears the tab's role and goes to `/`.
- **Photos in the demo.** The media port is in memory: an uploaded photo is kept as a `data:` link for the tab, and a photo from a seed is a drawn sample (two ridge lines and a sun). No photograph is shipped. Alex has a calf injury with three entries and photos, a healed knee, and notes on days with and without a run.
- **Public pages.** `/invite/`, `/coaches/`, and `/race/` use the in-memory ports in demo mode.
- **Consistency.** `apps/web/src/demo/seeds.test.ts` checks that the seed data agrees across packages: the roster, the identity users, the plans and logs, the drafts, the conversations, the comments on real logs, the notification links, Garmin, Race Day, the injuries and their history, and that every demo photo is in its author's folder.
- **Bundle.** After `next build`, the messaging, identity, and demo UI strings are absent from the output. The training demo seed is marked pure, so a production build drops it. Checked once at build; the check is not automated.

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
