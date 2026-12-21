# High-Level Design: Miles Still

| | |
| --- | --- |
| **Status** | Draft v0.12. Decisions marked *Accepted* are settled. Others are *Proposed* and need review. |
| **Version** | 0.12 |
| **Date** | 2026-12-20 |
| **Requirements** | `docs/prd.md` (v0.2), `docs/features.json` |
| **Detailed design** | `docs/detailed-design.md` (v0.2) |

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
     │ Google sign-in                 │ Garmin Personal API (athlete role only)
     ▼                                ▼
 Firebase Auth (Google)          connect.garmin / personal.connectapi.garmin.com
```

| Actor / system | Interaction |
| --- | --- |
| Athlete, Coach, Admin | Use the web app in a browser. Mobile-first for athletes (NFR-006). |
| Race follower | Opens a Race Day link (a UUID, shared offline by the athlete). No account. Can comment. (FR-011) |
| Google (via Firebase Auth) | Verifies identity. Only sign-in method. (Accepted, ADR-005) |
| Garmin Personal API | Source of completed activities. Pull only. Authenticated with the athlete's Personal API key. Permitted for personal, non-commercial use only, which is how the app is operated (FEAT-005, RISK-003, OQ-17). |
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
| Server functions | Cloud Functions for Firebase: database triggers, scheduled jobs, callable functions, and HTTP endpoints via Hosting rewrites. Firebase App Hosting is not used. | Accepted (ADR-013) | Owner decision, on engineering recommendation |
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
| Key encryption | Cloud KMS, envelope encryption | Proposed (ADR-007) | — |
| Background work | Cloud Scheduler and Cloud Tasks | Proposed (ADR-009) | — |
| Email | Not needed for the MVP. Invitation links are sent by the coach, and notifications are in-app (OQ-03, OQ-07). | Accepted for MVP | PRD §14 |
| Payments | None. Handled separately. | Accepted (out of scope) | PRD §14 |

## 5. Repository structure

A Turborepo monorepo. The Next.js app routes and composes. The business logic and the screens live in domain packages, one per area of the product (D-072). Each folder has a README that says what it is for and how it is laid out.

```
milestill/
├── apps/
│   ├── web/                  Next.js 16 (static export). Routes, the signed-in shell, page composition.
│   ├── storybook/            Storybook 11. Runs and builds the stories in the packages.
│   └── functions/            (not yet) Cloud Functions: triggers, schedules, privileged writes.
├── packages/
│   ├── core/                 Mantine theme, brand tokens, shared UI components, icons, formatters, showcase.
│   ├── firebase/             Firebase config, SDK start, auth, and the adapters that implement domain ports.
│   ├── shared/               Identifiers and calendar-date keys. The kernel every domain imports.
│   ├── identity/             Roles and the role policy. Applications, approval, suspension (not yet).
│   ├── coaching/             (not yet built) Coaches, athletes, invitations, the relationship.
│   ├── training/             (not yet built) Plans, templates, planned workouts, logs, matching, progress.
│   ├── messaging/            (not yet built) Conversations, log comments, notification rules.
│   ├── garmin/               (not yet built) Personal API client, connection, import.
│   └── race-day/             (not yet built) Race events, follower page, check-ins, comments.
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
| `training` | `shared`, `identity`, `coaching`, `core` |
| `messaging` | `shared`, `identity`, `coaching`, `core` |
| `race-day` | `shared`, `identity`, `coaching`, `core` |
| `garmin` | `shared`, `identity`, `training`, `core` |
| `firebase` (adapter) | `identity`, and the domain packages it implements ports for |

Domain packages (`identity`, `coaching`, `training`, `messaging`, `garmin`, `race-day`) do not import Firebase, Next.js, or `@milestill/firebase`. They define ports (interfaces for the data they need, for example `PlanRepository` and `ActivitySource`). `packages/firebase` implements them. The same logic runs in `apps/web`, in `apps/functions`, and in Storybook with in-memory data.

**Views in packages.** Every package, and the app, follows the view pattern: `src/views/<Name>/<Name>View.tsx` (repo rule `use-the-react-view-component-pattern`). A domain package exports its view components. The app route is a one-line file that renders one of them (D-072).

`packages/core` contains no business logic. Domain packages may depend on it; it must not depend on them.

## 6. Containers

