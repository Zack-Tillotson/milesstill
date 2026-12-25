# High-Level Design: Miles Still

| | |
| --- | --- |
| **Status** | Draft v0.13. Decisions marked *Accepted* are settled. Others are *Proposed* and need review. |
| **Version** | 0.13 |
| **Date** | 2026-12-20 |
| **Requirements** | `docs/prd.md` (v0.17), `docs/features.json` |
| **Detailed design** | `docs/detailed-design.md` (v0.4) |

---

## 1. Purpose and scope

This document describes how Miles Still is built: the containers, how they talk to each other and to external services, how data is stored and protected, and the decisions behind those choices. It covers the whole application at a conceptual level. Field-level data, API contracts, and security rules belong in the detailed design.

It does not repeat the requirements. Requirement IDs (`FR-`, `NFR-`, `RISK-`) refer to the PRD.

## 2. Context

```
 Athlete / Coach / Admin / Race follower
          │ browser (phone or desktop)
          ▼
 ┌──────────────────────────────────────────────┐
 │ Miles Still                                  │
 │  Static web app ── Firebase Hosting          │
 │  Server functions ── Cloud Functions         │
 │  Data ── Realtime Database                   │
 └──────────────────────────────────────────────┘
     │ Google sign-in                 │ Garmin Personal API (owner's athlete account only)
     ▼                                ▼
 Firebase Auth (Google)          connect.garmin / personal.connectapi.garmin.com
```

| Actor / system | Interaction |
| --- | --- |
| Athlete, Coach, Admin | Use the web app in a browser. Mobile-first for athletes (NFR-006). |
| Race follower | Opens a Race Day link (a UUID, shared offline by the athlete). No account. Can comment. (FR-011) |
| Google (via Firebase Auth) | Verifies identity. Only sign-in method. (Accepted, ADR-005) |
| Garmin Personal API | Source of completed activities. Pull only. Authenticated with the athlete's Personal API key. Permitted for personal, non-commercial use only, which is how the app is operated (FEAT-005, RISK-003, OQ-17). Connecting is limited to the owner's athlete account (`GARMIN_ALLOWED_UIDS`, D-082). |
| Coach (outside the app) | Creates an invitation link and sends it to the athlete by any means. The app sends no email for the MVP. (FR-004, OQ-03) |

## 3. Quality attributes and drivers

| Attribute | Why it matters | Where it's addressed |
| --- | --- | --- |
| **Data isolation** | A coach must never see another coach's clients. (NFR-005, RISK-004) | §8 authorization, ADR-008 |
| **Credential safety** | Garmin keys are personal credentials. (RISK-007, NFR-003) | §9.3, ADR-007 |
| **Fast logging** | Logging a workout in under 60 seconds drives daily use. (NFR-001) | §6 client-side writes, §10 |
| **Accessibility** | WCAG 2.1 AA for all user-facing components. (NFR-002) | §4 Mantine, Storybook checks |
| **Simplicity and cost** | A small team on a managed platform. Keep the number of moving parts low. | §4, ADR-001 |
| **Operability** | Garmin import failures must be visible. (NFR-008) | §11 |

## 4. Technology choices

| Area | Choice | Status | Source |
| --- | --- | --- | --- |
| Identity | Firebase Authentication, Google provider only | Accepted | Brief, PRD §14 |
| Data | Firebase Realtime Database | Accepted | Brief |
| Static hosting | Firebase Hosting, serving the built web app | Accepted | Owner decision |
| Server functions | Cloud Functions for Firebase (Node 24): database triggers, one scheduled job, callable functions, and one HTTP function for the agent API behind a Hosting rewrite of `/api/**`. Firebase App Hosting is not used. | Accepted (ADR-013, ADR-020, ADR-025) | Owner decision, on engineering recommendation |
| Functions bundle | esbuild, one file (`lib/index.js`), built before deploy. Domain code comes in through model and contract subpaths, so the bundle carries no React or Mantine. | Accepted (ADR-021) | — |
| Web framework | Next.js 16, built as a static export | Accepted (see ADR-003, D-055) | Brief |
| Monorepo | Turborepo, with pnpm workspaces (`pnpm-workspace.yaml`) | Accepted (D-055, D-059) | Brief |
| UI | Mantine component library | Accepted | Brief |
| Component workshop | Storybook, local app with a brand demonstration page | Accepted | Brief |
| Language | TypeScript 5.9 throughout (not 7: the Next.js and Storybook tooling uses the TypeScript API) | Accepted (D-055) | Garmin client is Python; re-implemented in TypeScript (ADR-004) |
| Component library | Mantine 9 (theme generated from `docs/brand/tokens.json`), icons from Phosphor (duotone, MIT) | Accepted (D-024 to D-054, D-057) |
| Showcase and workshop | Storybook 11, with the accessibility addon. Stories live in `packages/core`. Served at `/brand/`. | Accepted (D-064) |
| Fonts | Manrope, self-hosted through `@fontsource-variable/manrope` (SIL OFL) | Accepted (D-042, D-056) |
| Firebase client SDK | `firebase` 13, in `packages/firebase`. Config from `apps/web/.env.local` at build time. | Accepted (D-060) |
| Garmin client | Typed client generated from the Garmin contract (`docs/garmin/personal-api.openapi.json`) | Accepted, personal use only (ADR-004) | Review of Garmin's documentation |
| Key encryption | Interim: AES-256-GCM with a data key from an environment variable. Target: Cloud KMS, envelope encryption. | Interim in the build. Target Proposed (ADR-007, D-098) | — |
| Background work | Database triggers, and one scheduled function for the hourly Garmin import. No Cloud Tasks and no Cloud Scheduler job of our own. | Accepted (ADR-019) | — |
| Photos | Cloud Storage for Firebase: private objects under `photos/{uid}/`, written by their author. The database keeps each photo's path, never a link. A reader gets a 15-minute signed link from a callable that checks the coaching relationship. | Accepted (ADR-024, D-117) | Owner decision |
| Agent interface | An HTTP API at `/api/v1` for personal keys with scopes, and the Claude skill `miles-still` as its client. Keys are hashed, revocable and expire (D-124, D-125). | Accepted (ADR-025) | Owner decision, after a review of MCP, skills and scripts |
| Email | Not needed for the MVP. Invitation links are sent by the coach, and notifications are in-app (OQ-03, OQ-07). | Accepted for MVP | PRD §14 |
| Payments | None. Handled separately. | Accepted (out of scope) | PRD §14 |

## 5. Repository structure

A Turborepo monorepo. The Next.js app routes and composes. The business logic and the screens live in domain packages, one per area of the product (D-072). Each folder has a README that says what it is for and how it is laid out.

