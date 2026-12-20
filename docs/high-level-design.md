# High-Level Design: Last Seen (working title)

| | |
| --- | --- |
| **Status** | Draft v0.5. Decisions marked *Accepted* are settled. Others are *Proposed* and need review. |
| **Version** | 0.5 |
| **Date** | 2026-12-20 |
| **Requirements** | `docs/prd.md` (v0.2), `docs/features.json` |
| **Detailed design** | `docs/detailed-design.md` (not yet written) |

---

## 1. Purpose and scope

This document describes how Last Seen is built: the containers, how they talk to each other and to external services, how data is stored and protected, and the decisions behind those choices. It covers the whole application at a conceptual level. Field-level data, API contracts, and security rules belong in the detailed design.

It does not repeat the requirements. Requirement IDs (`FR-`, `NFR-`, `RISK-`) refer to the PRD.

## 2. Context

```
 Athlete / Coach / Admin / Race follower
          │ browser (phone or desktop)
          ▼
 ┌──────────────────────────────────────────────┐
 │ Last Seen                                    │
 │  Static web app ── Firebase Hosting          │
 │  Server functions ── Firebase Functions      │
 │  Data ── Realtime Database                   │
 └──────────────────────────────────────────────┘
     │ Google sign-in        │ Garmin Personal API     │ Email delivery (DEP-002)
     ▼                       ▼                         ▼
 Firebase Auth         connect.garmin / personal    Transactional email provider
 (Google)              .connectapi.garmin.com       (to be chosen)
```

| Actor / system | Interaction |
| --- | --- |
| Athlete, Coach, Admin | Use the web app in a browser. Mobile-first for athletes (NFR-006). |
| Race follower | Opens a public Race Day link. No account. (FR-011) |
| Google (via Firebase Auth) | Verifies identity. Only sign-in method. (Accepted, ADR-005) |
| Garmin Personal API | Source of completed activities. Pull only. Authenticated with the athlete's Personal API key. Permitted for personal, non-commercial use only, which is how the app is operated (FEAT-005, RISK-003, OQ-17). |
| Email provider | Coach invitations and approval notices. (DEP-002) |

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
| Web framework | Next.js, built as a static export | Accepted (see ADR-003) | Brief |
| Monorepo | Turborepo | Accepted | Brief |
| UI | Mantine component library | Accepted | Brief |
| Component workshop | Storybook, local app with a brand demonstration page | Accepted | Brief |
| Language | TypeScript throughout | Proposed | Garmin client is Python; re-implemented in TypeScript (ADR-004) |
| Garmin client | Typed client generated from the Garmin contract (`docs/garmin/personal-api.openapi.json`) | Accepted, personal use only (ADR-004) | Review of Garmin's documentation |
| Key encryption | Cloud KMS, envelope encryption | Proposed (ADR-007) | — |
| Background work | Cloud Scheduler and Cloud Tasks | Proposed (ADR-009) | — |
| Email | Provider to be chosen (DEP-002) | Open | PRD DEP-002 |
| Payments | None. Handled separately. | Accepted (out of scope) | PRD §14 |

## 5. Repository structure

A Turborepo monorepo. The Next.js app is a thin shell. Business logic lives in packages (brief).

```
longwalk/
├── apps/
│   ├── web/                  Next.js. Routes and composition only. Static export.
│   ├── storybook/            Storybook. Brand demonstration page and components.
│   └── functions/            Cloud Functions: triggers, schedules, callables, HTTP.
├── packages/
│   ├── core/                 Mantine theme, brand tokens, shared UI, utilities.
│   ├── identity/             Sign-in, roles, approval, suspension.
│   ├── coaching/             Coaches, clients, invitations, delegated access, templates.
│   ├── training/             Plans, planned workouts, logs, adherence, calendar, progress.
│   ├── messaging/            Messages, comments, notification rules.
│   ├── garmin/               Personal API client, import, matching, key handling.
│   ├── race-day/             Race events, follower pages, check-ins.
│   └── firebase/             Firebase adapters: Auth, Realtime Database, KMS, scheduling.
└── docs/                     Source of truth. See §15.
```

**Dependency rule.** Domain packages (`identity`, `coaching`, `training`, `messaging`, `garmin`, `race-day`) do not import Firebase or Next.js. They depend on interfaces (for example, `ActivityRepository`, `KeyVault`) that `packages/firebase` implements. This keeps the business rules testable without the emulator and lets the same logic run in `apps/web` and `apps/functions`.

`packages/core` contains no business logic. Domain packages may depend on it. It must not depend on them.

## 6. Containers

