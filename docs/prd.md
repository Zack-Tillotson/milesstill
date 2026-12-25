# Product Requirements Document: Miles Still

| | |
| --- | --- |
| **Status** | Draft v0.16. Product decisions applied. Pending final review. |
| **Version** | 0.17 |
| **Date** | 2026-12-20 |
| **Owner** | Product owner |
| **Product name** | "Miles Still", chosen 2026-12-20. Trademark, domain, and app-store checks are open (OQ-24). The internal name is `milesstill`, and the GitHub repository is `milesstill` (D-119). Earlier it was `longwalk`, `lastseen` (OQ-27). |
| **Sources** | `docs/app-prompt.md` (project brief), `docs/features.json` (feature inventory), product owner decisions (section 14) |
| **Next document** | System design: `docs/high-level-design.md` |

**Reading this document.** Requirement IDs (`FEAT-`, `FR-`, `NFR-`, `RISK-`, `OQ-`) match `features.json`. Items marked **Proposed** are additions that are not yet agreed. Section 13 lists open questions. Section 14 records decisions, including the answers that closed earlier questions.

---

## 1. Overview

Miles Still is a web platform for distance-running coaches (marathon and ultramarathon). Coaches run their coaching business on it, and athletes follow the training plans their coaches give them. Coaches create and assign plans, monitor client progress, and message their clients. Athletes see what is scheduled, log what they did, track progress, and talk to their coach. Platform admins manage users, roles, coach approvals, and a library of plan templates.

Athletes can also connect their Garmin account so completed runs import automatically instead of being logged by hand. Race Day pages let an athlete share a race with friends and family.

**Current stage.** The MVP is the product owner's personal app. The owner is both the coach and the athlete. The roles and multi-user features are built now, and further development will move the product toward a business license (section 11, Phase 4).

## 2. Problem statement

Independent endurance coaches usually deliver plans through spreadsheets, PDFs, and chat apps. The plan, the logged results, and the coach's feedback end up in separate places. Coaches can't easily see whether an athlete followed the plan. Athletes re-enter data their watch already recorded.

*(Inferred from the feature set. Confirm or correct.)*

## 3. Goals, non-goals, and success metrics

### 3.1 Goals

1. Let a coach onboard athletes, build and assign plans, and see adherence without leaving the platform.
2. Make daily logging fast enough for athletes to do every day (NFR-001).
3. Reduce manual logging by importing completed Garmin runs.
4. Give admins enough control to run the platform safely: roles, approvals, suspension, templates.
5. Let an athlete share a race with followers through a short-lived link.

### 3.2 Non-goals (initial version)

- Payment processing and invoicing. Handled separately, outside this product.
- Marketing tools for coaches.
- Athlete-authored training plans.
- Sign-in with providers other than Google.
- Sports other than distance running (marathon and ultramarathon).
- Ratings and reviews (OQ-05).
- A public coach directory. Coach profiles are reached by direct link only (OQ-08).
- Live race tracking from Garmin. Garmin's contract has no live endpoint (OQ-10).

### 3.3 Success metrics (Proposed)

No targets are set (OQ-12). For a single-owner MVP, these measure whether the app is used at all.

| Metric | Definition | Target |
| --- | --- | --- |
| Logging speed | Time to log a standard run | **< 60 s** (NFR-001) |
| Weekly use | Weeks in which the athlete logged or imported at least one run | TBD |
| Plan adherence visibility | Weeks in which the coach viewed adherence | TBD |
| Import share | Share of logged runs that came from the Garmin import | TBD |

## 4. Users and roles

| Role | Description | Source |
| --- | --- | --- |
| **Admin** | Platform operator. Manages users, roles, coach applications, and plan templates. Admin functions are unreachable by other roles. | FEAT-001 |
| **Coach** | Business owner. Has a direct-link profile and service offerings, and invites and manages athletes. Needs Admin approval. | FEAT-002 |
| **Athlete** | Follows a plan assigned by their coach, logs runs, and messages the coach. Joins only by accepting a coach's invitation, and has exactly one coach (OQ-03). | FEAT-003 |
| **Race follower** | Unauthenticated friend or family member who follows an athlete's race through a short-lived link. Enters a name to comment; comments are not anonymous. | FR-011 |

An account can hold more than one role. The product owner holds both **Coach** and **Athlete** (section 14).

## 5. Scope

**In scope:** the five features in section 7 (including Garmin import in FEAT-005) and the non-functional requirements in section 9.

**Out of scope for the initial version** (from `features.json` and section 14):
- Payment processing and invoicing, handled separately.
- Marketing tools for coaches.
- Athletes creating their own plans.
- Sign-in providers other than Google.
- Sports other than distance running.
- Ratings and reviews.
- A public coach directory.
- Live race tracking through Garmin.

## 6. Assumptions, constraints, and dependencies

**Assumptions**
- A Coach is a business owner who plans for and reviews their own athletes.
- Coaches find their own clients. There is no public directory. Coach profiles are reached by direct link (OQ-08).
- Each athlete has exactly one coach (OQ-03).
- Every user has a Google account that they use to sign in.
- The MVP has one user in each role: the product owner (OQ-12).