```
milesstill/
├── apps/
│   ├── web/                  Next.js 16 (static export). Routes, the signed-in shell, page composition.
│   ├── storybook/            Storybook 11. Runs and builds the stories in the packages.
│   └── functions/            Cloud Functions: callables, triggers, the scheduled import, privileged writes.
├── packages/
│   ├── core/                 Mantine theme, brand tokens, shared UI components, icons, formatters, showcase.
│   ├── firebase/             Firebase config, SDK start, auth, and the adapters that implement domain ports.
│   ├── shared/               Identifiers and calendar-date keys. The kernel every domain imports.
│   ├── identity/             Roles, status, applications, approval, suspension. Views V-01 to V-06.
│   ├── coaching/             Coaches, invitations, the relationship, the athlete list, coach profiles. Views V-07 to V-11.
│   ├── training/             Plans, planned workouts, logs, matching, progress. Views V-12 to V-17 and V-26. Templates deferred.
│   ├── messaging/            Conversations, log comments (with photos), notifications. Views V-20 to V-22.
│   ├── media/                Photos on notes, comments and injuries: the rules, the picker and gallery, the media port.
│   ├── wellbeing/            Injuries: reported, updated over time, healed. Views V-28 and V-29.
│   ├── garmin/               Personal API client, connection, import source. Views V-23 and V-27.
│   └── race-day/             Race events, check-ins, the follower page, comments. Views V-24 and V-25.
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
| `coaching` | `shared`, `identity`, `core` |
| `media` | `shared`, `core` |
| `training` | `shared`, `identity`, `coaching`, `media`, `core` |
| `messaging` | `shared`, `identity`, `coaching`, `media`, `core` |
| `wellbeing` | `shared`, `identity`, `media`, `core` |
| `race-day` | `shared`, `identity`, `coaching`, `core` |
| `garmin` | `shared`, `identity`, `training`, `core` |
| `firebase` (adapter) | `shared`, `identity`, `coaching`, `training`, `garmin`, `race-day`, `messaging`, `media`, `wellbeing` (the packages whose ports it implements) |
| `apps/functions` | Any domain package, through its `model`, `contracts`, `roles`, `client`, and `source` subpaths, and `@milesstill/firebase/paths`. Not checked by `check-boundaries.mjs` (ADR-021). |

Domain packages (`identity`, `coaching`, `training`, `messaging`, `media`, `wellbeing`, `garmin`, `race-day`) do not import Firebase, Next.js, or `@milesstill/firebase`. They define ports (interfaces for the data they need, for example `PlanReadPort` and `ActivitySource`). `packages/firebase` implements them. The same logic runs in `apps/web`, in `apps/functions`, and in Storybook with in-memory data.

**Views in packages.** Every package, and the app, follows the view pattern: `src/views/<Name>/<Name>View.tsx` (repo rule `use-the-react-view-component-pattern`). A domain package exports its view components. The app route is a one-line file that renders one of them (D-072).

`packages/core` contains no business logic. Domain packages may depend on it; it must not depend on them.

## 6. Containers

| Container | Runs on | Responsibility |
| --- | --- | --- |
| **Web app** (`apps/web`) | Firebase Hosting (static files) | Renders every screen. Signs users in with the Firebase client SDK. Reads data directly from Realtime Database under rules (§8). Calls functions for privileged operations. |
| **Functions** (`apps/functions`) | Cloud Functions for Firebase | Every privileged write, as callables: roles, approvals, invitations, relationships, plans, Garmin connect and key, Race Day link and comments. Garmin import (hourly). Coach summaries and in-app notifications, from database triggers. |
| **Realtime Database** | Firebase | Application data. Clients subscribe to conversations, calendars, and logs for live updates. |
| **Storybook** (`apps/storybook`) | Run locally. Not deployed to end users. | Component library, brand demonstration page, and accessibility checks. (NFR-007) |

**Why most reads go straight to the database.** Athletes need quick logging and live messages. Reads that the signed-in user is allowed to make are cheap and fast this way. Writes that cross roles or touch secrets go through functions, so the server enforces the rules.

**Hosting paths.** Firebase Hosting serves `dist/hosting`, built by `pnpm build:hosting`. The app is at `/`, and Storybook at `/brand/` (D-065). `cleanUrls` is off so Storybook's `iframe.html` is served as a file. `firebase.json` has no rewrites. The browser calls functions as callables through the Firebase SDK (ADR-020), so the Race Day pages use the same path as the rest of the app.

## 7. Views and navigation

The app is a static export, so each route is a shell that loads its data on the client. Dynamic records (client, plan, race) are selected by query parameter, not by path segment, because a static export can't pre-render every record ID (ADR-003).

### 7.1 Routes

The route registry (`apps/web/src/navigation/routes.ts`) is the one list of pages. Navigation, access, and the placeholder pages are built from it, and its tests fail if a page file is missing or unlisted (D-073). The table below is that list.

| Area | Route | Feature | Roles | Phase | Build status |
| --- | --- | --- | --- | --- | --- |
| Public | `/` | Public front page, which sells the product to athletes first: a targeted text hero, how it works, the three screens (the plan, the check-in, the coach's view), what is different, plain facts, a route for coaches, and one action, repeated. Header: **Log in** when signed out, **Open app** when signed in. | Public; a signed-in user still sees it (D-121). |
| Public | `/why-miles-still/` | The story, with no sign-in: what the app is for, the beliefs it holds to, the coach's voice and the people behind the athlete (D-121, FR-024). | Public. |
| Public | `/sign-in/` | Google sign-in. A signed-in user goes on to `/app/`. | Anyone | 1 | Built |
| Public | `/invite/?i=` | Accept a coach's invitation (FR-004). `i` is the invitation UUID. | Anyone with the link | 1 | Built |
| Public | `/race/?t=` | Race Day follower page: read, and comment (FR-011). `t` is the link UUID. | Anyone with the link | 3 | Built |
| Public | `/coaches/?c=` | A coach's public profile, reached by direct link only (FR-003). | Anyone with the link | 1 | Built |
| Athlete | `/app/` | Training: this week's workouts as a list, then progress over the last twelve weeks (FR-008, FR-010). One page, two sections (D-109). | Athlete | 1 | Built |
| Athlete | `/app/check-in/` | Check-in: how the athlete feels, with a note and photos for the coach, and their injuries (FR-020, FR-021, FR-022). Injuries open in place, so the page has no query. | Athlete | 1 | Built |
| Athlete | `/app/log/?w=` and `?l=` | Add a run by hand, or open a run (FR-009). `w` is the planned workout. `l` is an existing or imported log, `<date>_<logId>`, with its comments and photos (FR-016, FR-017). Not in the navigation: Garmin is the record (D-118). | Athlete | 1 | Built |
| Athlete | `/app/messages/` | Conversation with the coach (FR-008). | Athlete | 1 | Built |
| Athlete | `/app/garmin/` | Connect, status, disconnect Garmin (FR-014, FR-019). | Athlete | 2 | Built |
| Athlete | `/app/race-day/?e=` | Race event, check-ins, follower comments (FR-011). `e` is the event. | Athlete | 3 | Built |
| Coach | `/app/coach/` | Athletes and who needs attention (FR-004, FR-006). | Coach | 1 | Built |
| Coach | `/app/coach/athlete/?a=&t=` | One athlete: week, progress, runs, health (injuries and recent notes with photos), messages, Garmin status, end coaching (FR-004, FR-006, FR-007, FR-020, FR-021). `a` is the athlete, `t` the tab. | Coach | 1 | Built |
| Coach | `/app/coach/plans/?p=` | Create, edit, assign plans (FR-005). `p` is the plan. | Coach | 1 | Built |
| Coach | `/app/coach/invitations/` | Create a one-day, single-use invitation (FR-004). | Coach | 1 | Built |
| Coach | `/app/coach/profile/` | Profile and pricing (FR-003). | Coach | 1 | Built |
| Admin | `/app/admin/users/` | Users, roles, suspension (FR-002). | Admin | 1 | Built |
| Admin | `/app/admin/applications/` | Coach applications (FR-002, FR-012). | Admin | 1 | Built |
| Admin | `/app/admin/templates/?t=` | Plan templates (FR-001). Deferred after the MVP (D-075), so not in the navigation. | Admin | Deferred | Placeholder only |
| Any signed-in | `/app/account/` | Account details, the distance unit (D-120), and sign-out (FR-013). | Any signed-in user | 1 | Built |
| Any signed-in | `/app/apply/` | Apply for a coach account (FR-012). | Any signed-in user | 1 | Built |

Routes are enforced twice. The shell hides and refuses the pages a role may not use, and the database rules and functions refuse the data. The shell is for usability only. It is not a security control.

Dynamic records are chosen by query parameter. Each route names its parameter in the registry, and the parameter is one letter. A page that is not built yet shows a placeholder with its requirements. In this build the only placeholder is `/app/admin/templates/`, which is deferred (D-075). Every other listed page is built.

### 7.2 Navigation

- **Signed-in shell.** Every `/app/` page sits in one shell: a header with the wordmark and an account menu (Account, Sign out), and a side navigation built from the registry. Only the sections the user's roles allow appear. Under 48em the side navigation opens from a menu button.
- **Sections.** Each role has its own section (Training, Coaching, Admin), and the account section is always present. A user with several roles sees several sections, and each section's pages stay separate (OQ-26).
- **Athlete bottom bar.** On phones, the athlete's three main places sit in a bottom bar: Training, Check-in and Messages. Adding a run by hand is a link from a workout, not a tab, because Garmin is the record (D-118). This supports NFR-006.
- **Access.** A page the roles do not allow is replaced by a "not available to your account" view inside the shell. The page itself is not rendered.
- **Skip link.** The first focusable element moves focus to the main content (NFR-002).
- **Account status.** The shell waits until roles and account status are both known. A `pending` or `suspended` account sees a status page in place of the app. An account with no status is a new account: it gets the normal shell, with the account pages and "Become a coach". The bell and the Account item are hidden for it (D-080).
- **Footer.** The public pages' footer is the wordmark and links to the story and to log in. Terms of Service, Privacy, the accessibility statement and a support contact are required for the dispute process (RISK-001) and for NFR-004, and are not built yet; they join the footer when their pages exist.

### 7.3 Demo mode

Demo mode runs the whole app on in-memory data, with no Firebase, so each role can be clicked through (D-077). It is for development only.

- `?demo=athlete`, `?demo=coach`, or `?demo=admin` starts it for the browser tab. `?demo=off` leaves it. Without a URL value, the role remembered for the tab is used, then `NEXT_PUBLIC_DEMO`.
- A production build always returns "off". The demo data loads through a dynamic import that a production build does not reach.
- The public pages (`/invite/`, `/coaches/`, `/race/`) use demo data too.

### 7.4 Installable app

The site has a web app manifest (`apps/web/app/manifest.ts`, built to `/manifest.webmanifest`), so a phone or a desktop browser can install it and open it as an app (D-115).

- **Opens on Training.** `start_url` is `/app/`, and the shell sends a signed-out visitor to sign-in. `scope` is `/`, so the front page, sign-in and invitation links stay inside the app window. The app opens `standalone`, with no browser bar.
- **Brand.** The window color and the splash screen are the brand's ink (`#12161A`). The name and short name are "Miles Still".
- **Icons.** 192 and 512 px icons as drawn, and a 512 px maskable icon with the mark inside the safe zone, so Android can crop it to any shape. They are rendered from `docs/brand/logo/icon-mi-ink.svg` by `scripts/build-app-icons.mjs`, which also renders the 180 px Apple icon. The PNGs are committed.
- **Shortcuts.** Press and hold the icon for Training, Check-in and Messages, the athlete's three main places (D-118).
- **iPhone.** `appleWebApp` metadata makes the home screen entry open as an app, with a translucent status bar over the ink.
- **No service worker.** The app has none, so it works only with a connection. Chrome's installability check reports no errors without one. Offline use is not specified in the PRD, so it is a possible later addition, not a gap against a requirement.
- The demo accounts are Alex Chen (athlete), Sam Rivera (coach, and admin in the admin role), and Jo Park (a second athlete).