| Container | Runs on | Responsibility |
| --- | --- | --- |
| **Web app** (`apps/web`) | Firebase Hosting (static files) | Renders every screen. Signs users in with the Firebase client SDK. Reads data directly from Realtime Database under rules (§8). Calls functions for privileged operations. |
| **Functions** (`apps/functions`) | Cloud Functions for Firebase | Privileged writes (role changes, approvals, invitations, Garmin connect). Garmin sync. Race Day public endpoint. Notification triggers. |
| **Realtime Database** | Firebase | Application data. Clients subscribe to conversations, calendars, and logs for live updates. |
| **Storybook** (`apps/storybook`) | Run locally. Not deployed to end users. | Component library, brand demonstration page, and accessibility checks. (NFR-007) |

**Why most reads go straight to the database.** Athletes need quick logging and live messages. Reads that the signed-in user is allowed to make are cheap and fast this way. Writes that cross roles or touch secrets go through functions, so the server enforces the rules.

**Hosting paths.** Firebase Hosting serves `dist/hosting`, built by `pnpm build:hosting`. The app is at `/`, and Storybook at `/brand/` (D-065). `cleanUrls` is off so Storybook's `iframe.html` is served as a file. The static app and the functions share one domain. Hosting rewrites `/api/**` to an HTTP function (Firebase Hosting rewrites to Cloud Functions). That avoids CORS and keeps one origin for cookies, tokens, and the Race Day links.

## 7. Views and navigation

The app is a static export, so each route is a shell that loads its data on the client. Dynamic records (client, plan, race) are selected by query parameter, not by path segment, because a static export can't pre-render every record ID (ADR-003).

### 7.1 Routes

The route registry (`apps/web/src/navigation/routes.ts`) is the one list of pages. Navigation, access, and the placeholder pages are built from it, and its tests fail if a page file is missing or unlisted (D-073). The table below is that list.

| Area | Route | Feature | Roles | Phase |
| --- | --- | --- | --- | --- |
| Public | `/` | Landing page. Header: Log in, or Open app when signed in. | Anyone | 1 |
| Public | `/sign-in/` | Google sign-in. A signed-in user goes on to `/app/`. | Anyone | 1 |
| Public | `/invite/?i=` | Accept a coach's invitation (FR-004). `i` is the invitation UUID. | Anyone with the link | 1 |
| Public | `/race/?t=` | Race Day follower page: read, and comment (FR-011). `t` is the link UUID. | Anyone with the link | 3 |
| Public | `/coaches/?c=` | A coach's public profile, reached by direct link only (FR-003). | Anyone with the link | 1 |
| Athlete | `/app/` | This week's planned workouts (FR-008). | Athlete | 1 |
| Athlete | `/app/log/?w=` | Log a run (FR-009). `w` is the planned workout. | Athlete | 1 |
| Athlete | `/app/messages/` | Conversation with the coach (FR-008). | Athlete | 1 |
| Athlete | `/app/progress/` | Progress and volume (FR-010). | Athlete | 2 |
| Athlete | `/app/garmin/` | Connect, status, disconnect Garmin (FR-014, FR-019). | Athlete | 2 |
| Athlete | `/app/race-day/?e=` | Race event, check-ins, follower comments (FR-011). `e` is the event. | Athlete | 3 |
| Coach | `/app/coach/` | Athletes and who needs attention (FR-004, FR-006). | Coach | 1 |
| Coach | `/app/coach/athlete/?a=` | One athlete: calendar, progress, messages, comments (FR-006, FR-007). `a` is the athlete. | Coach | 1 |
| Coach | `/app/coach/plans/?p=` | Create, edit, assign plans (FR-005). `p` is the plan. | Coach | 1 |
| Coach | `/app/coach/invitations/` | Create a one-day, single-use invitation (FR-004). | Coach | 1 |
| Coach | `/app/coach/profile/` | Profile and pricing (FR-003). | Coach | 1 |
| Admin | `/app/admin/users/` | Users, roles, suspension (FR-002). | Admin | 1 |
| Admin | `/app/admin/applications/` | Coach applications (FR-002, FR-012). | Admin | 1 |
| Admin | `/app/admin/templates/?t=` | Plan templates (FR-001). Deferred after the MVP (D-075), so not in the navigation. | Admin | Deferred |
| Any signed-in | `/app/account/` | Account details and sign-out (FR-013). | Any signed-in user | 1 |
| Any signed-in | `/app/apply/` | Apply for a coach account (FR-012). | Any signed-in user | 1 |

