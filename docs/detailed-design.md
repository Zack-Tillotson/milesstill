# Detailed Level Design: Miles Still

| | |
| --- | --- |
| **Status** | Draft v0.3. Sign-in, the user profile, the signed-in shell and routes. Other areas are added as they are built. |
| **Version** | 0.3 |
| **Date** | 2026-12-20 |
| **Requirements** | `docs/prd.md` (FR-012, FR-013), `docs/features.json` |
| **Architecture** | `docs/high-level-design.md` (sections 7, 8, 9, 14a) |

---

## 1. Scope of this version

This version covers the first slice of FEAT-004 (User Account Management):

- **FR-012** Registration, in the form of a first sign-in with Google. The athlete role and the invitation flow come later.
- **FR-013** Sign-in and sign-out. Suspension is not built yet.
- The user's profile record, created on first sign-in.
- The security rules for the database, with tests.

Not in this version: coach applications and approval (FR-002, FR-012 coach path), invitations (FR-004), roles and status, and any other feature.

## 2. Routes and navigation

The route registry (`apps/web/src/navigation/routes.ts`) lists every page. The table below covers the routes that are built in this version. The full list, with roles, is in HLD section 7.1.

| Route | Who can see it | What it shows | Redirects |
| --- | --- | --- | --- |
| `/` | Anyone | Public landing page. Header: **Log in** when signed out, **Open app** when signed in. | None. A signed-in user still sees the landing page. |
| `/sign-in/` | Anyone | The Google sign-in button. | Signed in: to `/app/`. |
| `/app/` | Any signed-in user | The athlete's week. A placeholder until the feature is built. | Signed out: to `/sign-in/`. |
| `/app/account/` | Any signed-in user | Account details and sign-out. Placeholder content. | As `/app/`. |
| `/app/…` (other pages) | Roles listed in the registry | A placeholder that names the page's requirements, or the view when built. | As `/app/`. A role the user lacks: "not available to your account". |
| `/brand/` | Anyone | Storybook: the brand and component library. | None. |

Routes are static pages (ADR-003). Each route is pre-rendered, and decides what to show in the browser, after it knows who is signed in.

**Signed-in shell.** Every `/app/` page is wrapped by one shell (`src/views/Shell/ShellView.tsx`). It shows a loader until the user and roles are known, sends a signed-out visitor to `/sign-in/`, builds the side navigation from the registry and the user's roles, shows the athlete bottom bar on phones when the user is an athlete, and replaces a page the roles do not allow with a "not available" view. The header account menu offers Account and Sign out.

**Roles in the browser.** The shell reads `users/{uid}/roles` through a live subscription (`subscribeToRoles`). A read error gives no roles, so a failure never grants access. The database rules allow a user to read only their own roles and never write them (section 5).

**Development role override.** To test an area that the owner's account does not hold, add `?roles=coach,athlete` to a development URL. The choice lasts for the browser tab. `?roles=` clears it. The code is removed from production builds, and the shell shows a "Dev roles" badge while it is active.

**Header states**

| Auth status | Header button | Points to |
| --- | --- | --- |
| `loading` | Log in (disabled) | Not clickable until the state is known |
| `signed-out` | Log in (outlined) | `/sign-in/` |
| `signed-in` | Open app | `/app/` |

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
| `auth/popup-closed-by-user`, `auth/cancelled-popup-request` | (none) | Closing the window is not an error. |
| `auth/popup-blocked` | Your browser blocked the sign-in window. Allow pop-ups for this site and try again. | |
| `auth/network-request-failed` | Couldn't reach Google. Check your connection and try again. | |
| `auth/unauthorized-domain` | Sign-in isn't set up for this web address yet. | A set-up problem: the domain is not in Firebase's authorized domains. |
| `auth/operation-not-allowed` | Google sign-in isn't turned on for this project. | A set-up problem. |
| `auth/user-disabled` | This account has been suspended. | Suspension itself is not built yet. |
| Anything else | Couldn't sign you in. Try again. | |

### 3.3 Sign-out

**Sign out** on `/app/` signs the user out and returns them to `/`.

## 4. The user profile

### 4.1 Record

Path: `users/{uid}/profile`

| Field | Type | Required | Rule |
| --- | --- | --- | --- |
| `displayName` | string | yes | 1 to 100 characters. Taken from the Google account, or from the part of the email before `@`. |
| `email` | string | yes | 1 to 254 characters. The verified Google email. |
| `photoURL` | string | no | Up to 2048 characters. Omitted when the Google account has no photo. |
| `createdAt` | number | yes | Set by the database's server timestamp. Written once; it cannot change. |

Roles and status are **not** in this record. Only server code may write them (HLD section 8), and they will be stored under `users/{uid}/roles` and `users/{uid}/status`, which the owner cannot write.

### 4.2 Creation

`ensureUserProfile` checks whether the profile exists. If it does, nothing is written. If it does not, the profile is created from the Google account. A missing email is an error, because the profile cannot be valid without one. A failure to create the profile is logged and does not sign the user out.

## 5. Security rules

The rules are in `database.rules.json`. Their principles:

1. **Closed by default.** `.read` and `.write` are `false` at the root.
2. **Owner only.** A user can read and write only `users/{their own uid}`.
3. **Shape enforced.** A profile must have the required fields, no other fields, and valid lengths and types.
4. **Creation time is fixed.** Once written, `createdAt` cannot change, and the profile cannot be deleted.
5. **Server-owned fields are not writable by the owner.** Roles and status (when added) are refused for the owner.

The rules are tested in `packages/firebase/rules/database.rules.test.ts`, against the Realtime Database emulator, with 15 cases. They cover:

- Creating and reading one's own profile.
- Refusing signed-out access, another user's writes, and another user's reads.
- Refusing the owner's writes to roles and status, including a multi-path update that hides a change.
- Refusing missing fields, unknown fields, empty or over-long names, a non-numeric creation time, and over-long photo addresses.
- Allowing a display-name change, and refusing a change to `createdAt` and a deletion.
- Refusing reads and writes anywhere else in the database.

The suite was run with a deliberately weakened read rule, and two tests failed as expected, so the tests are sensitive to the rule.

## 6. Validation

| Rule | Where it is enforced | Tested by |
| --- | --- | --- |
| Display name 1 to 100 characters | Database rule; profile builder truncates to 100 | rules test; `profile.test.ts` |
| Email required, 1 to 254 characters | Database rule; profile builder refuses a missing email | rules test; `profile.test.ts` |
| Photo address up to 2048 characters | Database rule; builder omits an absent photo | rules test; `profile.test.ts` |
| `createdAt` a number, fixed once written | Database rule | rules test |
| No unknown fields | Database rule (`$other` refused) | rules test |

## 7. Configuration

| Variable | Where it is set | Used by | Notes |
| --- | --- | --- | --- |
| `NEXT_PUBLIC_FIREBASE_API_KEY` | `apps/web/.env.local` | web build; browser | Public by design. Restrict the key in Google Cloud to the hosting domains and to the Firebase APIs. |
| `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN` | `apps/web/.env.local` | web build; browser | Required. |
| `NEXT_PUBLIC_FIREBASE_DATABASE_URL` | `apps/web/.env.local` | web build; browser | Required. |
| `NEXT_PUBLIC_FIREBASE_PROJECT_ID` | `apps/web/.env.local` | web build; browser | Required. |
| `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET` | `apps/web/.env.local` | web build; browser | Required. Storage is not used yet. |
| `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID` | `apps/web/.env.local` | web build; browser | Required. Messaging is not used yet. |
| `NEXT_PUBLIC_FIREBASE_APP_ID` | `apps/web/.env.local` | web build; browser | Required. |
| `NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID` | `apps/web/.env.local` | none | Optional. Analytics is not used. |
| `STORYBOOK_BASE` | build environment | `build-storybook` | `/brand/` for the hosting build. Unset in development. |

`apps/web/next.config.ts` fails the build when a required value is missing, and names each one. `apps/web/.env.example` lists the names with blank values.

## 8. Dependencies added by this version

| Package | Version | Why |
| --- | --- | --- |
| `firebase` | 13.x | The browser SDK for Auth and the Realtime Database. |
| `@firebase/rules-unit-testing` | 6.x | Runs the rules tests against the emulator. |
| `@phosphor-icons/react` | 2.1.x | Icons (also in `@milestill/core`). |
| `vitest` | 5.1.x | Unit tests in `apps/web` (added with the shell and routes). |
| `@mantine/hooks` | 9.9.x | `useDisclosure` for the shell's navigation toggle. |
| `@milestill/*` workspace packages | 0.1.0 | Internal. The domain split (HLD section 5). |

**Java 21 or newer** is required to run the database emulator, which the rules tests use (D-068). `pnpm test:rules` finds a JDK 21 and starts the emulator on port 9100.

## 9. Testing

| Command | What it runs | Current result |
| --- | --- | --- |
| `pnpm test` | Unit tests across all packages: `core` 13, `firebase` 16, `identity` 7, `shared` 7, `web` 22 (registry, navigation, consistency), then the package boundary check | 65 passing |
| `pnpm test:rules` | Database rules tests against the emulator | 15 passing |
| `pnpm check:boundaries` | Package dependency rule and the no-Firebase, no-Next.js rule in domain packages | Passing |
| `pnpm typecheck` | TypeScript across all packages | Passing |
| `pnpm build:hosting` | Builds Storybook and the app and combines them | Passing |

## 10. Open items

- The Google sign-in provider and the authorized domains must be set in the Firebase console. The code cannot check them, and it reports the problem when they are missing.
- The rules have not been deployed to the live project yet. The live database is still closed by its current rules.
- Visual check of the three pages in a browser. The pages render on the server in tests; the layout has not been looked at.
- Coach applications, invitations, and roles belong to the next versions of this document.

## 11. Change log

| Date | Version | Change |
| --- | --- | --- |
| 2026-12-20 | 0.1 | First version: sign-in, sign-out, profile creation, routes, security rules and their tests, configuration. |
| 2026-12-20 | 0.2 | Signed-in shell and routes under `/app/`: a route registry drives navigation, access, and placeholder pages (section 2, HLD 7.1, ADR-018). Roles read live from `users/{uid}/roles`. Development role override with `?roles=`. The Role type moved to `@milestill/identity`. Test counts updated. |
| 2026-12-20 | 0.3 | Plan templates deferred (D-075). The admin templates page is not in the navigation. The route registry marks it deferred. |