## 8. Authorization

Three layers. Each one is necessary.

1. **Identity claims.** Firebase custom claims. Functions set them in the same step as the database copy of a role or status, and send the whole account state each time, because `setCustomUserClaims` replaces every claim. The claims are:
   - `roles`: a map with one key per role the account holds, each set to `true`. The keys are `admin`, `coach`, and `athlete`. A role not held is absent, never `false`. One account can hold more than one role; the owner holds `coach` and `athlete` (ADR-014). The shape is ADR-023.
   - `status`: a string, `active`, `suspended`, or `pending`. An account with no status has no claim.

   The claims are small, and they are the only source the rules trust for access. The database copies (`users/{uid}/roles`, an array for display, and `users/{uid}/status`) are never read to decide access.
2. **Database rules.** Realtime Database rules allow reads and writes according to the claims, the user's own UID, and relationship records (coach–athlete relationship). Rules are tested against the emulator (RISK-004).
3. **Function checks.** Every privileged operation is a callable that re-checks the caller before it writes. Each callable's access rule is declared in `apps/functions/src/policy.ts`, and the type check fails if one is missing. Functions are the only writers for roles, status, applications, invitations, relationships, plans, the Garmin key, and Race Day data.

**Status gate.** A role-only callable or rule needs `status` = `active` as well as the role. A pending account, or a new account with no status, cannot use a role callable, even if it holds the role (D-079). Two callables are signed-in only: `submitApplication` and `acceptInvitation`. They need sign-in and no suspension, so a new account can apply or accept an invitation.

**Last admin.** `setRoles` and `setStatus` refuse any change that would leave no active admin. The check and the write run under a short lease lock on `private/adminLock` (10 seconds). The lock is not a database rule. It reads the whole `users` list, which is fine at MVP scale (D-081).

**Suspension.** `setStatus` writes `suspended` to the database and to the claims, and revokes the account's refresh tokens, so the claim applies at once. The shell then shows the suspended status page in place of the app. Role callables and role rules refuse the account. The owner can still read their own roles, status, and application, so the page can say why. The owner's profile writes are refused (DLD section 5).

**Garmin is owner only.** `connectGarmin` refuses any account not listed in `GARMIN_ALLOWED_UIDS` (PRD section 8). The check runs before the key is checked (D-082).

**Photos.** Storage rules cannot read the Realtime Database, so they cannot tell whether a coach is the athlete's coach. A photo is therefore written by its author under `photos/{uid}/{id}` (an active athlete or coach, an image, 5 MB at most) and read by nobody directly. `getAttachmentUrls` checks that the caller is the athlete or their active coach, and returns a link that works for 15 minutes. An athlete can still open the photos of a past coach, and a coach loses access when coaching ends (D-117, ADR-024).

**Agent keys (D-124, D-125, ADR-025).** An athlete or coach can make keys for an AI agent. A key is `msk_<id>_<secret>`. The function stores only the SHA-256 hash of the secret, and shows the key once. A request is authenticated on the server: the key is found by its id, the hash is compared in constant time, the key must be unrevoked and unexpired, and the owner's status must be `active`. The key's scopes are cut to what the owner's roles allow now, so a lost role removes the scope at once. Each route names one scope and runs the same handler the app's write runs, with the same checks. A key is never accepted for role or status changes, application decisions, Garmin connection, or key management.

**Public reads.** Three callables need no account: `getInvitationPreview`, `getRacePublic`, and `postRaceComment`. The public coach profile is a database read of its public fields (D-096). For invitations and race pages, the UUID in the link is the only key.

## 9. Data

### 9.1 Storage model

Realtime Database is a single JSON tree. Data is organized by who reads it. Keys use `athleteId`, the athlete's uid. Every path is built in `packages/firebase/src/paths.ts`.

| Top-level path | Contents | Read by | Written by |
| --- | --- | --- | --- |
| `users/{uid}/profile` | Display name, email, photo, creation time | Owner. Admins (user list). | Owner, once, at first sign-in. Refused while suspended. |
| `users/{uid}/preferences` | The distance unit: `mi` or `km` (D-120) | Owner. Admins (user list). | Owner, to either unit. Refused while suspended. Any other field is refused. |
| `users/{uid}/roles` | Roles, as an array of role names (for display) | Owner. Admins. | Functions |
| `users/{uid}/status` | `active`, `suspended`, or `pending`. No value for a new account. | Owner. Admins. | Functions |
| `coachProfiles/{coachId}` | Public profile: bio, photo link, qualifications, offerings (pricing as text) | **Anyone, including signed-out visitors.** Public fields only (D-096). | Coach, directly, under rules |
| `applications/{uid}` | Coach application: reason, status, decision, decision time | Owner. Admins. | Functions (`submitApplication`, `decideApplication`) |
| `invitations/{inviteId}` | Invitation: coach, label, status (`pending`, `accepted`, `revoked`), expiry, accepted by | Coach who created it. The invitee only through `getInvitationPreview`. | Functions |
| `relationships/{coachId}/{athleteId}` | Coach–athlete relationship: `active` or `ended`, start and end | Coach, athlete | Functions |
| `athleteCoach/{athleteId}` | The coach's id for the athlete (one coach per athlete) | Athlete, and the coach it names | Functions |
| `coachDashboards/{coachId}/{athleteId}` | Client summary for the coach's list (section 10.8) | Coach | Functions (triggers) |
| `plans/{athleteId}/{planId}` | Assigned plan: name, description, dates | Athlete, coach of the athlete | Functions (`assignPlan`) |
| `planDrafts/{coachId}/{planId}` | The coach's draft plan, with its workouts. Not visible to the athlete. | Coach only | Functions (`savePlan`) |
| `workouts/{athleteId}/{date}/{workoutId}` | Planned workouts, by date | Athlete, coach of the athlete | Functions (`assignPlan`) |
| `reflections/{athleteId}/{date}` | The athlete's note on a day: how they feel or how a run felt (1 to 10), a comment, and up to four photos. The day need not have a run. Written before or after a run is imported; the import never changes it (D-111, D-116). | Athlete. Coach for their athletes (read only) | Athlete |
| `injuries/{athleteId}/{injuryId}` | An injury as it stands: title, severity (`noticed`, `managing`, `needs-attention`), `open` or `healed`, the day it started, the trend of its last update. Never deleted; a healed injury is final. | Athlete. Coach for their athletes (read only) | Athlete |
| `injuryUpdates/{athleteId}/{injuryId}/{updateId}` | One entry in an injury's history: reported, update or healed, with severity, a note and up to four photos. Written once, in the same update as the injury's new severity. | Athlete. Coach for their athletes (read only) | Athlete, create only |
| `logs/{athleteId}/{date}/{logId}` | Run logs, manual or Garmin. Imported logs keep `original`. | Athlete, coach of the athlete | Athlete (manual logs, and edits to own logs). Functions (import). |
| `strengthSessions/{athleteId}/{date}/{sessionId}` | Strength sessions, manual or Garmin (D-123). No distance. Imported sessions keep the Garmin id and the activity type key. | Athlete (own manual sessions). Coach, while active. | Athlete creates, edits and deletes manual sessions. Functions write Garmin sessions. |
| `conversations/{athleteId}/meta` | Last message time and sender | The two participants | The two participants, under rules, in the same update as a message |
| `conversations/{athleteId}/messages/{messageId}` | Messages between the athlete and their coach | The two participants (newest 200 shown) | The two participants, create only |
| `comments/{athleteId}/{logId}/{commentId}` | Comments on a run: text, photos, or both | The two participants | The two participants, create only |
| `notifications/{uid}/{notificationId}` | In-app notification: kind, text, link, read time, dismissed time | Owner | Functions (create). Owner (sets `readAt`, then `dismissedAt`, once each). |
| `garminStatus/{athleteId}` | Connection state, last import, last failure. No secrets (D-076). Indexed by `state`. | Athlete, and their coach (read-only) | Functions |
| `private/garmin/{athleteId}` | Encrypted Garmin key record | **Nobody on the client.** Functions only. | Functions |
| `private/adminLock` | Lease for the last-admin check | Nobody on the client | Functions |
| `raceEvents/{athleteId}/{eventId}` | Race event: name, date, coach notes, optional unit and goals (distance, pace per km), shared fields, link id, active flag, deactivation time, commenting flag | Athlete, coach of the athlete | Functions (`saveRaceEvent`, `setCommenting`) |
| `raceEvents/{athleteId}/{eventId}/checkIns/{checkInId}` | Manual check-ins: time, note, optional place | Athlete, coach. Followers through `getRacePublic`, when shared. | Athlete, directly, under rules |
| `raceEventOwner/{eventId}` | The athlete's id for the event. Lets the rules find the athlete of a comment's event. | Athlete named in it | Functions (`saveRaceEvent`) |
| `raceLinks/{linkId}` | Race link to event | Functions only | Functions |
| `raceComments/{eventId}/{commentId}` | Follower comments: name, text, status (`visible`, `hidden`, `deleted`) | Athlete, coach of the athlete. Followers through `getRacePublic`, visible comments only. | Followers through `postRaceComment`. Athlete through `hideComment`. |
| `raceCommentLimits/{linkId}` | Recent comment times, for the rate limit | Functions only | Functions |
| `templates/{templateId}` | Plan templates. **Deferred after the MVP (D-075). Not built.** | — | — |