Routes are enforced twice. The shell hides and refuses the pages a role may not use, and the database rules and functions refuse the data. The shell is for usability only. It is not a security control.

Dynamic records are chosen by query parameter. Each route names its parameter in the registry, and the parameter is one letter. A page that is not built yet shows a placeholder with its requirements.

### 7.2 Navigation

- **Signed-in shell.** Every `/app/` page sits in one shell: a header with the wordmark and an account menu (Account, Sign out), and a side navigation built from the registry. Only the sections the user's roles allow appear. Under 48em the side navigation opens from a menu button.
- **Sections.** Each role has its own section (Training, Coaching, Admin), and the account section is always present. A user with several roles sees several sections, and each section's pages stay separate (OQ-26).
- **Athlete bottom bar.** On phones, the four most-used athlete destinations sit in a bottom bar (Week, Log, Messages, Progress). This supports NFR-006.
- **Access.** A page the roles do not allow is replaced by a "not available to your account" view inside the shell. The page itself is not rendered.
- **Skip link.** The first focusable element moves focus to the main content (NFR-002).
- **Footer.** Terms of Service, Privacy, accessibility statement, support contact. Required for the dispute process (RISK-001) and for NFR-004. Not built yet.

## 8. Authorization

Three layers. Each one is necessary.

1. **Identity claims.** Firebase custom claims set by a function: `roles`, a set that may contain `admin`, `coach`, and `athlete` (one account can hold more than one; the owner holds `coach` and `athlete`, ADR-014), `status` (`active`, `suspended`), and `pending` (coach application). Claims are small (under 1000 bytes) and are the only role source the rules trust.
2. **Database rules.** Realtime Database rules allow reads and writes according to `auth.token.roles`, the user's own UID, and relationship records (coach–athlete relationship). Rules are tested against the emulator (RISK-004).
3. **Function checks.** Every privileged operation is a function that re-checks the caller's role and relationship before it writes. Functions are the only writers for role, approval, invitation, and Garmin key data.

**Suspension.** A suspended account is refused at sign-in by the functions that issue a session, and its claims are set to `status: suspended`, which the rules check on every read and write.

## 9. Data

### 9.1 Storage model

Realtime Database is a single JSON tree. Data is organized by who reads it:

| Top-level path | Contents | Read by | Written by |
| --- | --- | --- | --- |
| `users/{uid}` | Profile, display name, roles mirror | Owner. Coach for own clients. | Owner (profile). Functions (role, status). |
| `coachProfiles/{coachId}` | Public profile, bio, pricing, qualifications | Anyone signed in. Public profile fields only. | Coach |
| `applications/{uid}` | Coach application | Owner, Admin | Owner (create). Functions (decision). |
| `relationships/{coachId}/{clientId}` | Coach–athlete relationship, status | Coach, athlete | Functions |
| `plans/{clientId}` | Assigned plans and planned workouts keyed by date | Athlete, coach | Coach (via function for assignment) |
| `logs/{clientId}/{logId}` | Workout logs (manual and imported), corrections | Athlete, coach | Athlete (manual). Functions (import). |
| `comments/{clientId}/{logId}` | Comments on logs | Athlete, coach | Athlete, coach |
| `conversations/{convId}` | Messages between an athlete and their coach | Participants | Participants |
| `templates/{templateId}` | Plan templates. **Deferred after the MVP (D-075).** | Coach, admin | Admin (via function) |
| `invitations/{inviteId}` | Athlete invitation: coach, UUID, status (pending, accepted, revoked, expired), one-day expiry, single use (OQ-20) | Coach who created it. Invitee through a function, by UUID only. | Functions |
| `raceEvents/{clientId}/{eventId}` | Race Day event, check-ins, link UUID, active flag | Athlete. Coach for their athletes. Followers through a function only. | Athlete (event, check-ins). Functions (deactivation one month after the event). |
| `raceComments/{eventId}/{commentId}` | Follower comments: named, rate-limited (OQ-23) | Athlete, coach. Followers through a function. | Followers through a function. Athlete can hide comments or turn commenting off. |
| `private/garmin/{clientId}` | Encrypted Garmin key and sync state | **Nobody on the client.** Functions only. | Functions |
| `garminStatus/{clientId}` | Garmin connection status, last successful import, last failure. No secrets (D-076). | Athlete, and their coach read-only | Functions |
| `raceLinks/{uuid}` | Race link UUID to event mapping | Functions only | Functions |