| Container | Runs on | Responsibility |
| --- | --- | --- |
| **Web app** (`apps/web`) | Firebase Hosting (static files) | Renders every screen. Signs users in with the Firebase client SDK. Reads data directly from Realtime Database under rules (§8). Calls functions for privileged operations. |
| **Functions** (`apps/functions`) | Cloud Functions for Firebase | Privileged writes (role changes, approvals, invitations, Garmin connect, delegated access). Garmin sync. Race Day public endpoint. Notification triggers. |
| **Realtime Database** | Firebase | Application data. Clients subscribe to conversations, calendars, and logs for live updates. |
| **Storybook** (`apps/storybook`) | Run locally. Not deployed to end users. | Component library, brand demonstration page, and accessibility checks. (NFR-007) |

**Why most reads go straight to the database.** Athletes need quick logging and live messages. Reads that the signed-in user is allowed to make are cheap and fast this way. Writes that cross roles or touch secrets go through functions, so the server enforces the rules.

**Hosting paths.** The static app and the functions share one domain. Hosting rewrites `/api/**` to an HTTP function (Firebase Hosting rewrites to Cloud Functions). That avoids CORS and keeps one origin for cookies, tokens, and the Race Day links.

## 7. Views and navigation

The app is a static export, so each route is a shell that loads its data on the client. Dynamic records (client, plan, race) are selected by query parameter, not by path segment, because a static export can't pre-render every record ID (ADR-003).

### 7.1 Routes

| Area | Route | View | Roles |
| --- | --- | --- | --- |
| Public | `/` | Landing page | Anyone |
| Public | `/sign-in` | Google sign-in | Anyone |
| Public | `/race?t=` | Race Day follower page | Anyone with the link (FR-011) |
| Onboarding | `/onboarding` | Choose athlete account or apply as coach | Signed-in, no role yet |
| Onboarding | `/onboarding/coach-application` | Coach application | Signed-in, no role yet |
| Onboarding | `/onboarding/pending` | Waiting for approval, or suspended notice | Coach applicant, suspended |
| Athlete | `/athlete` | This week's planned workouts (calendar) | Athlete |
| Athlete | `/athlete/log?w=` | Log a workout (FR-009) | Athlete |
| Athlete | `/athlete/progress` | Progress and volume (FR-010) | Athlete |
| Athlete | `/athlete/messages` | Conversation with coach and delegates (FR-008) | Athlete |
| Athlete | `/athlete/garmin` | Connect, status, disconnect Garmin (FR-014, FR-019) | Athlete |
| Athlete | `/athlete/race-day?e=` | Create and manage race event; check-ins (FR-011) | Athlete |
| Coach | `/coach` | Client dashboard (FR-004) | Coach, delegated athlete |
| Coach | `/coach/clients?c=` | Client calendar, progress, messages, comments (FR-006, FR-007) | Coach, delegated athlete for assigned client |
| Coach | `/coach/plans?p=` | Create, edit, assign plans (FR-005) | Coach, delegated athlete for assigned client |
| Coach | `/coach/profile` | Profile, pricing, delegated access (FR-003) | Coach |
| Admin | `/admin/users` | Users, roles, suspension (FR-002) | Admin |
| Admin | `/admin/applications` | Coach applications (FR-002) | Admin |
| Admin | `/admin/templates?t=` | Plan templates (FR-001) | Admin |

Routes are enforced twice: the shell hides routes a role can't use, and the database rules and functions refuse the data. Hiding is for usability only. It is not a security control.

### 7.2 Navigation

- **Header.** Logo, the role's primary navigation, and an account menu with sign-out. Athletes see Week, Log, Progress, Messages, Garmin, Race Day. Coaches see Clients, Plans, Profile. Admins see Users, Applications, Templates. A delegated athlete sees the coach navigation, limited to assigned clients.
- **Athlete bottom bar.** On phones, the four most-used athlete destinations sit in a bottom bar (Week, Log, Messages, Progress). This supports NFR-006.
- **Footer.** Terms of Service, Privacy, accessibility statement, support contact. Required for the dispute process (RISK-001) and for NFR-004.

## 8. Authorization

Three layers. Each one is necessary.

1. **Identity claims.** Firebase custom claims set by a function: `role` (`admin`, `coach`, `athlete`), `status` (`active`, `suspended`), and `pending` (coach application). Claims are small (under 1000 bytes) and are the only role source the rules trust.
2. **Database rules.** Realtime Database rules allow reads and writes according to `auth.token.role`, the user's own UID, and relationship records (client relationship, delegated grant). Rules are tested against the emulator (RISK-004).
3. **Function checks.** Every privileged operation is a function that re-checks the caller's role and relationship before it writes. Functions are the only writers for role, approval, invitation, delegation, and Garmin key data.