**Photos.** A photo is an object in Cloud Storage at `photos/{authorUid}/{photoId}`, where the author is the athlete or, for a comment, the coach. The record that holds it stores `{ id, path, contentType, bytes, width, height, alt? }`, in a map of slots `0` to `3`, so a record cannot hold more than four. No link is stored: a link would outlive the right to see the photo (D-117).

**Date keys.** Calendar data is keyed by ISO date (`2026-12-20`). Realtime Database sorts by key, so a date range is a single ordered read.

**Denormalization.** Coach dashboards show client summaries. They are stored under the coach's path (`coachDashboards/{coachId}/{athleteId}`). Database triggers recompute the row from the database on each change to a log, workout, message, comment, or relationship. The row is removed when the relationship ends. This keeps the dashboard to one subscription.

**Changes from the first draft.** Keys are `athleteId`, not `clientId`. Conversations and log comments are keyed by the athlete's id, not by a conversation id. Logs and workouts are keyed by date. `users/{uid}` splits into `profile`, `roles`, and `status`. Added: `planDrafts`, `athleteCoach`, `raceEventOwner`, `raceCommentLimits`, `private/adminLock`, and `notifications`. `garminStatus` is indexed by `state`.

### 9.2 Domain model

| Entity | Key attributes | Relationships |
| --- | --- | --- |
| User | uid, roles (claim: a map of `true` values; database copy: an array), status (`active`, `suspended`, `pending`, or none for a new account), verified Google email | Holds one or more roles. The owner holds coach and athlete. |
| Coach profile | bio, photo link, qualifications, offerings (pricing is display text) | Owned by one coach. Public. |
| Coach application | status (pending, approved, rejected), reason, decision note | One per user. |
| Client relationship | coach, athlete, status (active, ended), start and end time | One coach per athlete. The coach can end it (`endRelationship`). |
| Invitation | coach, label, status (pending, accepted, revoked; expired is derived), one-day expiry, single use (OQ-20), accepted by | Created by a coach for one athlete. Accepted once, by the Google account that opens it. |
| Client summary | missed, planned, and completed runs in the last seven days; unread messages and comments; open injuries and the worst severity; last log date | One per relationship, stored under the coach. |
| Template | name, description, duration, weekly structure. **Deferred (D-075).** | Created by admin. Copied, never linked, into plans. |
| Plan | athlete, name, description, start and end dates. The coach keeps drafts (`PlanDraft`). No status: an assigned plan is active by date. | Contains planned workouts. |
| Planned workout | date, title, type (run types, rest, cross training or strength),  distance, duration, zone, notes | Belongs to one plan. Matched by logs. |
| Log | source (manual or garmin), date, distance, duration, zone, feeling, comment, match, `original` for imports | Belongs to one athlete. Imported logs keep original values (FR-017). |
| Imported activity | Garmin activity id, start, date, distance, duration, five heart-rate zone times | Becomes a garmin log. The log keeps the dominant zone only (OQ-H9). |
| Garmin connection | state (connected, needs-reconnect, disconnected), last import, last failure reason. The key is encrypted in `private/garmin`. | One per athlete. |
| Race event | name, date, coach notes, shared fields, link UUID, active flag, deactivation time (one month after the event), commenting on or off | Belongs to one athlete. |
| Race check-in | time, note, optional place, source (manual) | Belongs to a race event. |
| Conversation | participants, meta, messages (text up to 4,000 characters; sent messages are not edited or deleted) | Between an athlete and their coach. |
| Log comment | athlete, log, author id and display name, text up to 2,000 characters or photos or both, time; not edited or deleted | Belongs to one run. |
| Strength session | source (manual or garmin), date, duration, optional name, zone, sets, reps, heart rate, calories, the Garmin id and type key. No distance and no pace (D-123). | Records |
| Check-in note | athlete, day, feeling 1 to 10, comment up to 2,000 characters, up to four photos | One per athlete per day. Read by the coach. |
| Injury | athlete, title, severity, status, start day, trend, healed time | Has a history of updates. Read by the coach. |
| Injury update | kind (reported, update, healed), severity, note up to 2,000 characters, up to four photos, time | Belongs to one injury. Never edited or removed. |
| Attachment | id, Storage path, type (JPEG, PNG or WebP), size, width, height, alt text | On a note, a comment or an injury update. |
| In-app notification | kind (message, comment, plan, import, injury, note), title, body, link, read time, dismissed time | To one user. Messages and comments collapse within five minutes (D-097). |
| Race comment | event, author name (named, not anonymous, OQ-23), text, status (visible, hidden, deleted) | Belongs to a race event. Written by followers. |

A copied template is independent of the template after it's copied. Editing or deleting a template doesn't change plans already assigned (FR-001, FR-005).

Matching an import to a planned workout (FR-016) uses the date. The product is distance running only, so sport is not a matching key. An athlete can always change the match. The matching result never overwrites the original import.

## 10. Key flows

### 10.1 Coach invites an athlete (FR-004, OQ-03)

1. The coach calls `createInvitation` (function). The function checks the `coach` role and an `active` status. It writes `invitations/{uuid}` with status `pending`, an expiry 24 hours after creation, and single use (OQ-20).
2. The coach gets the link `/invite/?i={uuid}` and sends it to the athlete outside the app. The app sends no email.
3. The athlete opens the link. The page reads the preview through `getInvitationPreview` (public). When the athlete is signed in, the page calls `acceptInvitation`. Signing in with Google, or creating the account, is the same step.
4. `acceptInvitation` checks that the invitation is pending and not expired, that it is not the coach's own, and that the athlete has no coach. It then makes two claims, each a transaction: `athleteCoach/{athleteId}` from nothing to the coach (one coach per athlete), and the invitation from pending to accepted (single use). Then one update writes the relationship, adds the `athlete` role, and sets status `active` if the account has none. A pending coach applicant stays pending. If the update fails, both claims are released, so the invitation can be used again. The account claims are set after that. If setting them fails, the claims lag until the next role or status change. This is rare and accepted (D-094).
5. A revoked, expired, or already-used invitation returns a clear message. An athlete who already has a coach can't accept a second invitation.