**Date keys.** Calendar data is keyed by ISO date (`2026-12-20`). Realtime Database sorts by key, so a date range is a single ordered read.

**Denormalization.** Coach dashboards show client summaries. Those summaries are stored under the coach's path (`coachDashboards/{coachId}/{clientId}`), updated by functions on change. This keeps the dashboard to one subscription, and the rules simpler.

### 9.2 Domain model

| Entity | Key attributes | Relationships |
| --- | --- | --- |
| User | uid, roles (a set), status, email (verified via Google) | Holds one or more roles. A coach has a coach profile. |
| Coach profile | bio, photo, qualifications, offerings (display-only pricing) | Owned by one coach. |
| Coach application | status (pending, approved, rejected), reason | One per user. |
| Client relationship | coach, athlete, status (active, ended) | One coach per athlete. |
| Template | name, description, duration, weekly structure | Created by admin. Copied, never linked, into plans. |
| Plan | athlete, source (scratch or template), start and end dates | Contains planned workouts. |
| Planned workout | date, sport, type, target metrics | Belongs to one plan. Matched by logs. |
| Log | source (manual or garmin), planned workout (optional), actual metrics, comment, feeling, original values | Belongs to one athlete. Imported logs keep original values (FR-017). |
| Garmin connection | status (connected, needs reconnect, disconnected), last successful import, key reference | One per athlete. |
| Race event | name, date, coach notes, link UUID, active flag, deactivation date (event date + 1 month) | Belongs to one athlete. |
| Race check-in | time, position or manual note, source (manual or live) | Belongs to a race event. |
| Conversation | participants, messages | Between an athlete and their coach. |
| Invitation | coach, UUID, status (pending, accepted, revoked, expired), one-day expiry, single use (OQ-20), accepted by | Created by a coach for one athlete. Accepted once, by the Google account that opens it. The coach can revoke it before then. |
| Race comment | event, author display name (named, not anonymous, OQ-23), text, status (visible, hidden, deleted) | Belongs to a race event. Written by followers. |

A copied template is independent of the template after it's copied. Editing or deleting a template doesn't change plans already assigned (FR-001, FR-005).

Matching an import to a planned workout (FR-016) uses the date. The product is distance running only, so sport is not a matching key. An athlete can always change the match. The matching result never overwrites the original import.

## 10. Key flows

### 10.1 Coach invites an athlete (FR-004, OQ-03)

1. The coach calls `createInvitation()` (function). The function checks the caller's `coach` role and that the coach is approved. It writes `invitations/{uuid}` with status `pending`, an expiry one day after creation, and a single-use flag (OQ-20).
2. The coach gets the link `/invite?i={uuid}` and sends it to the athlete outside the app. The app sends no email.
3. The athlete opens the link and signs in with Google, or creates an account, which is the same step. The page calls `acceptInvitation(uuid)` (function).
4. The function checks that the invitation is pending and unexpired, and that the athlete has no coach. It creates the coaching relationship, adds the `athlete` role to the account if it is not already there, and marks the invitation accepted.
5. A revoked, expired, or already-used invitation returns a clear message. An athlete who already has a coach can't accept a second invitation.

Invitation links are not listed anywhere. The coach can see only their own invitations (RISK-009). The coach can revoke a pending invitation before it is accepted (OQ-20).

### 10.2 Athlete connects Garmin (FR-014)

1. The athlete enters a Personal API key on `/app/garmin/`. The key goes to `connectGarmin(key)`, over HTTPS, and is never stored in client state longer than the form needs.
2. The function exchanges the key for a bearer token, which validates the key and the account.
3. The function encrypts the key with a KMS key (ADR-007) and writes the ciphertext to `private/garmin/{clientId}`. Nothing else is saved, and the key is never logged.
4. The function returns the connection status. It never returns the key.

Disconnect deletes the ciphertext, sets the status to `disconnected`, and stops scheduling for that athlete.

### 10.3 Automatic Garmin import (FR-015, FR-016)