**Delegated access.** A delegated athlete is a regular athlete account with a grant from a coach (`delegations/{coachId}/{athleteId}`) and per-client assignments (`clientAssignments/{coachId}/{clientId}/delegateId`). The rules check both, so a delegate reaches only assigned clients (NFR-005).

**Suspension.** A suspended account is refused at sign-in by the functions that issue a session, and its claims are set to `status: suspended`, which the rules check on every read and write.

## 9. Data

### 9.1 Storage model

Realtime Database is a single JSON tree. Data is organized by who reads it:

| Top-level path | Contents | Read by | Written by |
| --- | --- | --- | --- |
| `users/{uid}` | Profile, display name, role mirror | Owner. Coach for own clients. | Owner (profile). Functions (role, status). |
| `coachProfiles/{coachId}` | Public profile, bio, pricing, qualifications | Anyone signed in. Public profile fields only. | Coach |
| `applications/{uid}` | Coach application | Owner, Admin | Owner (create). Functions (decision). |
| `relationships/{coachId}/{clientId}` | Coach–athlete relationship, status | Coach, delegates for assigned clients, client | Functions |
| `delegations/{coachId}/{athleteId}` | Delegated access grant | Coach, that athlete | Functions |
| `plans/{clientId}` | Assigned plans and planned workouts keyed by date | Client, coach, delegate for assigned client | Coach, delegate (via function for assignment) |
| `logs/{clientId}/{logId}` | Workout logs (manual and imported), corrections | Client, coach, delegate for assigned client | Client (manual). Functions (import). |
| `comments/{clientId}/{logId}` | Comments on logs | Client, coach, delegate | Client, coach, delegate |
| `conversations/{convId}` | Messages between a client and their coach or delegates | Participants | Participants |
| `templates/{templateId}` | Plan templates | Coach, delegates, admin | Admin (via function) |
| `raceEvents/{clientId}/{eventId}` | Race Day event, check-ins | Client, coach, delegate. Followers via function only. | Client. Coach and delegate (comments only). |
| `private/garmin/{clientId}` | Encrypted Garmin key and sync state | **Nobody on the client.** Functions only. | Functions |
| `raceLinks/{token}` | Race link to event mapping | Functions only | Functions |

**Date keys.** Calendar data is keyed by ISO date (`2026-12-20`). Realtime Database sorts by key, so a date range is a single ordered read.

**Denormalization.** Coach dashboards show client summaries. Those summaries are stored under the coach's path (`coachDashboards/{coachId}/{clientId}`), updated by functions on change. This keeps the dashboard to one subscription, and the rules simpler.

### 9.2 Domain model

| Entity | Key attributes | Relationships |
| --- | --- | --- |
| User | uid, role, status, email (verified via Google) | Has one or no coach profile (coach). |
| Coach profile | bio, photo, qualifications, offerings (display-only pricing) | Owned by one coach. |
| Coach application | status (pending, approved, rejected), reason | One per user. |
| Client relationship | coach, client, status (invited, active, ended) | Coach to client, one or more delegates via assignments. |
| Delegated access | coach, athlete, status | Athlete may hold many coach grants (one per coach). |
| Client assignment | coach, client, delegate | A delegate works on assigned clients only. |
| Template | name, description, duration, weekly structure | Created by admin. Copied, never linked, into plans. |
| Plan | athlete, source (scratch or template), start and end dates | Contains planned workouts. |
| Planned workout | date, sport, type, target metrics | Belongs to one plan. Matched by logs. |
| Log | source (manual or garmin), planned workout (optional), actual metrics, comment, feeling, original values | Belongs to one athlete. Imported logs keep original values (FR-017). |
| Garmin connection | status (connected, needs reconnect, disconnected), last successful import, key reference | One per athlete. |
| Race event | name, date, coach notes, public token, visibility settings | Belongs to one athlete. |
| Race check-in | time, position or manual note, source (manual or live) | Belongs to a race event. |
| Conversation | participants, messages | Between a client and coach or delegates. |

A copied template is independent of the template after it's copied. Editing or deleting a template doesn't change plans already assigned (FR-001, FR-005).

Matching an import to a planned workout (FR-016) uses the sport and the date. An athlete can always change the match. The matching result never overwrites the original import.

## 10. Key flows

### 10.1 Coach invites an athlete (FR-004)