Invitation links are not listed anywhere. The coach can see only their own invitations (RISK-009). The coach can revoke a pending invitation before it is accepted (OQ-20).

**Ending coaching (FR-004).** The coach calls `endRelationship`. It sets the relationship to `ended`, with an end time, and removes `athleteCoach/{athleteId}` and the coach's summary row, in one update. The rules check the relationship's status, so the coach loses access to the athlete's plans, logs, and messages at once (D-095).

### 10.2 Athlete connects Garmin (FR-014)

1. The athlete enters a Personal API key on `/app/garmin/`. The key goes to `connectGarmin` through the Firebase SDK, and the form clears it after submit.
2. The function refuses any account not listed in `GARMIN_ALLOWED_UIDS`. This check runs first (D-082).
3. The function asks Garmin for a token with the key. A refused key stores nothing. A rate limit or other Garmin error also stores nothing, and the message does not repeat Garmin's reason.
4. The function encrypts the key with AES-256-GCM. The athlete id is part of the authenticated data, so a ciphertext copied to another athlete's path does not open. The data key comes from an environment variable for now (ADR-007, D-098). The function writes the ciphertext to `private/garmin/{athleteId}`, and `garminStatus/{athleteId}` as `connected`, in one update.
5. The function returns the status. It never returns or logs the key.

Disconnect deletes the ciphertext, sets the state to `disconnected`, and keeps the last import time. Imports stop for that athlete. The athlete is also told to delete the key in Garmin Connect.

### 10.3 Automatic Garmin import (FR-015, FR-016)

1. One scheduled Cloud Function runs every 60 minutes (ADR-019, OQ-16). It reads the athletes whose `garminStatus.state` is `connected`, through an index on `state`.
2. It imports three athletes at a time (OQ-H3). Each athlete runs in its own try and catch. The run has a 540-second timeout.
3. For each athlete, the window runs from the last successful import minus a two-day overlap, or the last 14 days for a first import, to tomorrow. All days are UTC (OQ-H12). The overlap catches activities that Garmin finished after the last run. The run reads the key, requests a token, and stores no token (ADR-004).
4. A new activity becomes a garmin log, with the import kept as `original`. A known activity is applied to its existing log. An edited log keeps the athlete's values and match. An unedited log follows Garmin, and its `original` is refreshed (D-085). A run that changes nothing is not written. No duplicate is created (FR-015).
5. Matching (FR-016) uses the training rule: the same date, the closest distance, and rest workouts excluded. The athlete's own match is never replaced. An unmatched run is unplanned.
6. On success, the status records the time of the last import and clears the last failure. This happens only while the status is still `connected`. A refused key (401 or 403) sets `needs-reconnect` and stops. A rate limit records nothing, and the next run tries again. Any other failure records the time and a fixed reason, and the status stays `connected` (FR-019). Logs and reasons never hold the key, a token, or a response body.

The activity search response already carries distance, duration, heart rate, training effect, training stress, and time in heart-rate zones, so no per-activity detail call is needed for the fields in FR-015. A Personal API token lasts 24 hours and cannot be refreshed, so each run requests a new one (ADR-004). This flow applies to personal use only (ADR-004). Logs keep the dominant heart-rate zone. The time in each zone is not stored on the log (OQ-H9). Garmin's contract has no live endpoint, so race days use the same hourly rate. `LIVE_EVENT_SPLIT` is a split type on completed activities, which appears only after upload.

### 10.4 Athlete's runs and notes (FR-009, FR-019, FR-020)

Garmin is the athlete's record (D-118). The hourly import writes each run. A run Garmin did not record is added by hand from the workout ("Add this run by hand"): the client writes the log directly under the rules, and the database SDK queues the write while offline. When a later import is the same run, which is a manual log for the same planned workout, or the only manual log of the day at about the same distance, the import takes the manual log over instead of adding a second. It becomes a Garmin log with the activity's figures as `original`, and keeps the athlete's own figures, comment and workout, so a run that differs from Garmin shows as edited and can be reset. How a day felt is a separate note (`reflections`), so it never depends on either source.

### 10.5 Coach messages an athlete (FR-007, FR-008)

Messages and log comments are written directly to the database, under rules that limit participants to the athlete and their coach (D-076). The client never calls a function to send one. A send writes the message and the conversation's meta in one update. Messages and comments can be created, but not edited or deleted, from the client (D-091). Database triggers write the in-app notifications (`notifyOnMessage`, `notifyOnComment`). A message or comment within five minutes of an unread notification of the same kind and link updates that notification instead of adding one (D-097). Plans (written by `assignPlan`) and imports (written by the scheduled run) also notify. Other channels are later (OQ-07).

### 10.6 Race Day follower (FR-011, OQ-09, OQ-22)

1. The athlete creates a race event (`saveRaceEvent`). The function creates a UUID v4 link (122 random bits), stores it at `raceLinks/{uuid}`, and sets the event active. Commenting starts off; the athlete turns it on with `setCommenting` (D-089, OQ-H8). The editor starts with nothing shared (D-106).
2. The athlete shares the link offline, for example by text message.
3. The follower opens `/race/?t={uuid}`. The page calls `getRacePublic`, a public callable. It returns the name, the date, the coach notes and check-ins if the athlete shared them, and the visible comments. It never returns the athlete id, the link id, or the deactivation time. The page reloads every 30 seconds while it is visible.
4. A follower posts with `postRaceComment`, a public callable, with a name of 1 to 60 characters and text of 1 to 1,000 characters. The function checks that the link is live and commenting is on, then applies the rate limit: five comments in any ten minutes, and twenty in any 24 hours, per link (D-088). A refused comment writes nothing. Followers are named, not anonymous (OQ-23).
5. The athlete can deactivate the link, hide a comment (`hideComment`), or turn commenting off (`setCommenting`). The athlete writes check-ins directly, under rules. Spam is handled by hand, comment by comment (OQ-23).
6. The link ends one month after the event. `deactivatesAt` is the start of the UTC day after the same date one month later. No scheduled job runs. Each call checks whether the link is live. An unknown, inactive, or ended link returns not-found, and the page shows the same words for all three (D-087). Deactivation and expiry give the same result.

### 10.7 Admin approves a coach (FR-002, FR-012)

The admin calls `decideApplication`. Approval adds the `coach` role and sets status `active`, in the database and in the claims, in one step. A suspended applicant cannot be approved. Rejection keeps the account `active` with no coach role, and the decision is final (OQ-H14). The applicant is not told in-app, because the notification kinds do not include application decisions (OQ-H18). The applicant gets the new claims after the next token refresh or sign-in.

### 10.8 Coach roster summary (FR-006)

Database triggers (`refreshSummaryOnLog`, `refreshSummaryOnWorkout`, `refreshSummaryOnMessage`, `refreshSummaryOnComment`, `refreshSummaryOnRelationship`) recompute the athlete's row for their coach from the database on each change. The window is the seven days before today, in UTC. A run is a workout that is not a rest. A run is completed when its day has a log, and missed when its day has passed with no log. Unread messages are the athlete's messages after the coach's last one. Unread comments are the athlete's comments on runs in the last 14 days, after the coach's last comment on that run. A relationship that becomes active gets a row, and one that ends loses it. If two triggers race, the row can be one change behind until the next change. This is accepted for the MVP.

### 10.9 Athlete checks in (FR-020, FR-021, FR-022)

On Check-in the athlete writes a note for a day, with a feeling, a comment and photos, for a day with a run or without one, and reports and updates injuries. Each photo is resized in the browser (2048 px, JPEG, EXIF removed) and uploaded to Storage as it is chosen, so saving only writes the descriptions. An injury and its first entry are written in one update. An update writes the injury's new severity and trend and a new entry in the same update, and healing writes `healed` and the time and a last entry. The rules make a healed injury final and the history write-once. Functions notify the coach (`notifyOnInjuryUpdate`, `notifyOnNote`) with generic text, never the content, and `refreshSummaryOnInjury` keeps the coach's roster row current. An injury that needs attention raises a flag on the coach's list; one that is noticed or being managed does not.

### 10.10 A photo is read (D-117)

A view asks `getAttachmentUrls` for the photos on a record, naming the athlete whose record it is. The function checks that the caller is that athlete or their active coach, that each photo is in the athlete's or the athlete's coach's folder, and then returns a signed link that works for 15 minutes. The client keeps the links until a minute before they expire. Nothing reads Storage directly.

## 11. Operations and observability