**Constraints**
- Admin functionality must not be accessible to Coach or Athlete roles.
- Sport scope is distance running only: marathon and ultramarathon.
- Intensity is measured by heart-rate zone (OQ-06).
- Platform and tooling constraints from the project brief are in section 10.

**Dependencies**
- **DEP-001 (external):** Garmin Connect Personal API (FEAT-005). Permitted for personal, non-commercial use, which is how the MVP is operated (section 8). Rate limits are unpublished.
- **Email delivery is not needed for the MVP.** The coach sends invitation links outside the app (OQ-03), and notifications are in-app (OQ-07).

---

## 7. Features and functional requirements

Priority is as given in `features.json`. "Source" is `user_input` (stated by you) or `inferred` (generated during discovery, needing confirmation).

**Sport and units.** Distance running only (marathon, ultramarathon). Feeling is scored 1 to 10 (section 14). Intensity is heart-rate zone, not pace or power (OQ-06).

### FEAT-001 Platform Administration (high)

Admin tools for managing the platform, its users, and content templates. Admin users only.

**FR-001 Generate and manage training plan templates** (high, user_input). **Deferred after the MVP (D-075).**
*As an admin, I want a library of plan templates, so that coaches can start from a proven structure.*
- An admin can create a new training plan template.
- A template includes a name, description, duration, and a structured set of activities (e.g., weekly patterns).
- Admins can modify or delete existing templates.

**FR-002 User and role management** (high, inferred)
*As an admin, I want to manage users and their roles, so that only approved people can coach and the platform stays safe.*
- An admin can view a list of all users.
- An admin can assign or change a user's roles (Admin, Coach, Athlete). A user can hold more than one.
- An admin can approve or reject new coach applications.
- An admin can deactivate or suspend user accounts.

### FEAT-002 Coach Portal (high)

Tools for coaches to manage athlete relationships, service offerings, and plan delivery.

**FR-003 Coach profile management** (high, inferred)
*As a coach, I want a profile that prospective athletes can reach by link, so that I can share my details directly.*
- A coach can set up a profile with a bio, photo, and list of qualifications.
- The profile is reachable by direct link only. It is not listed in any directory (OQ-08).
- A coach can define their service offerings and pricing. Pricing is displayed only. The platform processes no payments.

**FR-004 Athlete invitations and client management** (high, inferred)
*As a coach, I want to invite an athlete with a personal link, so that I can send it to them outside the app and they join my roster.*
- A coach can create a personalized invitation for one athlete. Each invitation has a unique URL (UUID).
- The coach sends the link to the athlete outside the app.
- The athlete opens the link, signs in with Google (or creates an account, which is the same step), and accepts. Accepting creates the coaching relationship (OQ-03).
- An athlete has exactly one coach. An athlete who already has a coach can't accept a second invitation.
- A coach can view a dashboard of all their current athletes.
- A coach can end a coaching relationship with an athlete.
- The link is valid for one day and can be used once. The coach can revoke it before it is accepted (OQ-20).

**FR-005 Create and assign training plans** (high, inferred)
*As a coach, I want to build a plan, from scratch or from a template, and assign it to an athlete, so that the athlete knows what to do each day.*
- A coach can create a new training plan from scratch.
- A coach can use a system-provided template (created by an Admin) to start a new plan.
- The plan can be customized for an individual athlete.
- The assigned plan becomes the athlete's active training plan.
- Workouts are distance-running workouts. Intensity targets use heart-rate zones.
- A coach can remove an assigned plan from an athlete. Its workouts leave the athlete's week, and a run that was matched to one of them keeps the run and loses the match (D-126).
- A coach can delete a draft they wrote. No athlete sees a draft, so nothing changes for an athlete.

**FR-006 Monitor client progress** (high, inferred)
*As a coach, I want to see what my clients did against the plan, so that I can adjust training and follow up on missed work.*
- A coach can view an athlete's calendar of logged runs.
- A coach can see a client's progress metrics (e.g., volume over time, plan adherence).
- The system highlights missed or incomplete workouts.

**FR-007 Coach-athlete communication** (high, inferred)
*As a coach, I want to message athletes and comment on their runs, so that feedback happens in the context of the training.*
- A coach can send direct messages to an athlete.
- A coach can leave comments on an athlete's logged runs. A comment can carry photos (FR-022).
- The coach gets an in-app notification of new messages or comments from athletes. Other channels are later (OQ-07).

### FEAT-003 Athlete Training Hub (high)

The core athlete experience: follow the plan, log activity, track progress.

**FR-008 View assigned plan and communicate** (high, user_input)
*As an athlete, I want to see my scheduled runs and talk to my coach.*
- An athlete can view their daily and weekly scheduled workouts.
- An athlete can send messages to their coach.
- An athlete can receive messages and feedback from their coach.

**FR-009 Log training events** (high, user_input)
*As an athlete, I want to record a run Garmin did not, so that my coach sees the full picture.* Garmin is the record (FR-015). Adding a run by hand is the secondary way, and a later Garmin import of the same run takes over the manual log instead of adding a second (D-118).
- An athlete can select a planned workout and mark it as complete.
- When logging, the athlete can record actual metrics: distance, time, and heart-rate zone using Garmin's zones (intensity, OQ-06, OQ-21). Distances show in miles by default, or in kilometers when the athlete chooses them in their account. A race can set its own unit for everyone who views it, and a single workout can be flipped for one visit (D-120).
- The athlete can optionally add a comment and a feeling score from 1 to 10 (section 14).