1. Coach calls `inviteClient(email)` (function). The function checks the caller's role and the coach's status.
2. The function writes a pending relationship with the normalized email and sends the invitation (DEP-002).
3. The athlete signs in with Google. The function `claimInvitations` runs on first sign-in. It matches the verified Google email to pending invitations and activates the relationship.
4. An invitation to an email with no account stays pending until that address signs in. It expires after a set period (OQ-H5).

### 10.2 Athlete connects Garmin (FR-014)

1. The athlete enters a Personal API key on `/athlete/garmin`. The key goes to `connectGarmin(key)`, over HTTPS, and is never stored in client state longer than the form needs.
2. The function exchanges the key for a bearer token, which validates the key and the account.
3. The function encrypts the key with a KMS key (ADR-007) and writes the ciphertext to `private/garmin/{clientId}`. Nothing else is saved, and the key is never logged.
4. The function returns the connection status. It never returns the key.

Disconnect deletes the ciphertext, sets the status to `disconnected`, and stops scheduling for that athlete.

### 10.3 Automatic Garmin import (FR-015, FR-016)

1. A Cloud Scheduler job runs every 15 minutes (ADR-009). It lists connections whose last import is older than the athlete's interval (proposed: one hour).
2. For each due athlete, it enqueues one Cloud Task. The queue limits concurrency so Garmin is not called in bursts (OQ-H3).
3. The task decrypts the key, gets a bearer token (no token is stored), and searches activities from the last successful import minus a two-day overlap. The overlap catches activities that Garmin finished after the last run.
4. For each activity, the task upserts a log by Garmin activity ID. A repeated import updates the same log and creates no duplicate (FR-015).
5. Matching runs against the plan for that date and sport (FR-016). An unmatched activity is stored as unplanned.
6. On success, the task records the last successful import time. On `401`, it sets the status to `needs reconnect` and stops. On other errors, it retries with backoff and records the error (FR-019).

The activity search response already carries distance, duration, heart rate, training effect, training stress, and time in heart-rate zones, so no per-activity detail call is needed for the fields in FR-015. A Personal API token lasts 24 hours and cannot be refreshed, so each task requests a new one (ADR-004). This flow applies to personal use only (ADR-004).

### 10.4 Athlete logs a workout (FR-009, NFR-001)

The athlete taps a planned workout in the week view, enters the actual metrics, and submits. The client writes the log directly under the rules, and the realtime listener shows it to the coach. The database SDK queues writes while offline, so logging still works on a weak connection. Manual logging never depends on Garmin (FR-019).

### 10.5 Coach messages an athlete (FR-007, FR-008)

Messages are written directly to `conversations`. The rules limit participants to the client and assigned coach or delegate. A notification function fires on each new message and sends a notification according to the channel decision (OQ-07).

### 10.6 Race Day follower (FR-011)

1. The athlete creates a race event. The function creates a random token (at least 128 bits) and a `raceLinks/{token}` entry.
2. The follower opens `/race?t=...`. The page calls `GET /api/race/{token}` (a function). The function returns only the fields the athlete chose to share. Nothing is readable from the database without the token.
3. The athlete posts check-ins directly. Followers never write (NFR-005). Expiry and revocation are set on the link (OQ-09).

### 10.7 Admin approves a coach (FR-002, FR-012)

The admin's approval runs `decideApplication` (function). The function checks the admin claim, sets the role and status claims on the applicant, writes the decision, and emails the applicant. The applicant's next sign-in (or token refresh) picks up the new claims.

## 11. Operations and observability

- **Environments.** Three Firebase projects: `dev`, `staging`, `prod`. Local development uses the Firebase Emulator Suite (Auth, Realtime Database, Functions), with rule tests running there (RISK-004).
- **Logging.** Functions log structured events: sync start, sync end with counts, errors. Key values, tokens, and personal health data are never logged. A log filter test checks this (NFR-008).
- **Alerting.** The brief says nothing about alerting. Proposed: alert on sync failure rate per hour and on any function error rate above a threshold. Thresholds are TBD (OQ-H6).
- **Backups.** Daily export of Realtime Database to a separate bucket, with retention set by OQ-11.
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
**Status:** Accepted. **Context:** Owner decision (PRD §14). **Decision:** Firebase Auth with the Google provider only. **Consequences:** No password storage or reset flows. Invitations match the verified Google email (FR-004).

### ADR-006 No payment processing
**Status:** Accepted. **Context:** Owner decision. **Decision:** No payment provider integration. Pricing is display text. **Consequences:** No payment data is stored. Disputes (RISK-001) cover services only.