- **Environments.** Planned: three Firebase projects, `dev`, `staging`, and `prod`. In use: one project, `miles-still` (D-066). Local development uses the Firebase Emulator Suite. `firebase.json` starts the database (port 9100) and functions (port 5101) emulators. The Auth emulator is not in `firebase.json` yet (OQ-H20). Rule tests run against the database emulator (RISK-004).
- **Logging.** Functions log structured events: sync start, sync end with counts, and errors. Garmin errors are logged with the athlete id, the error class, and the status number. Key values, tokens, response bodies, and personal health data are never logged. No automated log filter test exists yet (OQ-H21).
- **Alerting.** The brief says nothing about alerting. Proposed: alert on sync failure rate per hour and on any function error rate above a threshold. Thresholds are TBD (OQ-H6).
- **Backups.** Daily export of Realtime Database to a separate bucket. Retention is set before other users (OQ-11).
- **Performance.** Targets are TBD (OQ-12). The design's main cost is Garmin polling. It scales with the number of connected athletes and the interval.

**The agent API.** Every request to `api` is recorded in `auditLog/{uid}` with the key id, route, status and time, never the body or the key. Each key is limited to 60 requests a minute and 2,000 a day (`rateLimits`). A write with an `Idempotency-Key` keeps its answer for 24 hours (`idempotency`). None of these paths has a client rule. Their cleanup is not built (OQ-H29).

## 12. Architecture decisions

Each decision is listed with its status. Accepted decisions are not edited in place. A changed decision gets a new ADR that supersedes the old one.

**ADR index**

| ADR | Title | Status |
| --- | --- | --- |
| 001 | Firebase as the platform | Accepted |
| 002 | Turborepo, Next.js, Mantine, Storybook | Accepted |
| 003 | Next.js as a static export | Accepted, for Hosting |
| 004 | Garmin via the Personal API, TypeScript port | Accepted, personal use only |
| 005 | Google sign-in only | Accepted |
| 006 | No payment processing | Accepted |
| 007 | Garmin key storage: envelope encryption | Proposed. Interim environment data key in the build (D-098) |
| 008 | Authorization in three layers | Proposed (built as §8) |
| 009 | Scheduled import with per-athlete tasks | Superseded by ADR-019 |
| 010 | Race Day through a UUID link and a function | Superseded by ADR-020 |
| 011 | Delegated access as grants | Superseded by ADR-016 |
| 012 | Client-rendered views in place of server components | Proposed (built as described) |
| 013 | Cloud Functions for Firebase for server functions | Accepted |
| 014 | Roles as a set on one account | Accepted. Claim encoding superseded by ADR-023 |
| 015 | Athlete invitations by UUID link | Accepted |
| 016 | Delegated access removed for the MVP | Accepted |
| 017 | Domain packages own their rules and views | Accepted |
| 018 | The route registry drives navigation and access | Accepted |
| 019 | Hourly Garmin import in one scheduled function | Accepted. Supersedes ADR-009 |
| 020 | Race Day through callable functions | Accepted. Supersedes ADR-010 |
| 021 | Functions import domain code through subpaths | Accepted |
| 022 | Data layer: per-domain adapters and providers | Accepted |
| 023 | Role claims as a map of true values | Accepted. Supersedes ADR-014 in its claim encoding |
| 024 | Cloud Storage for photos, read through signed links | Accepted. Extends ADR-001 |

### ADR-001 Firebase as the platform
**Status:** Accepted. **Context:** The brief specifies Firebase. **Decision:** Use Firebase Auth, Realtime Database, Hosting, and Functions. **Consequences:** Realtime Database security rules are the main authorization surface. Costs depend on connections and downloads.

### ADR-002 Turborepo, Next.js, Mantine, Storybook
**Status:** Accepted. **Context:** The brief. **Decision:** As in §4 and §5. **Consequences:** Business logic is in packages, so the Next.js app is replaceable.

### ADR-003 Next.js as a static export
**Status:** Accepted, for Hosting. **Context:** Static built artifacts on Firebase Hosting (owner decision). A static export can't use server actions, route handlers, middleware, or dynamic routes without pre-rendering every record. **Decision:** Build `apps/web` with `output: 'export'`. Records are selected by query parameter (§7). All server work goes through functions. **Consequences:** Views load data on the client. This departs from the repo's view-component pattern, which is "typically" server components (ADR-012).

### ADR-004 Garmin via the Personal API, TypeScript port
**Status:** Accepted, for personal, non-commercial use only (PRD §14). Garmin's FAQ says the Personal API is not for commercial applications serving multiple end users (PRD §8), so this ADR must be revisited if the app is opened to other people or used commercially (OQ-17). **Context:** The Personal API uses a user-created key, exchanged for an OAuth2 token valid for 24 hours or until the key expires. It is pull-only. The Garmin contract (`docs/garmin/personal-api.openapi.json`, with `docs/garmin/README.md`) is the API reference. **Decision:** Generate a typed TypeScript client from the Swagger spec into `packages/garmin`. Don't run the Python package. Don't use its file-based token cache, which is written for one user's machine. Request a new token for each import run, because there are no refresh tokens. **Scope:** Only the athlete role calls Garmin. Coach and Admin roles read the imported data from the database. **Consequences:** Import code is isolated behind an `ActivitySource` interface in `packages/garmin`, so a different source (Developer Program, uploaded files) can replace it without touching other packages.

### ADR-005 Google sign-in only
**Status:** Accepted. **Context:** Owner decision (PRD §14). **Decision:** Firebase Auth with the Google provider only. **Consequences:** No password storage or reset flows. An invitation is accepted by the Google account that opens it (FR-004).

### ADR-006 No payment processing
**Status:** Accepted. **Context:** Owner decision. **Decision:** No payment provider integration. Pricing is display text. **Consequences:** No payment data is stored. Disputes (RISK-001) cover services only.

### ADR-007 Garmin key storage: envelope encryption
**Status:** Proposed. Interim in the build: the data key comes from the `GARMIN_KEY_ENCRYPTION_KEY` environment variable, as AES-256-GCM, until Cloud KMS is in place (D-098). **Context:** Garmin keys are personal credentials that must survive between scheduled runs (RISK-007). **Decision:** Encrypt each key with a Cloud KMS data key. Store the ciphertext under `private/garmin/{athleteId}`. No client can read that path. Only functions use KMS. **Alternatives considered:** Secret Manager secret per athlete. Works, but adds one secret per user and more admin overhead at scale. Revisit if the key count or audit needs change. **Consequences:** A leak of the database alone doesn't expose keys. Access to KMS is the control to guard.

### ADR-008 Authorization in three layers
**Status:** Proposed. **Context:** NFR-005 and RISK-004. **Decision:** Claims, rules, and function checks, as in §8. Sensitive writes only through functions. **Consequences:** More functions to maintain. Easier to audit.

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
**Status:** Accepted. The encoding of the `roles` claim is superseded by ADR-023; the rest of this decision stands. **Context:** The owner is both coach and athlete, and the product keeps separate roles (PRD §4, §14). A single `role` claim can't express that. **Decision:** Store roles as a set in the `roles` claim and in `users/{uid}`. Rules check membership, not equality. A coach's role does not grant the athlete role or the reverse; each view is limited to what its role may do. **Consequences:** The coach and athlete views are separate areas, with no switch control (OQ-26). Rules tests must cover accounts with both roles.

### ADR-015 Athlete invitations by UUID link
**Status:** Accepted. **Context:** Owner decision (PRD §14, OQ-03): the coach creates a personal link, sends it outside the app, and the athlete signs in and accepts. Each athlete has one coach. **Decision:** `invitations/{uuid}` holds each invitation. Functions create, accept, and revoke it. The invitee reads it only through a function, by UUID. **Consequences:** No email provider is needed for the MVP. Links are valid for one day and single-use (OQ-20). Forwarded links are a risk (RISK-009).

### ADR-016 Delegated access removed for the MVP
**Status:** Accepted. **Context:** The owner judged delegated access overkill for the MVP (PRD §14). It supersedes ADR-011. **Decision:** No delegated access. A coach works directly with their athletes. Remove the `delegations` path, the client-assignment entity, and delegate checks from the rules and functions. **Consequences:** Rules are simpler, and only the athlete and their coach can reach an athlete's data.