1. A Cloud Scheduler job runs every 15 minutes (ADR-009). It lists connections whose last import is older than the athlete's interval (proposed: one hour).
2. For each due athlete, it enqueues one Cloud Task. The queue limits concurrency so Garmin is not called in bursts (OQ-H3).
3. The task decrypts the key, gets a bearer token (no token is stored), and searches activities from the last successful import minus a two-day overlap. The overlap catches activities that Garmin finished after the last run.
4. For each activity, the task upserts a log by Garmin activity ID. A repeated import updates the same log and creates no duplicate (FR-015).
5. Matching runs against the plan for that date (FR-016). An unmatched activity is stored as unplanned.
6. On success, the task records the last successful import time. On `401`, it sets the status to `needs reconnect` and stops. On other errors, it retries with backoff and records the error (FR-019).

The activity search response already carries distance, duration, heart rate, training effect, training stress, and time in heart-rate zones, so no per-activity detail call is needed for the fields in FR-015. A Personal API token lasts 24 hours and cannot be refreshed, so each task requests a new one (ADR-004). This flow applies to personal use only (ADR-004). The import runs once an hour (OQ-16). Garmin's contract has no live endpoint, so race days use the same rate. `LIVE_EVENT_SPLIT` is a split type on completed activities, which appears only after upload.

### 10.4 Athlete logs a workout (FR-009, NFR-001)

The athlete taps a planned workout in the week view, enters the actual metrics, and submits. The client writes the log directly under the rules, and the realtime listener shows it to the coach. The database SDK queues writes while offline, so logging still works on a weak connection. Manual logging never depends on Garmin (FR-019).

### 10.5 Coach messages an athlete (FR-007, FR-008)

Messages are written directly to `conversations`, under database rules that limit participants to the athlete and their coach (D-076). The client never calls a function to send a message. A notification function writes an in-app notification for the recipient (OQ-07). Other channels are later.

### 10.6 Race Day follower (FR-011, OQ-09, OQ-22)

1. The athlete creates a race event. The function creates a UUID v4 link (122 random bits), stores it as `raceLinks/{uuid}`, and sets the event active.
2. The athlete shares the link offline, for example by text message.
3. The follower opens `/race?t={uuid}`. The page calls `GET /api/race/{uuid}` (a function), which returns only the fields the athlete chose to share, plus the event's check-ins. Nothing is readable from the database without the UUID.
4. Followers comment through `POST /api/race/{uuid}/comments`. The function checks that the link is active, applies rate limits, and writes to `raceComments`. Followers never write to any other path. Each comment carries the display name the follower enters. Followers are not anonymous (OQ-23).
5. The athlete can deactivate the link at any time, and can hide comments or turn commenting off (OQ-23). Spam is handled manually, comment by comment.
6. A scheduled function deactivates the link one month after the event. Deactivation and revocation are one event: the link returns "not found", and comments are no longer shown.

### 10.7 Admin approves a coach (FR-002, FR-012)

The admin's approval runs `decideApplication` (function). The function checks the admin claim, adds the `coach` role and status claims to the applicant, writes the decision, and notifies the applicant in-app (OQ-07). The applicant's next sign-in (or token refresh) picks up the new claims.

## 11. Operations and observability

- **Environments.** Three Firebase projects: `dev`, `staging`, `prod`. Local development uses the Firebase Emulator Suite (Auth, Realtime Database, Functions), with rule tests running there (RISK-004).
- **Logging.** Functions log structured events: sync start, sync end with counts, errors. Key values, tokens, and personal health data are never logged. A log filter test checks this (NFR-008).
- **Alerting.** The brief says nothing about alerting. Proposed: alert on sync failure rate per hour and on any function error rate above a threshold. Thresholds are TBD (OQ-H6).
- **Backups.** Daily export of Realtime Database to a separate bucket. Retention is set before other users (OQ-11).
- **Performance.** Targets are TBD (OQ-12). The design's main cost is Garmin polling. It scales with the number of connected athletes and the interval.

## 12. Architecture decisions