**FR-020 Check-in notes** (high, user_input)
*As an athlete, I want to tell my coach how I feel, on any day, so that they see more than the runs.*
- An athlete can write a note for a day: a feeling from 1 to 10, a comment, and up to four photos. A note can be photos alone.
- A note does not depend on a run. A run's figures never overwrite it.
- The coach reads every note, with its photos, and is notified when one is added.

**FR-021 Report and track injuries** (high, user_input)
*As an athlete, I want to report an injury and keep my coach up to date as it changes.*
- An athlete can report an injury with a title, a start day, a severity (noticed, managing, needs attention), a note and photos.
- An athlete can add updates, each with a severity, a note and photos. The history shows whether each update was better, the same or worse.
- An athlete can mark an injury healed. A healed injury cannot be changed, and its history stays readable.
- The coach reads the injuries (read only), sees one that needs attention flagged on the athlete list, and is notified of a report, an update or a healing.

**FR-022 Photos on notes, comments and injuries** (medium, user_input)
*As an athlete or a coach, I want to attach photos, so that a picture can say what words cannot.*
- A note, a comment or an injury update can carry up to four photos (JPEG, PNG or WebP). Each is resized in the browser to 2048 px, and the camera's location is removed.
- A comment can be photos alone.
- Photos are private. The athlete and their active coach can open them, through a link that works for 15 minutes.