### ADR-017 Domain packages own their rules and views
**Status:** Accepted (D-072). **Context:** A single app folder would collect every feature, and parallel work on it would collide. The owner wants business logic and components in packages, split by area of the business, with the app limited to routing and orchestration. **Decision:** One package per domain (`identity`, `coaching`, `training`, `messaging`, `garmin`, `race-day`) and a small `shared` kernel. Each domain package holds its rules, its ports, and its views, in the view pattern. `packages/firebase` implements the ports. `apps/web` routes and composes. Allowed dependencies are fixed in `scripts/check-boundaries.mjs`. **Consequences:** Features can be built in parallel with little shared-file contention. Domain logic is testable without the emulator or the browser. A new package needs a decision and an entry in the checker. Views in a domain package take links and callbacks as props, so they do not import Next.js.

### ADR-018 The route registry drives navigation and access
**Status:** Accepted (D-073). **Context:** The shell, the access checks, and the placeholder pages each need the list of pages and the roles that open them. Three copies drift apart. **Decision:** One registry, `apps/web/src/navigation/routes.ts`, lists every page with its path, label, icon, section, roles, requirements, and phase. Navigation and access are computed from it by pure functions. Tests fail if a registry entry has no page file, or a page file has no entry. **Consequences:** Adding a page is one registry entry and one page file. The registry is a shared file, so a route change goes in its own change. Access is still enforced by the database rules and functions, as ADR-008 requires.

### ADR-019 Hourly Garmin import in one scheduled function
**Status:** Accepted. Supersedes ADR-009. **Context:** ADR-009 proposed a scheduler that enqueues one Cloud Task per due athlete, every 15 minutes. The owner agreed to an hourly import (OQ-16), and the built import does not need a queue. Garmin is pull-only, and its limits are unpublished (PRD section 8). **Decision:** One scheduled Cloud Function runs every 60 minutes, with a 540-second timeout. It reads the athletes whose `garminStatus.state` is `connected`, through an index on `state`. It imports three athletes at a time (`IMPORT_CONCURRENCY`), and each athlete runs in its own try and catch, so one failure does not stop the others. A rate limit is retried inside the Garmin client (four attempts, capped backoff), and then waits for the next run. **Kept from ADR-009:** the athlete is the unit of work, the concurrency is a tuning value (OQ-H3), Garmin is not called in bursts, and a failure is visible in `garminStatus` (FR-019). **Consequences:** No Cloud Tasks queue and no Cloud Scheduler job of our own. Import latency is up to one hour plus the run time. One run must finish inside 540 seconds. If the roster grows past that, the design needs a new decision. The function has been tested only against in-memory fakes (OQ-H20).

### ADR-020 Race Day through callable functions
**Status:** Accepted. Supersedes ADR-010. Its consequence that there are no HTTP routes is superseded by ADR-025. **Context:** FR-011 needs a public page with no account, and followers who can comment. ADR-010 named two HTTP endpoints, `GET /api/race/{uuid}` and `POST /api/race/{uuid}/comments`. The build uses callables, described by the same typed contract as every other function, so the browser calls and the handlers cannot drift apart. No Hosting rewrite is used. **Decision:** The link is a UUID v4. It is live while the event is active and before its deactivation time, which is the start of the UTC day after the same date one month later. The athlete can deactivate it earlier. Public reads and follower comments are public callables (`getRacePublic`, `postRaceComment`), and the athlete's actions are role callables (`saveRaceEvent`, `setCommenting`, `hideComment`). The database is never readable by followers. Each call checks liveness. An unknown, inactive, and ended link all return not-found, so a follower cannot tell them apart. Comments are rate limited per link, with a sliding window: five in ten minutes and twenty in 24 hours, checked in one transaction (RISK-008). **Consequences:** No HTTP routes to protect or version. The access rule of each callable is in `policy.ts`. There is no scheduled deactivation job. Two public callables need rate limits and moderation (RISK-008). `getInvitationPreview` has no rate limit yet (OQ-H26).

### ADR-021 Functions import domain code through subpaths
**Status:** Accepted. **Context:** `apps/functions` bundles the domain packages it uses, into one file. A package's index also exports its views, which pull in React and Mantine. The first build carried about 415 KB of them. **Decision:** The functions import values from a domain package only through a subpath: `@milesstill/<domain>/model` (or `/model/records`, `/model/users`), `/contracts`, `/roles`, `/client`, `/source`, and `@milesstill/firebase/paths`. A type-only import from an index is allowed, because the build erases it. A domain export that the functions need gets a subpath first. **Consequences:** On this branch the bundle is about 84 KB and holds no React or Mantine strings. The rule is kept by review and by checking the bundle, because `apps/functions` is not in `scripts/check-boundaries.mjs`. A lint or boundary check would make it automatic.

### ADR-022 Data layer: per-domain adapters and providers
**Status:** Accepted. **Context:** ADR-017 has each domain package define its ports and `packages/firebase` implement them. It does not say where each adapter lives, or how the app supplies the ports to the views. **Decision:** Each domain has one adapter folder, `packages/firebase/src/<domain>/`, with a `create<Domain>Ports(deps)` function (and public variants for the pages with no sign-in: `createCoachingPublicPorts`, `createRaceDayPublicPorts`). Paths come from `packages/firebase/src/paths.ts` only. Each domain package exports a provider and a hook. `apps/web/src/data/DataProviders.tsx` mounts the providers inside the signed-in session, and builds the ports once per set of deps (`useMemo`). The public pages mount their own providers. Demo mode swaps in the in-memory ports (D-077). **Consequences:** A new domain is one adapter folder, one provider line, and its tests. Adapters take a small store seam, so tests run on a fake database. A view that is rendered outside its provider throws, so the wiring is checked when a page loads.

### ADR-023 Role claims as a map of true values
**Status:** Accepted. Supersedes ADR-014 in its claim encoding only. **Context:** ADR-014 says roles are a set in the `roles` claim. A custom claim is a JSON object, and the database rules need a simple membership test. **Decision:** The `roles` claim is a map. Each role the account holds is a key set to `true`, and a role not held is absent, never `false`. The keys are `admin`, `coach`, and `athlete`. The `status` claim is a string (`active`, `suspended`, `pending`) and is absent for a new account. Every write sends the whole account state, because `setCustomUserClaims` replaces every claim. The database copy `users/{uid}/roles` stays an array of role names, for display. **Consequences:** The rules test `auth.token.roles.<role> === true` and `auth.token.status === 'active'`. The `grant-role` script writes the same shape. The principle of ADR-014 is unchanged: one account can hold several roles, rules check membership, and one role does not grant another.

### ADR-024 Cloud Storage for photos, read through signed links
**Status:** Accepted (D-117). Extends ADR-001, which names Auth, Realtime Database, Hosting and Functions. **Context:** Athletes attach photos to notes, comments and injuries. Injury photos are health data. Storage rules cannot read the Realtime Database, so they cannot check the coaching relationship. A download URL with a token would work for anyone who held it, for ever, including a coach after coaching ends. **Decision:** Add Cloud Storage. Photos are private objects at `photos/{uid}/{id}`, written by their author under rules that check the role, the size and the type, and read by no client. The database stores each photo's description and path, never a link. A callable, `getAttachmentUrls`, checks the relationship in the database and returns a V4 signed URL that lasts 15 minutes. The browser resizes and re-encodes each photo, which removes its location. **Consequences:** Access follows the relationship at the moment of reading. Each view costs one function call, cached by the client until near expiry. The functions' service account needs the Service Account Token Creator role to sign. Signed URLs cannot be tested in the emulator, so they are checked after a deploy. An upload whose record write fails leaves an unreferenced object, and a sweeper is not built yet.