Each decision is listed with its status. Accepted decisions are not edited in place. A changed decision gets a new ADR that supersedes the old one.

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
**Status:** Proposed. **Context:** Garmin keys are personal credentials that must survive between scheduled runs (RISK-007). **Decision:** Encrypt each key with a Cloud KMS data key. Store the ciphertext under `private/garmin/{clientId}`. No client can read that path. Only functions use KMS. **Alternatives considered:** Secret Manager secret per athlete. Works, but adds one secret per user and more admin overhead at scale. Revisit if the key count or audit needs change. **Consequences:** A leak of the database alone doesn't expose keys. Access to KMS is the control to guard.

### ADR-008 Authorization in three layers
**Status:** Proposed. **Context:** NFR-005 and RISK-004. **Decision:** Claims, rules, and function checks, as in §8. Sensitive writes only through functions. **Consequences:** More functions to maintain. Easier to audit.

### ADR-009 Scheduled import with per-athlete tasks
**Status:** Proposed. **Context:** Garmin is pull-only. Its rate limits exist but are unpublished (PRD §8). A single long job would time out and burst requests. **Decision:** A scheduler enqueues one Cloud Task per due athlete, with a queue concurrency limit. **Consequences:** Import latency is at least the scheduler interval. Garmin's limits are unknown, so the concurrency value is a tuning parameter.

### ADR-010 Race Day through a UUID link and a function
**Status:** Accepted, for the MVP (PRD FR-011, OQ-09). **Context:** FR-011 needs a public page with no account, and followers who can comment. **Decision:** The link is a UUID v4. It is active from creation until one month after the event, and the athlete can deactivate it earlier. Public reads and follower comments go through functions (`GET /api/race/{uuid}`, `POST /api/race/{uuid}/comments`). The database is never readable by public users. **Consequences:** Two public endpoints to protect with rate limits and moderation (RISK-008). Strong control over what followers see.

### ADR-011 Delegated access as grants
**Status:** Superseded by ADR-016. **Context:** Owner decision: "trainer means athlete" (PRD §4.1, confirmed). **Decision:** A coach grants an athlete account delegated access, and assigns clients to that delegate. Rules check the grant and the assignment. **Consequences:** No separate role. Changing the model later needs a new ADR that supersedes this one.

### ADR-012 Client-rendered views in place of server components
**Status:** Proposed. **Context:** The repo rule "use-the-react-view-component-pattern" recommends React Server Components for data fetching. A static export can't use them. The rule permits client-only views "when server fetched data is not available", and that's the case here. **Decision:** Keep the view-folder structure (`views/[name]/` with `queries.ts`, `actions.ts`, `use*.ts`). Data fetching happens in client hooks that call the database or functions. **Consequences:** More work on the client during first load. Use Mantine skeletons and cached data to keep it fast.

### ADR-013 Cloud Functions for Firebase for server functions
**Status:** Accepted. **Context:** The brief named App Hosting for functions. App Hosting runs a containerized server-rendered app built from Git. It does not host Realtime Database triggers or scheduled jobs, and both are needed for Garmin import (ADR-009) and notifications (§10.5). Cloud Functions for Firebase supports triggers, schedules, callable functions, and HTTP endpoints behind Hosting rewrites. **Decision:** Use Cloud Functions for Firebase for everything in `apps/functions`. App Hosting is not used. **Consequences:** Functions deploy with the Firebase CLI alongside Hosting. The static export (ADR-003) needs no server runtime of its own.

### ADR-014 Roles as a set on one account
**Status:** Accepted. **Context:** The owner is both coach and athlete, and the product keeps separate roles (PRD §4, §14). A single `role` claim can't express that. **Decision:** Store roles as a set in the `roles` claim and in `users/{uid}`. Rules check membership, not equality. A coach's role does not grant the athlete role or the reverse; each view is limited to what its role may do. **Consequences:** The coach and athlete views are separate areas, with no switch control (OQ-26). Rules tests must cover accounts with both roles.

### ADR-015 Athlete invitations by UUID link
**Status:** Accepted. **Context:** Owner decision (PRD §14, OQ-03): the coach creates a personal link, sends it outside the app, and the athlete signs in and accepts. Each athlete has one coach. **Decision:** `invitations/{uuid}` holds each invitation. Functions create, accept, and revoke it. The invitee reads it only through a function, by UUID. **Consequences:** No email provider is needed for the MVP. Links are valid for one day and single-use (OQ-20). Forwarded links are a risk (RISK-009).