**FR-023 Distance units** (medium, user_input)
*As an athlete, I want my distances in miles or kilometers, so that the app reads the way I think.*
- The athlete chooses miles or kilometers in their account. Miles is the default, for an account with no choice, for a signed-out visitor and for the front page.
- Every distance and pace follows the chosen unit: plans, runs, progress, the run list and the coach's view of an athlete's runs (in the coach's own unit).
- A race event can set its own unit, for everyone who views it. It can also have a distance and a goal pace. Followers see the race's unit and distance, not the goal pace.
- A single workout can be flipped to the other unit for the current visit. That never changes the account setting.

**FR-024 A public page explains Miles Still** (medium, user_input)
*As someone deciding whether the app is for me, I want to read what it is for and what it holds to, without signing in.*
- The front page sells the product: who the app is for, how it works, the screens that do it, what is different, and one action that is repeated. Athletes come first. Coaches have one section, with an apply action.
- `/why-miles-still/` is public, with no sign-in. It holds the story: what the app is for, the beliefs it holds to, the coach's voice and the people behind the athlete.
- Proof is plain, checkable facts. No ratings, counts or quotes appear until there are real users to quote (D-121).

**FR-025 Strength sessions** (medium, user_input)
*As an athlete, I want my strength sessions recorded beside my runs, so that the work that supports running is part of my record.*
- A strength session is recorded with a time, and optionally a name, a heart-rate zone, sets and reps. It has no distance and no pace.
- Garmin's strength activities are imported as strength sessions, not as runs, and a repeat import updates the same session (D-123).
- The athlete can log a session by hand, change one they logged, or remove it. A Garmin session is changed in Garmin.
- A strength session never completes a run, is never matched to one, and does not count toward run volume or adherence.

**FR-010 View training progress and volume** (medium, user_input)
*As an athlete, I want to see my progress, so that I stay motivated and can show my coach.*
- The system displays progress against the plan as a percentage.
- The system displays a graph showing planned vs. actual training volume over time.
- The athlete can share their progress view with their coach.

**FR-011 Race Day experience** (medium, user_input)
*As an athlete, I want friends and family to follow my race, so that they can support me and my coach can see how it's going.*
- An athlete can create a "Race Day" event page with details provided by their coach.
- The athlete creates a short-lived unique link (a UUID) and shares it offline, for example by text message.
- The athlete chooses when the page is active, and can deactivate it at any time.
- The link deactivates automatically one month after the event. Deactivation and revocation are the same event: the link stops working.
- Followers can comment without an account. Followers enter a name, and comments are not anonymous. The athlete can hide any comment, or turn commenting off (OQ-23).
- The athlete can post manual check-ins for followers and their coach to see. Garmin's contract has no live endpoint, so check-ins are manual (OQ-10).

*Race Day pages are the only unauthenticated surface in the product. Follower comments are unauthenticated input, so they need moderation and abuse controls (OQ-23, RISK-008).*

### FEAT-004 User Account Management (high)

Sign-in and profile management across roles. All sign-in uses Google.

**FR-012 User registration and onboarding** (high, inferred)
*As a new user, I want to join as an athlete through my coach's invitation, or apply as a coach, using my Google account.*
- An athlete account is created only when the athlete accepts a coach's invitation link (FR-004) and signs in with Google.
- A prospective coach can sign in with Google and apply for a coach account. An Admin must approve it.
- The first Admin account is set up manually. *(Proposed.)*
- The account email is the verified email on the Google account.

**FR-013 User sign-in and sign-out** (high, inferred)
*As a registered user, I want to sign in to my role-specific dashboard and sign out.*
- A registered user can sign in with their Google account.
- A signed-in user can sign out of the application.
- Signing in with a Google account that is suspended is refused, and the user sees a clear message.

*"Forgot password" does not apply, because the product has no passwords (section 14).*

### FEAT-005 Garmin Activity Import (Proposed; new feature; personal use only, see section 8)

The project brief asks to integrate with Garmin's personal APIs to automate tracking events. This is a new feature, not in the original `features.json`. Only the athlete role connects Garmin. Requirements are at product level. Technical design is in the system design.

**FR-014 Connect Garmin account** (Proposed, user_input)
*As an athlete, I want to link my Garmin account, so that my runs import without manual entry.*
- An athlete can connect Garmin by creating a Personal API key in Garmin Connect and entering it in Miles Still. The product does not use a Garmin login screen. *(Garmin's Personal API uses a key the athlete creates, not an OAuth sign-in.)*
- The key is stored encrypted and is never shown again after it is entered.
- An athlete can disconnect Garmin at any time. Disconnecting deletes the stored key and stops imports. The athlete is told to also delete the key in Garmin Connect.
- The athlete sees the connection status and the date of the last successful import.

**FR-015 Automatic activity import** (Proposed, user_input)
*As an athlete, I want completed Garmin runs to appear on my calendar automatically.*
- Completed Garmin runs appear on the athlete's calendar without manual entry, within one hour (OQ-16).
- Imported records include distance, duration, and heart-rate zone time, which gives intensity (OQ-06).
- The import does not create duplicates when it runs again or when an activity is imported twice.

**FR-016 Match imports to the plan** (Proposed, user_input)
*As an athlete, I want imported runs matched to my planned workouts.*
- An imported run is matched to the planned workout for that day.
- The athlete can confirm, change, or remove the match.
- An unmatched run appears as unplanned.

**FR-017 Edit imported activities** (Proposed, user_input)
*As an athlete, I want to correct and annotate imported runs.*
- The athlete can correct imported values and add a comment or feeling score (FR-009).
- The originally imported values are kept, so a correction can be undone.

**FR-018 Coach visibility of imports** (Proposed, inferred)
*As a coach, I want imported runs to count toward my athletes' progress.*
- Imported runs appear in the coach's views, and count toward adherence and volume (FR-006, FR-010).

**FR-019 Import status and failures** (Proposed, inferred)
*As an athlete, I want to know when my import is not working, so that I can log manually.*
- When the import fails (for example, an invalid or revoked key), the athlete sees a clear message and the action to take.
- Manual logging always works when the import is unavailable.
- An expired or revoked key stops the import. The athlete is asked to reconnect.

---


**FR-026 A coach plans strength, and sees it** (medium, user_input)
*As a coach, I want to plan strength sessions for an athlete and see how many they did, so that strength is part of the plan without counting as a run.*
- A coach can add a strength workout to a plan. It needs no distance or time, and it is done by a strength session on its day.
- The coach's roster shows the strength sessions in the last seven days, against the strength workouts planned for them. Strength never raises the needs-attention flag.

### FEAT-007 Agent access (medium)

**FR-027 An AI agent acts for the person, with a key they control** (medium, user_input)
*As an athlete or coach, I want an AI agent to read and change my training data for me, so that I can ask how my week is going, log a run or add a note without opening the app.*
- An athlete or coach makes a key on the Account view, with a name, the scopes the agent needs, and a lifetime of 30, 90 or 365 days. The key is shown once.
- A key reaches only the data of the person who made it, and only within its scopes. A coach's key reads an athlete only while the coaching relationship is active.
- A key cannot change roles or status, decide applications, connect or disconnect Garmin, or make, list or revoke keys. Photos are not part of the first version.
- The person can revoke a key at any time, and it stops working on the next request.
- A write can be retried without making a second record.

## 8. Garmin integration notes

These notes come from Garmin's own Personal API documentation (the Program FAQ and the Swagger documentation). The contract we build against is `docs/garmin/personal-api.openapi.json`, with source notes in `docs/garmin/README.md`. Garmin's open-source Python client was used as a cross-check. They describe FR-014 to FR-019.

> **Scope condition (RISK-003, OQ-17, OQ-19).** Garmin's FAQ says the Personal API "is intended for individual Garmin users who want programmatic access to their own data. It is not intended for commercial applications serving multiple end users", and that Garmin's Terms of Use prohibit commercial use of it. The MVP is the product owner's personal app, and the product owner is both the coach and the athlete. FEAT-005 is permitted on that basis. Before any other person uses Garmin through Miles Still, or the app is used commercially, the product needs a Garmin Connect Developer Program business license. That transition is planned for later development (section 11, Phase 4).
>
> **Proposed for the MVP:** only the product owner's athlete account connects Garmin. This needs enforcing in code, and it should be confirmed.

- **Authentication:** the user creates a Personal API key in Garmin Connect, choosing an expiry of 30, 90, 180 days or one year. The key is shown once. It is exchanged at a token endpoint (`POST /personalapitoken-service/personal-api/personal-api-key/token`, header `Authorization: ApiKey <key>`) for an OAuth2 access token. The token is valid for 24 hours or until the key expires, whichever is first. There are no refresh tokens: a new token is requested instead. Garmin emails the user about a week before the key expires. Deleting the key in Garmin Connect makes the key and its tokens unusable. The token endpoint is documented in the FAQ but is not in the Swagger spec.
- **Data access:** pull-only. Nothing in the documentation describes webhooks or push, so imports must poll per athlete. The contract has no live-tracking endpoint. Its only live-related term is `LIVE_EVENT_SPLIT`, a split type on completed activities. It appears after the activity is uploaded, so race days don't need a faster poll. The import stays at one hour (OQ-16).
- **Activity data:** the activity search endpoint (`/activitylist-service/activities/search/activities`) filters by date range, type, and paging. It returns activity summaries that include type, start time, distance, duration, average and maximum heart rate, aerobic and anaerobic training effect, training stress score, intensity factor, time in each heart-rate zone, and moderate and vigorous intensity minutes. This is enough for FR-015 without further calls. Activity detail, workouts, and the original file (ZIP) are separate endpoints.
- **Rate limits:** the FAQ says limits exist, may change, and that applications must handle rate-limit responses. The numbers are not published.
- **Coverage:** the FAQ warns that some attributes and activities are not included in Personal API responses, and that attributes may change.
- **Implementation:** the Swagger spec can generate a typed TypeScript client, so the Python package is not needed. The Python client is only a reference for the token flow.

---

## 9. Non-functional requirements

| ID | Category | Requirement | Acceptance criteria | Source |
| --- | --- | --- | --- | --- |
| NFR-001 | Usability | Logging a run must be quick and simple, to encourage daily use. | An athlete can log a standard run in under 60 seconds. | features.json |
| NFR-002 | Accessibility | The UI must comply with accessibility standards. | All user-facing components meet WCAG 2.1 AA. | features.json |
| NFR-003 | Security | User data and connected-service credentials are stored and transmitted securely. | HTTPS everywhere. Sign-in is by Google only, so the product stores no passwords. Garmin keys are encrypted at rest and readable only by server code. Role-based access is enforced by server and database rules. | features.json, updated |
| NFR-004 | Privacy | Training, messaging, injury, note, photo and Garmin data is personal and may be health-related. | Accepted risk for the personal MVP (OQ-11). Revisit before any other user. Athletes can disconnect Garmin and delete their Garmin key. Photos are private objects, read through 15-minute links that check the coaching relationship, with the location removed in the browser (ADR-024). Deleting a note, injury or photo on request, and backing up Storage, are open (OQ-11). | **Proposed** |
| NFR-005 | Data isolation | A coach sees only data for their own athletes. | Automated tests of access rules for each role. Race Day pages expose only the fields the athlete chose to share. Follower comments are the only input from unauthenticated users. The athlete can hide them (OQ-23). | **Proposed** |
| NFR-006 | Responsive design | Athletes log from phones, often right after a run. | All athlete screens are usable at phone width. | **Proposed** |
| NFR-007 | Brand consistency | The brand is defined before development begins and kept consistent. | A Storybook "brand demonstration" page exists and is used to verify brand compliance. | **Proposed** (from brief) |
| NFR-008 | Observability and operations | The team can detect and diagnose failures, especially in the Garmin import. | Import failures are logged and visible to operators. | **Proposed** |
| NFR-009 | Security | An agent key is a credential that can act for one person. | Keys are stored only as hashes and shown once. Each request is checked for the key's expiry, revocation, the owner's status and roles, and its scope, and is recorded in an audit log without bodies or keys. Tests cover each refusal. | **Proposed** |

**Scale (OQ-12).** The MVP has one user in each role, the product owner. A Race Day page has 0 to 10 followers.

**Performance and availability.** No targets are set.

## 10. Platform and technical constraints (from the project brief and decisions)

These are decided. The system design builds on them.

- **Identity:** Firebase Authentication with Google sign-in only (section 14).
- **Hosting:** Firebase Hosting serves static built artifacts.
- **Server functions:** Cloud Functions for Firebase (section 14). Firebase App Hosting is not used.
- **Data:** Firebase Realtime Database.
- **UI:** Mantine component library. The brand is TBD and must be defined before development begins.
- **Repository:** Turborepo monorepo with a Next.js app and a Storybook app.
- **Packages:** a `core` package holds Mantine, branding, and utilities. One or more further packages hold business logic. The Next.js app stays thin: it handles routing and renders components from those packages.
- **Documentation:** `docs/` is the source of truth for features, the PRD, the system design, and user documentation. It is updated as the app changes.

## 11. Release plan (Proposed)

| Phase | Contents | Rationale |
| --- | --- | --- |
| **0. Foundations** | Brand definition, monorepo, Storybook brand page, Google sign-in, roles | Brand must come first. Everything depends on sign-in and roles. |
| **1. Core coaching loop (MVP)** | FR-012, FR-013, FR-002, FR-003, FR-004, FR-005, FR-008, FR-009, FR-006, FR-007 | Smallest set where a coach assigns a plan and an athlete follows and logs it, with feedback. |
| **2. Insight and automation** | FR-010, FR-014 to FR-019 (Garmin, personal use) | Progress views and Garmin import. |
| **3. Events** | FR-011 Race Day, with follower comments | Medium priority. Introduces the unauthenticated surface. |
| **4. Business transition** | Garmin Connect Developer Program business license before other users connect Garmin. Other design changes. | Planned after the MVP (OQ-19). Scope not yet defined. |

FR-001 (plan templates) is deferred after the MVP (D-075). Coaches write plans from scratch until templates are added.

Garmin is in Phase 2 on the assumption that manual logging ships first. Garmin is now the record, and manual logging is the secondary way (D-118). Until the business license, only the owner can connect Garmin (RISK-003), so for anyone else manual logging is still how runs get in. FR-020 to FR-022 are built with the MVP. FEAT-005 (FR-014 to FR-019) is permitted for personal use (section 8).

## 12. Risks

| ID | Risk | Severity | Mitigation | Source |
| --- | --- | --- | --- | --- |
| RISK-001 | Disputes between coaches and athletes over services could create liability for the platform. Payments are handled separately, so the dispute surface is services and pricing. | Medium | Accepted for the personal MVP (no ratings, reviews, or dispute process, OQ-05). Revisit before other users. Terms of Service before that point. | features.json, updated |
| RISK-002 | A security breach could expose sensitive athlete data and coach business information. | High | OWASP Top 10 practices, regular security audits, rate limiting on sign-in and API endpoints. | features.json |
| RISK-003 | Garmin's FAQ says the Personal API is not for commercial applications serving multiple end users, and its Terms of Use prohibit commercial use. FEAT-005 is permitted only for personal use. Rate limits are unpublished. | Medium | Keep the import behind an `ActivitySource` interface. Restrict Garmin to the owner's athlete account in the MVP (proposed). Get a business license before other users connect (section 11, Phase 4). Keep manual logging as the fallback. | **Proposed**, updated |
| RISK-004 | Database access rules are easy to get wrong. A mistake exposes one athlete's data to another. | High | Design security rules alongside the data model, with automated rule tests (NFR-005). | **Proposed** |
| RISK-005 | Brand is undefined, which blocks development under the brief's own rule. | Medium | Brand definition is Phase 0. | **Proposed** |
| RISK-006 | Many requirements are `inferred`, not stated by you. Building on them unreviewed may produce the wrong product. | Medium | Review section 7 and confirm or remove each inferred requirement. | **Proposed** |
| RISK-007 | Garmin keys are personal credentials. A leak would let someone read an athlete's Garmin data. | High | Encrypt at rest, keep them out of client-readable data, log no key values, and delete them on disconnect (FR-014). | **Proposed** |
| RISK-008 | Race Day followers comment without an account, which invites spam and abuse. | Medium | Rate limit comments. Followers are named, and the athlete can hide comments or turn commenting off. Spam is handled manually, comment by comment (OQ-23). | **Proposed** |
| RISK-009 | An invitation link is forwarded to someone other than the intended athlete, who then joins under the coach. | Medium | The coach can revoke an invitation. Links are valid for one day and single-use (OQ-20). The athlete's identity is their Google account. | **Proposed** |
| RISK-011 | An agent key leaks, or an agent acts beyond what the person intended. The key can read injury notes and messages. | High | Keys are hashed and shown once, scoped, expire in 90 days by default, and are revoked at once. Each key is limited per minute and per day. The skill asks for the smallest scope and asks before any deletion or message. The audit log records routes and outcomes, never bodies or keys (ADR-025). | **Proposed** |

## 13. Open questions

| ID | Question |
| --- | --- |
| OQ-24 | **Brand identity and clearance.** The name is Miles Still. Direction D and light and dark modes are chosen. Palette, type, logo, and voice are in `docs/brand/identity.md`, for review. Trademark, domain, and app-store checks for "Miles Still" are still open. The brand must be settled before development (RISK-005). |
| OQ-28 | **Strength activity types on Garmin.** The strength child key (`strength_training`) and whether the `fitness_equipment` parent search returns it are not in Garmin's spec. The first import after the change is checked on the owner's account, and the stored type key is compared with this list (D-123). | Open |

**Resolved in this version** (answers in section 14): OQ-02 (delegated access removed), OQ-03, OQ-05 to OQ-12, OQ-14 to OQ-23, OQ-25, OQ-26.

## 14. Decisions

| Date | Decision | Source |
| --- | --- | --- |
| 2026-12-20 | Sign-in is Google only. No email and password, no password reset, no other providers. | Product owner |
| 2026-12-20 | Payment processing and invoicing are handled separately and are out of scope. Pricing is displayed only. The original payment-provider dependency is removed. | Product owner |
| 2026-12-20 | Delegated access is removed for the MVP. It was judged overkill. There is no trainer role. The coach works directly with their athletes. | Product owner |
| 2026-12-20 | Cloud Functions for Firebase for server functions. Firebase App Hosting is not used. Firebase Hosting serves the static build. | Product owner, on engineering recommendation |
| 2026-12-20 | Garmin import is a new feature (FEAT-005), with IDs in the same sequence as `features.json`. | Product owner |
| 2026-12-20 | Only the athlete role integrates with Garmin. Coach and Admin roles do not need Garmin access; athlete data is uploaded to the app. | Product owner |
| 2026-12-20 | The MVP is the owner's personal, non-commercial app, and the owner is both coach and athlete. Garmin's personal-use terms are met on that basis. Other users and commercial use need a Garmin business license first. | Product owner (OQ-19) |
| 2026-12-20 | The owner keeps the separate roles (Admin, Coach, Athlete), coach approval, and athlete invitations. | Product owner (OQ-18) |
| 2026-12-20 | **Invitation flow (OQ-03).** 1) The coach creates a personalized invitation with a unique UUID URL. 2) The coach sends it to the athlete outside the app. 3) The athlete opens the URL. 4) The athlete signs in or creates an account with Google. 5) The athlete accepts. Each athlete has one coach. | Product owner |
| 2026-12-20 | **No ratings or reviews** for the initial version (OQ-05). | Product owner |
| 2026-12-20 | **Sports.** Distance running only: marathon and ultramarathon (OQ-06). | Product owner |
| 2026-12-20 | **Intensity** is measured by heart-rate zone (OQ-06). | Product owner |
| 2026-12-20 | **Feeling score** is 1 to 10: 1 "I'm quitting", 3 "I want to quit", 5 "doing OK", 7 "this is fun", 10 "best day of my life". Anchors are given at those points, and whole numbers in between are assumed to be valid (OQ-06). | Product owner |
| 2026-12-20 | **Notifications.** In-app for the MVP. Other channels are later (OQ-07). | Product owner |
| 2026-12-20 | **Coach profiles** are reachable by direct link only. No public directory (OQ-08). | Product owner |
| 2026-12-20 | **Race Day links.** A short-lived UUID link, shared offline by the athlete. Active when the athlete chooses; the athlete can deactivate it at any time. It deactivates automatically one month after the event, which is also when it is revoked (OQ-09, OQ-22). Followers can comment. | Product owner |
| 2026-12-20 | **Live tracking** is not available. Race check-ins are manual (OQ-10). Garmin's contract has no live endpoint. | Product owner, on review of the Garmin contract |
| 2026-12-20 | **Data risk** is accepted for the personal MVP (OQ-11). | Product owner |
| 2026-12-20 | **Scale.** One user in each role, the owner. Race Day pages have 0 to 10 followers. No performance or availability targets yet (OQ-12). | Product owner |
| 2026-12-20 | **Name.** "Long Walk" is the working name. The brand needs to be brainstormed (OQ-24). | Product owner |
| 2026-12-20 | **Owner** is the product owner. | Product owner |
| 2026-12-20 | An account can hold more than one role. The product owner holds Coach and Athlete. | Product owner (OQ-18, OQ-26) |
| 2026-12-20 | **Import interval** of one hour is agreed (OQ-16). Garmin's contract has no live endpoint, so race days do not get a faster rate. | Product owner |
| 2026-12-20 | **Invitation links** are valid for one day, can be used once, and the coach can revoke them before they are accepted (OQ-20). | Product owner |
| 2026-12-20 | **Units.** The athlete picks kilometers or miles (OQ-21). **Heart-rate zones** use Garmin's zones (OQ-21). | Product owner |
| 2026-12-20 | **Race Day comments** are not anonymous. The athlete can hide comments or turn commenting off. Spam is handled manually, comment by comment (OQ-23). | Product owner |
| 2026-12-20 | **Brand direction D, long and quiet**, with light and dark modes. The name "Long Walk" is to be replaced, because of its association with the 1864 Navajo forced march (OQ-24). Options are in `docs/brand/brainstorm.md`. | Product owner |
| 2026-12-20 | **Working name.** "Long Walk" is used across the docs until the rename (OQ-25). The GitHub repository was renamed to `longwalk` (OQ-27). | Product owner |
| 2026-12-20 | **Two roles on one account** have separate views (OQ-26). | Product owner |
| 2026-12-20 | **Name: Miles Still.** Chosen over Long Walk (the 1864 Navajo association), Long March, Unhurried, and Still Miles. The name references Frost's "miles to go before I sleep". Trademark, domain, and app-store checks are still needed (OQ-24). | Product owner |
| 2026-12-20 | **Brand identity v0.1 proposed** (`docs/brand/identity.md`, tokens in `docs/brand/tokens.json`): direction D, Source Sans 3, sage and stone palette, light and dark modes, WCAG AA checked. Treated as a pre-session draft: the identity is being re-derived step by step in the brand working session (`docs/brand/decisions.md`). Clearance is still open (OQ-24). | Product owner |
| 2026-12-24 | An AI agent may act for a person only through a personal key that the person makes, with scopes they choose and can revoke (D-124, D-125, ADR-025). | Product owner |