### ADR-007 Garmin key storage: envelope encryption
**Status:** Proposed. **Context:** Garmin keys are personal credentials that must survive between scheduled runs (RISK-007). **Decision:** Encrypt each key with a Cloud KMS data key. Store the ciphertext under `private/garmin/{clientId}`. No client can read that path. Only functions use KMS. **Alternatives considered:** Secret Manager secret per athlete. Works, but adds one secret per user and more admin overhead at scale. Revisit if the key count or audit needs change. **Consequences:** A leak of the database alone doesn't expose keys. Access to KMS is the control to guard.

### ADR-008 Authorization in three layers
**Status:** Proposed. **Context:** NFR-005 and RISK-004. **Decision:** Claims, rules, and function checks, as in §8. Sensitive writes only through functions. **Consequences:** More functions to maintain. Easier to audit.

### ADR-009 Scheduled import with per-athlete tasks
**Status:** Proposed. **Context:** Garmin is pull-only. Its rate limits exist but are unpublished (PRD §8). A single long job would time out and burst requests. **Decision:** A scheduler enqueues one Cloud Task per due athlete, with a queue concurrency limit. **Consequences:** Import latency is at least the scheduler interval. Garmin's limits are unknown, so the concurrency value is a tuning parameter.

### ADR-010 Race Day through a tokenized function
**Status:** Proposed. **Context:** FR-011 needs a public page with no account. **Decision:** Public reads go through `GET /api/race/{token}`, which returns a projection. The database is never readable by public users. **Consequences:** One more function. Strong control over what followers see.

### ADR-011 Delegated access as grants
**Status:** Accepted. **Context:** Owner decision: "trainer means athlete" (PRD §4.1, confirmed). **Decision:** A coach grants an athlete account delegated access, and assigns clients to that delegate. Rules check the grant and the assignment. **Consequences:** No separate role. Changing the model later needs a new ADR that supersedes this one.

### ADR-012 Client-rendered views in place of server components
**Status:** Proposed. **Context:** The repo rule "use-the-react-view-component-pattern" recommends React Server Components for data fetching. A static export can't use them. The rule permits client-only views "when server fetched data is not available", and that's the case here. **Decision:** Keep the view-folder structure (`views/[name]/` with `queries.ts`, `actions.ts`, `use*.ts`). Data fetching happens in client hooks that call the database or functions. **Consequences:** More work on the client during first load. Use Mantine skeletons and cached data to keep it fast.

### ADR-013 Cloud Functions for Firebase for server functions
**Status:** Accepted. **Context:** The brief named App Hosting for functions. App Hosting runs a containerized server-rendered app built from Git. It does not host Realtime Database triggers or scheduled jobs, and both are needed for Garmin import (ADR-009) and notifications (§10.5). Cloud Functions for Firebase supports triggers, schedules, callable functions, and HTTP endpoints behind Hosting rewrites. **Decision:** Use Cloud Functions for Firebase for everything in `apps/functions`. App Hosting is not used. **Consequences:** Functions deploy with the Firebase CLI alongside Hosting. The static export (ADR-003) needs no server runtime of its own.

## 13. Open questions and technical items

| ID | Question | Owner |
| --- | --- | --- |
| OQ-H2 | Which email provider for invitations and notices (DEP-002)? | Owner |
| OQ-H3 | Garmin concurrency and interval limits. Garmin's limits are unpublished. Start conservative and tune. | Owner, then engineering |
| OQ-H5 | Invitation expiry. Proposed: 30 days. | Owner |
| OQ-H6 | Alert thresholds for sync failures and function errors. | Engineering |
| OQ-H7 | Notification channels (OQ-07). Affects whether FCM is needed. | Owner |
| OQ-H8 | Is the Race Day link's expiry set by the athlete or fixed at creation? (OQ-09) | Owner |

## 14. Risks

| ID | Risk | Mitigation |
| --- | --- | --- |
| RISK-003 (PRD) | Garmin's FAQ limits the Personal API to personal, non-commercial use. FEAT-005 is acceptable only while the app stays personal. | Keep the import behind an `ActivitySource` interface. Revisit before any other person or commercial use (OQ-17). Manual logging does not depend on Garmin. |
| RISK-004 (PRD) | Rules errors expose data across clients. | Rule tests in the emulator for every role and relationship (NFR-005). Writes that cross roles go through functions (ADR-008). |
| RISK-007 (PRD) | Garmin key leak. | ADR-007. No key in logs, client state, or responses. |
| Cost | Realtime Database bandwidth and Garmin polling scale with users. | Date-keyed reads, denormalized dashboards, per-athlete interval. Monitor from the first release. |
| Lock-in | The design depends on Firebase. | Domain packages depend on interfaces (§5), so the adapter in `packages/firebase` is the only Firebase code in business logic. |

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