### ADR-016 Delegated access removed for the MVP
**Status:** Accepted. **Context:** The owner judged delegated access overkill for the MVP (PRD §14). It supersedes ADR-011. **Decision:** No delegated access. A coach works directly with their athletes. Remove the `delegations` path, the client-assignment entity, and delegate checks from the rules and functions. **Consequences:** Rules are simpler, and only the athlete and their coach can reach an athlete's data.

### ADR-017 Domain packages own their rules and views
**Status:** Accepted (D-072). **Context:** A single app folder would collect every feature, and parallel work on it would collide. The owner wants business logic and components in packages, split by area of the business, with the app limited to routing and orchestration. **Decision:** One package per domain (`identity`, `coaching`, `training`, `messaging`, `garmin`, `race-day`) and a small `shared` kernel. Each domain package holds its rules, its ports, and its views, in the view pattern. `packages/firebase` implements the ports. `apps/web` routes and composes. Allowed dependencies are fixed in `scripts/check-boundaries.mjs`. **Consequences:** Features can be built in parallel with little shared-file contention. Domain logic is testable without the emulator or the browser. A new package needs a decision and an entry in the checker. Views in a domain package take links and callbacks as props, so they do not import Next.js.

### ADR-018 The route registry drives navigation and access
**Status:** Accepted (D-073). **Context:** The shell, the access checks, and the placeholder pages each need the list of pages and the roles that open them. Three copies drift apart. **Decision:** One registry, `apps/web/src/navigation/routes.ts`, lists every page with its path, label, icon, section, roles, requirements, and phase. Navigation and access are computed from it by pure functions. Tests fail if a registry entry has no page file, or a page file has no entry. **Consequences:** Adding a page is one registry entry and one page file. The registry is a shared file, so a route change goes in its own change. Access is still enforced by the database rules and functions, as ADR-008 requires.

## 13. Open questions and technical items

| ID | Question | Owner |
| --- | --- | --- |
| OQ-H3 | Garmin concurrency limits. Garmin's limits are unpublished. The import interval is agreed at one hour (PRD OQ-16). Start conservative and tune. | Owner, then engineering |
| OQ-H6 | Alert thresholds for sync failures and function errors. | Engineering |