## 15. Glossary

- **Coach:** business owner who sells coaching services to their athletes.
- **Athlete:** person who follows a plan assigned by their coach. Has exactly one coach.
- **Invitation link:** a personal UUID URL a coach creates for one athlete and sends outside the app.
- **Plan:** a schedule of planned workouts assigned to one athlete.
- **Template:** an admin-created plan structure that coaches can copy as a starting point.
- **Workout / activity / run:** a planned or completed training session. Distance running only.
- **Heart-rate zone:** the band of heart rate a run was in, used as the intensity measure.
- **Feeling score:** the athlete's 1 to 10 rating of how a run felt.
- **Race Day link:** a short-lived UUID link to a race page, shared offline by the athlete.
- **Adherence:** the share of planned work the athlete actually completed.
- **Personal API key:** a key the athlete creates in Garmin Connect to let Miles Still read their Garmin data.
- **Agent key:** a key a person makes for an AI agent, with the scopes they choose and an expiry date. It is not the Garmin Personal API key (FEAT-007, D-124).

## 16. Change log

| Date | Version | Change |
| --- | --- | --- |
| 2026-12-20 | 0.1 | First draft from `docs/app-prompt.md` and `docs/features.json`. |
| 2026-12-20 | 0.2 | Applied decisions: Google-only sign-in, payments out of scope, "trainer" replaced by delegated athlete access, Garmin added as FEAT-005 (Personal API key model, polling, encrypted key storage). Added section 14 (decisions). |
| 2026-12-20 | 0.3 | Cloud Functions for Firebase instead of App Hosting. Delegated-access model confirmed. Garmin Personal API accepted for personal accounts. |
| 2026-12-20 | 0.4 | Reviewed the local Garmin documentation. Section 8 rewritten from Garmin's FAQ and Swagger spec. Found that the Personal API is not for commercial multi-user applications. |
| 2026-12-20 | 0.5 | FEAT-005 unblocked for personal, non-commercial use. OQ-18 added. |
| 2026-12-20 | 0.6 | Separate roles and multi-user features kept. OQ-19 added. |
| 2026-12-20 | 0.7 | Garmin limited to the athlete role. Garmin contract at `docs/garmin/personal-api.openapi.json` replaces the downloaded docs. |
| 2026-12-20 | 0.8 | Answered OQ-03, OQ-05 to OQ-12, OQ-14, OQ-19. Athlete invitations by UUID link, one coach per athlete. Distance running only; heart-rate-zone intensity; 1 to 10 feeling scale. In-app notifications. Direct-link profiles. Race Day links with follower comments. Name Long Walk. Added RISK-008 and RISK-009, and open questions OQ-20 to OQ-26. |
| 2026-12-20 | 0.9 | Race Day link: deactivation and revocation are one event, one month after the event (OQ-22 resolved). |
| 2026-12-20 | 0.10 | Answered OQ-16, OQ-20, OQ-21, OQ-23, OQ-25, OQ-26, OQ-27. Invitation links: one day, single-use, revocable. Units: athlete picks. Heart-rate zones: Garmin's. Race Day comments are named; the athlete hides them or turns commenting off. Live events: the Garmin contract has no live endpoint, so the import rate is unchanged. Repository rename left open (OQ-27). |
| 2026-12-20 | 0.11 | GitHub repository renamed to `longwalk` (OQ-27 resolved). |
| 2026-12-20 | 0.12 | Delegated access removed for the MVP (overkill). Section 4.1, the delegated-athlete requirements, OQ-02, and the related glossary entry are removed. |
| 2026-12-20 | 0.13 | Brand brainstorm started (`docs/brand/brainstorm.md`). Direction D, light and dark modes, rename decided. Name options listed; shortlist pending. |
| 2026-12-20 | 0.14 | Name chosen: Miles Still (replaces Long Walk). OQ-24 now covers brand identity and clearance. |
| 2026-12-20 | 0.15 | Brand identity v0.1 proposed: palette, type, spacing, logo concept, voice, and Storybook components (`docs/brand/identity.md`, `docs/brand/tokens.json`). |
| 2026-12-20 | 0.16 | Brand identity v0.1 relabelled as a pre-session draft. Brand working session started (`docs/brand/decisions.md`): story, personality, visual identity and communication style, logo. |
| 2026-12-20 | 0.16 | Internal name `milestill`. GitHub repository renamed to `milestill` (D-061, D-062). |
| 2026-12-20 | 0.17 | FR-001 (plan templates) deferred after the MVP (D-075). Coaches see Garmin information read-only; messages are sent under database rules (D-076). |
| 2026-12-21 | 0.18 | Internal name corrected to `milesstill` (the earlier `milestill` misspelled "Miles Still"). The GitHub repository is renamed to `milesstill` (D-119). |
| 2026-12-22 | 0.19 | Units: miles by default, and each account chooses kilometers or miles. A race can set its own unit and goal distance and pace. A workout can be flipped for one visit (D-120, FR-023). |
| 2026-12-22 | 0.20 | The front page sells the product: athletes first, with the screens of the plan, the check-in and the coach's view, what is different, and plain facts. The story moves to a public page, Why Miles Still (FR-024, D-121, D-122). |
| 2026-12-24 | 0.21 | Strength training (D-123, FR-025, FR-026): strength sessions are recorded beside runs, imported from Garmin, logged by hand, planned by a coach, and shown on the roster. They never complete or miss a run. |
| 2026-12-24 | 0.22 | Agent access (FEAT-007, FR-027, NFR-009, RISK-011, D-124, D-125, ADR-025): a personal HTTP API with scoped, hashed, revocable keys, and a Claude skill as its first client. |
| 2026-12-25 | 0.23 | A coach can remove an assigned plan from an athlete, and delete a draft (FR-005, D-126). |