### ADR-025 A personal HTTP API for agents, with scoped keys
**Status:** Accepted (D-124, D-125). Supersedes ADR-020 in part: its consequence that the app has no HTTP routes no longer holds. Its decision that Race Day uses callables stands. **Context:** An AI agent should be able to read and change a person's training. ADR-020 chose callables and no HTTP routes, so no agent could reach the app. Admin credentials would give an agent every account's data, since the Admin SDK skips the rules. A person's sign-in token lasts an hour and cannot be renewed by a script. **Decision:** One HTTP function, `api`, serves `/api/v1/...`, reached through a Hosting rewrite of `/api/**`. A caller sends `Authorization: Bearer msk_...`. A signed-in athlete or coach makes a key, with scopes and a lifetime, and the key is stored as a hash. Each route reuses the handler the app's callable or write uses, plus the server checks the rules cannot make (ownership, the coaching relationship, manual-only edits, the model's limits). The function sets no CORS headers, so a browser on another site cannot call it. **Consequences:** The function is public because it checks keys itself, so every route must name a scope and every write must check ownership. The rewrite and the function are new deploy steps. An agent's host holds the key, so the person owns that risk (RISK-011). `auditLog`, `idempotency` and `rateLimits` grow with use and need a cleanup job, which is not built yet. Photos and Garmin connection are not in the API.

## 13. Open questions and technical items

| ID | Question | Owner |
| --- | --- | --- |
| OQ-H3 | Garmin concurrency limits. Garmin's limits are unpublished. The import interval is agreed at one hour (PRD OQ-16). Three athletes at a time now. Start conservative and tune. | Owner, then engineering |
| OQ-H6 | Alert thresholds for sync failures and function errors. | Engineering |
| OQ-H7 | Garmin key: move from the environment data key to Cloud KMS (ADR-007), and re-encrypt every stored key. Needed before any account other than the owner's. | Engineering |
| OQ-H8 | Race events start with commenting off (D-089). The race notes assumed it would start on. Confirm. | Owner |
| OQ-H9 | Logs keep the dominant heart-rate zone only. FR-015 asks for heart-rate zone time. Store the five zone times, or accept the dominant zone (OQ-06)? | Owner |
| OQ-H10 | An edited import freezes distance, duration, and zone together (a whole-log check in `applyImport`). FR-017 allows field-by-field correction. Confirm the whole-log freeze, or change it. | Owner |
| OQ-H11 | `planImport` still builds a log shape that nothing writes, and has its own default matcher. Remove both, or keep `planImport` as the decision step only. | Engineering |
| OQ-H12 | Time zones. "Today" is the UTC day for the summaries, the import window, and the race deactivation. The athlete's time zone is not stored. Store it in the profile? | Owner, then engineering |
| OQ-H13 | `LogComment` has no `logDate`, so a comment notification reads the athlete's logs to find the run's date. Add the field to the record. | Engineering |
| OQ-H14 | Account rules to confirm (api notes A8). A rejected applicant stays `active` with no coach role. Accepting an invitation activates a new account. Approval refuses a suspended account. | Owner |
| OQ-H15 | `savePlan` needs an athlete with an active relationship, but FR-005 says a plan is written from scratch. Make `athleteId` optional on `savePlan`, and check the relationship in `assignPlan`. | Owner, then engineering |
| OQ-H16 | Re-assigning a plan replaces its workouts in both the old and the new date range (api notes deviation 9). Confirm. | Owner |
| OQ-H17 | Plan description limit: the editor allows 1,000 characters, `savePlan` allows 2,000. Pick one. | Engineering |
| OQ-H18 | Application decisions are not notified in-app. The notification kinds are message, comment, plan, and import. Add a kind (OQ-07), or confirm that no notice is needed. | Owner |
| OQ-H19 | `getRacePublic` and `postRaceComment` read the whole event, with its check-ins, and every comment. Bound the read when events grow. | Engineering |
| OQ-H20 | The functions have run only against in-memory fakes. Run the handlers, transactions, and multi-location writes on the emulators (needs JDK 21, and `firebase-tools` on Node 24). Add the Auth emulator to `firebase.json`. | Engineering |
| OQ-H21 | No automated log filter test for NFR-008 yet. | Engineering |
| OQ-H22 | The Storybook accessibility addon has not been run on the stories (identity, coaching, training, messaging, garmin, race-day). | Engineering |
| OQ-H23 | Two devices editing one run can lose an edit: the update reads, then writes, without a transaction. A transaction on the log path would close it. | Engineering |
| OQ-H24 | Garmin key lifetime: no key expiry is recorded (`keyExpiresAt` is never set). Decide how the lifetime is known. Check the key-creation steps in the connect view against Garmin Connect. | Owner |
| OQ-H25 | Garmin activity types: running, trail running, and strength sessions are kept (D-123). The strength child key and whether the parent filter returns it are checked on a live account (OQ-28). How Garmin's subtypes behave under the parent filter is unconfirmed. Check with a real account. | Owner |
| OQ-H26 | `getInvitationPreview` has no rate limit. It is public, and its key is a 122-bit UUID. | Engineering |
| OQ-H27 | Deployment order for the first release: rules, functions, environment variables, hosting. Not yet run. | Engineering |
| OQ-H28 | ADR-007, ADR-008, and ADR-012 are Proposed, and the build follows them. Accept them, or change them. | Owner |
| OQ-H29 | Agent API. Photos through the API are not built. The `auditLog`, `idempotency` and `rateLimits` paths have no cleanup job. The owner's own key must be tried against the deployed `/api/v1/me/week` before anyone else makes a key. | Open. Owner and engineering. |

Accepted for the MVP, and not open: the claims can lag after a rare partial failure in `acceptInvitation` (§10.1). The admin lock is a 10-second lease, so two admin changes can overlap only if a holder runs longer than that (§8). Two triggers that race can leave a coach's summary one change behind (§10.8).

Answered and removed from this table: invitation expiry and single use (one day, single use, OQ-20), follower comment moderation (named, hide or disable, manual spam handling, OQ-23), units and heart-rate zones (athlete picks, Garmin's zones, OQ-21), and the separate-views question (OQ-26). Earlier: email provider (not needed for the MVP), notification channel (in-app, OQ-07), and Race Day link expiry (one month after the event, OQ-09 and OQ-22). Built since 0.12, so removed: ending a relationship (`endRelationship`, the coach's End coaching control), the scheduled import (ADR-019), the coach roster summaries (§10.8), and the race link end (computed on each call, §10.6).

## 14. Risks

| ID | Risk | Mitigation |
| --- | --- | --- |
| RISK-003 (PRD) | Garmin's FAQ limits the Personal API to personal, non-commercial use. FEAT-005 is acceptable only while the app stays personal. | Keep the import behind an `ActivitySource` interface. Connecting is limited to the owner's account (`GARMIN_ALLOWED_UIDS`). Revisit before any other person or commercial use (OQ-17). Manual logging does not depend on Garmin. |
| RISK-004 (PRD) | Rules errors expose data across clients. | Rule tests in the emulator for every role and relationship (NFR-005, `pnpm test:rules`). Writes that cross roles go through functions (ADR-008). |
| RISK-007 (PRD) | Garmin key leak. | ADR-007. Interim: an environment data key, not KMS (OQ-H7). No key in logs, client state, or responses. |
| RISK-008 (PRD) | Race Day followers comment without an account, which invites spam and abuse. | Rate limit per link: five comments in ten minutes, twenty in a day (D-088). Followers are named. The athlete can hide comments or turn commenting off. Spam is handled manually, comment by comment (OQ-23). Links end one month after the event. |
| RISK-009 (PRD) | An invitation link is forwarded to someone else. | The coach can revoke an invitation. Links are valid for one day and single-use (OQ-20). The invitee's Google account is the identity. |
| RISK-010 (new) | Photos of injuries are health data. A link, or a coach who keeps access after coaching ends, would expose them. | Private objects, no stored links, a relationship check on every read, 15-minute links, EXIF removed in the browser (ADR-024). Photos are not on public pages. Deletion on request and Storage backup are open (OQ-11). |
| RISK-011 (PRD) | An agent key leaks, or an agent acts beyond what the person intended. The key can read injury notes and messages. | Keys are hashed and shown once. They are scoped, expire in 90 days by default, and are revoked at once. A key is limited per minute and per day, the skill asks for the smallest scope and asks before any deletion or message, and the audit log records routes and outcomes, never bodies or keys (ADR-025). |
| Cost | Realtime Database bandwidth and Garmin polling scale with users. | Date-keyed reads, denormalized dashboards, per-athlete interval. Monitor from the first release. |
| Lock-in | The design depends on Firebase. | Domain packages depend on interfaces (§5), so the adapter in `packages/firebase` is the only Firebase code in business logic. |

## 14a. Configuration (summary; the full table is in the DLD, section 7)

| Variable | Where | Used by | Notes |
| --- | --- | --- | --- |
| `NEXT_PUBLIC_FIREBASE_API_KEY` | `apps/web/.env.local` | web build, browser | Public by design. Restrict the key in Google Cloud (HTTP referrer, Firebase APIs). |
| `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`, `_DATABASE_URL`, `_PROJECT_ID`, `_STORAGE_BUCKET`, `_MESSAGING_SENDER_ID`, `_APP_ID` | `apps/web/.env.local` | web build, browser | Required. The build fails, naming each missing one (`next.config.ts`). |
| `NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID` | `apps/web/.env.local` | none yet | Optional. Analytics is not used. |
| `STORYBOOK_BASE` | build environment | `build-storybook` | `/brand/` for the hosting build. Unset for local dev. |
| `NEXT_PUBLIC_DEMO` | `apps/web/.env.local` | web, development only | `athlete`, `coach`, or `admin` starts demo mode (section 7.3). A production build ignores it. |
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