Answered and removed from this table: invitation expiry and single use (one day, single use, OQ-20), follower comment moderation (named, hide or disable, manual spam handling, OQ-23), units and heart-rate zones (athlete picks, Garmin's zones, OQ-21), and the separate-views question (OQ-26). Earlier: email provider (not needed for the MVP), notification channel (in-app, OQ-07), and Race Day link expiry (one month after the event, OQ-09 and OQ-22).

## 14. Risks

| ID | Risk | Mitigation |
| --- | --- | --- |
| RISK-003 (PRD) | Garmin's FAQ limits the Personal API to personal, non-commercial use. FEAT-005 is acceptable only while the app stays personal. | Keep the import behind an `ActivitySource` interface. Revisit before any other person or commercial use (OQ-17). Manual logging does not depend on Garmin. |
| RISK-004 (PRD) | Rules errors expose data across clients. | Rule tests in the emulator for every role and relationship (NFR-005). Writes that cross roles go through functions (ADR-008). |
| RISK-007 (PRD) | Garmin key leak. | ADR-007. No key in logs, client state, or responses. |
| RISK-008 (PRD) | Race Day followers comment without an account, which invites spam and abuse. | Rate-limit `POST /api/race/{uuid}/comments`. Followers are named. The athlete can hide comments or turn commenting off. Spam is handled manually, comment by comment (OQ-23). Links expire one month after the event. |
| RISK-009 (PRD) | An invitation link is forwarded to someone else. | The coach can revoke an invitation. Links are valid for one day and single-use (OQ-20). The invitee's Google account is the identity. |
| Cost | Realtime Database bandwidth and Garmin polling scale with users. | Date-keyed reads, denormalized dashboards, per-athlete interval. Monitor from the first release. |
| Lock-in | The design depends on Firebase. | Domain packages depend on interfaces (§5), so the adapter in `packages/firebase` is the only Firebase code in business logic. |

## 14a. Configuration (summary; the full table is in the DLD, section 7)

| Variable | Where | Used by | Notes |
| --- | --- | --- | --- |
| `NEXT_PUBLIC_FIREBASE_API_KEY` | `apps/web/.env.local` | web build, browser | Public by design. Restrict the key in Google Cloud (HTTP referrer, Firebase APIs). |
| `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`, `_DATABASE_URL`, `_PROJECT_ID`, `_STORAGE_BUCKET`, `_MESSAGING_SENDER_ID`, `_APP_ID` | `apps/web/.env.local` | web build, browser | Required. The build fails, naming each missing one (`next.config.ts`). |
| `NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID` | `apps/web/.env.local` | none yet | Optional. Analytics is not used. |
| `STORYBOOK_BASE` | build environment | `build-storybook` | `/brand/` for the hosting build. Unset for local dev. |

`.env.local` is git-ignored. `apps/web/.env.example` lists the names with blank values.

## 15. Documentation

This HLD and the detailed design are the source of truth for design. `docs/prd.md` and `docs/features.json` are the source of truth for requirements. Keep them in step with the code, as `.claude/rules/keep-hld-and-dld-current.md` requires.

## 16. Change log

| Date | Version | Change |
| --- | --- | --- |
| 2026-12-20 | 0.1 | First draft from PRD v0.2. Firebase platform, monorepo layout, routes, authorization model, data model, key flows, ADR-001 to ADR-012. |
| 2026-12-20 | 0.2 | Server functions moved to Cloud Functions for Firebase (ADR-013), App Hosting dropped. OQ-H1 closed. Delegated-access ADR (ADR-011) accepted. Garmin multi-athlete terms kept open (OQ-15). |
| 2026-12-20 | 0.3 | Reviewed the local Garmin documentation. ADR-004 put on hold because the Personal API is not for multi-user commercial use. Activity fields confirmed from the Swagger spec (OQ-H4 closed). Token behaviour recorded: 24-hour tokens, no refresh. |
| 2026-12-20 | 0.4 | ADR-004 accepted for personal, non-commercial use, following the owner's confirmation that Last Seen is their personal app and they are both coach and athlete. FEAT-005 unblocked. |
| 2026-12-20 | 0.5 | Garmin contract added at `docs/garmin/`, replacing the downloaded Garmin site. Only the athlete role calls Garmin (ADR-004). |
| 2026-12-20 | 0.6 | Applied the Long Walk decisions. Invitations by UUID link, not email (ADR-015). Roles as a set, so the owner holds coach and athlete (ADR-014). Race Day: UUID link, follower comments through a function, deactivation one month after the event (ADR-010). Email removed for the MVP. Notifications in-app. Distance running only. Open questions updated. |
| 2026-12-20 | 0.7 | Applied the answers to OQ-16, OQ-20, OQ-21, OQ-23, OQ-25, OQ-26. Invitations: one day, single-use, revocable. Race Day comments are named; the athlete hides them or turns commenting off. Import interval one hour; the Garmin contract has no live endpoint, so race days use the same rate. Separate coach and athlete views. Name: Long Walk. |
| 2026-12-20 | 0.8 | Delegated access removed for the MVP (ADR-016 supersedes ADR-011). Routes, data model, rules, and key flows updated to a coach working directly with their athletes. |
| 2026-12-20 | 0.9 | Built the scaffold and first deploy: monorepo (pnpm, Turborepo), Next.js static export, Storybook at `/brand/`, Mantine 9 theme, Phosphor icons, Firebase config from `.env.local`, Firebase Hosting (`miles-still`). Repository tree, technology table, and configuration table updated to what exists (D-055 to D-066). |
| 2026-12-20 | 0.10 | Routes: `/` is the public landing page, `/sign-in/` the sign-in page, `/app/` the signed-in app (D-069). Detailed design created (`docs/detailed-design.md`), with sign-in, the profile record, and the rules. |
| 2026-12-20 | 0.11 | Repository split into domain packages (ADR-017, D-072): `shared`, `identity`, `coaching`, `training`, `messaging`, `garmin`, `race-day` skeletons, with the allowed-dependency rule checked by `pnpm check:boundaries`. Role type moved to `identity`. Routes under `/app/` with the route registry and the signed-in shell (ADR-018, D-073). Views and routes updated to match. |
| 2026-12-20 | 0.12 | Plan templates deferred after the MVP (D-075): removed from the navigation, marked in the data model. Garmin connection status stored at `garminStatus/{clientId}` so a coach can see it read-only (D-076). Messages confirmed as direct database writes under rules. |
