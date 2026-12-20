# Product Requirements Document: Last Seen (working title)

| | |
| --- | --- |
| **Status** | Draft v0.7. Product decisions applied. Pending final review. |
| **Version** | 0.7 |
| **Date** | 2026-12-20 |
| **Owner** | TBD |
| **Product name** | "Last Seen" is the epic name in `features.json`. Final name and brand are TBD. |
| **Sources** | `docs/app-prompt.md` (project brief), `docs/features.json` (feature inventory) |
| **Next document** | System design: `docs/high-level-design.md` |

**Reading this document.** Requirement IDs (`FEAT-`, `FR-`, `NFR-`, `RISK-`, `OQ-`) match `features.json`. Items marked **Proposed** are additions that are not yet agreed. Section 13 lists open questions. Section 14 records decisions already made.

---

## 1. Overview

Last Seen is a web platform where endurance coaches run their coaching business and athletes follow the training plans their coaches give them. Coaches create and assign plans, monitor client progress, and message their clients. Athletes see what is scheduled, log what they did, track progress, and talk to their coach. Platform admins manage users, roles, coach approvals, and a library of plan templates.

Athletes can also connect their Garmin account so their completed activities import automatically instead of being logged by hand.

## 2. Problem statement

Independent endurance coaches usually deliver plans through spreadsheets, PDFs, and chat apps. The plan, the logged results, and the coach's feedback end up in separate places. Coaches can't easily see whether an athlete followed the plan. Athletes re-enter data their watch already recorded.

*(Inferred from the feature set. Confirm or correct.)*

## 3. Goals, non-goals, and success metrics

### 3.1 Goals

1. Let a coach onboard clients, build and assign plans, and see adherence without leaving the platform.
2. Make daily logging fast enough for athletes to do every day (NFR-001).
3. Reduce manual logging by importing completed Garmin activities.
4. Give admins enough control to run the platform safely: roles, approvals, suspension, templates.

### 3.2 Non-goals (initial version)

- Payment processing and invoicing. Handled separately, outside this product.
- Marketing tools for coaches.
- Athlete-authored training plans.
- Sign-in with providers other than Google.

### 3.3 Success metrics (Proposed)

No targets are set. There is no baseline data yet.

| Metric | Definition | Target |
| --- | --- | --- |
| Coach activation | Approved coaches who assign at least one plan within 14 days | TBD |
| Athlete weekly activity | Athletes with at least one logged or imported workout per week | TBD |
| Logging speed | Time to log a standard workout | **< 60 s** (NFR-001) |
| Plan adherence visibility | Share of active clients whose adherence the coach viewed in the last 7 days | TBD |
| Import share | Share of logged workouts that came from Garmin import | TBD |

## 4. Users and roles

| Role | Description | Source |
| --- | --- | --- |
| **Admin** | Platform operator. Manages users, roles, coach applications, and plan templates. Admin functions are unreachable by other roles. | FEAT-001 |
| **Coach** | Business owner. Has a public profile and service offerings, manages clients, and may grant other athletes delegated access (section 4.1). Needs Admin approval. | FEAT-002 |
| **Athlete** | Follows a plan assigned by a coach, logs workouts, and messages their coach. Can also hold delegated access from a coach (section 4.1). | FEAT-003 |
| **Race follower** | Unauthenticated friend or family member who follows an athlete's race through a public link. | FR-011 |

### 4.1 Delegated access (the former "trainer")

The features refer to "trainers", who work on a coach's behalf. The product does not have a separate trainer role. Instead:

- A coach can grant an **athlete account** delegated access to their business. Delegated access lets that athlete do the coach-side work for clients the coach assigns to them.
- Delegated access is granted and revoked by the coach. It does not change the athlete's own role.
- Delegated access never includes Admin functions, the coach's billing details, or clients the coach has not assigned.

*Confirmed by the product owner (section 14).*

## 5. Scope

**In scope:** the five features in section 7 (including Garmin import in FEAT-005) and the non-functional requirements in section 9.

**Out of scope for the initial version** (from `features.json` and decisions in section 14):
- Payment processing and invoicing, handled separately.
- Marketing tools for coaches.
- Athletes creating their own plans.
- Sign-in providers other than Google.

## 6. Assumptions, constraints, and dependencies

**Assumptions**
- A Coach is a business owner. Delegated athletes work with clients on the coach's behalf.
- Coaches find their own clients. A public directory may be offered (OQ-08).
- Athletes are clients of a coach on the platform.
- Every user has a Google account that they use to sign in.

**Constraints**
- Admin functionality must not be accessible to Coach or Athlete roles.
- Platform and tooling constraints from the project brief are in section 10.

**Dependencies**
- **DEP-001 (external):** Garmin Connect Personal API (FEAT-005). Permitted for personal, non-commercial use, which is how Last Seen is operated (section 14). Rate limits are unpublished.
- **DEP-002 (external, Proposed):** Email delivery for coach invitations to athletes (FR-004) and coach-approval notices.

---

## 7. Features and functional requirements

Priority is as given in `features.json`. "Source" is `user_input` (stated by you) or `inferred` (generated during discovery, needing confirmation).

### FEAT-001 Platform Administration (high)

Admin tools for managing the platform, its users, and content templates. Admin users only.

**FR-001 Generate and manage training plan templates** (high, user_input)
*As an admin, I want a library of plan templates, so that coaches can start from a proven structure.*
- An admin can create a new training plan template.
- A template includes a name, description, duration, and a structured set of activities (e.g., weekly patterns).
- Admins can modify or delete existing templates.

**FR-002 User and role management** (high, inferred)
*As an admin, I want to manage users and their roles, so that only approved people can coach and the platform stays safe.*
- An admin can view a list of all users.
- An admin can assign or change a user's role (Admin, Coach, Athlete).
- An admin can approve or reject new coach applications.
- An admin can deactivate or suspend user accounts.

### FEAT-002 Coach Portal (high)

Tools for coaches to manage client relationships, service offerings, and plan delivery.

**FR-003 Coach profile management** (high, inferred)
*As a coach, I want a public profile and a way to bring in athletes who work for me, so that prospective athletes can learn about me and my team can work with my clients.*
- A coach can set up a profile with a bio, photo, and list of qualifications.
- A coach can define their service offerings and pricing. Pricing is displayed only. The platform processes no payments.
- A coach can grant an athlete account delegated access to their business, and revoke it (section 4.1).
- A delegated athlete's account is associated with the coach's business.

**FR-004 Client management** (high, inferred)
*As a coach, I want to manage my roster, so that I know who I coach and who is responsible for each client.*
- A coach can invite an athlete to be their client via email. The invitation must be accepted by signing in with the invited Google account.
- A coach can view a dashboard of all their current clients.
- A coach can assign a delegated athlete to a specific client.
- A coach can end a coaching relationship with a client.

**FR-005 Create and assign training plans** (high, inferred)
*As a coach or delegated athlete, I want to build a plan, from scratch or from a template, and assign it to an athlete, so that the athlete knows what to do each day.*
- A coach, or a delegated athlete for an assigned client, can create a new training plan from scratch.
- A coach, or a delegated athlete for an assigned client, can use a system-provided template (created by an Admin) to start a new plan.
- The plan can be customized for an individual athlete.
- The assigned plan becomes the athlete's active training plan.

**FR-006 Monitor client progress** (high, inferred)
*As a coach, I want to see what my clients did against the plan, so that I can adjust training and follow up on missed work.*
- A coach, or a delegated athlete for an assigned client, can view a client's calendar of logged workouts.
- A coach can see a client's progress metrics (e.g., volume over time, plan adherence).
- The system highlights missed or incomplete workouts.

**FR-007 Coach-athlete communication** (high, inferred)
*As a coach, I want to message clients and comment on their workouts, so that feedback happens in the context of the training.*
- A coach, or a delegated athlete for an assigned client, can send direct messages to a client.
- A coach, or a delegated athlete for an assigned client, can leave comments on a client's logged workouts.
- The coach, or the delegated athlete, is notified of new messages or comments from their clients. *Notification channels are open (OQ-07).*

### FEAT-003 Athlete Training Hub (high)

The core athlete experience: follow the plan, log activity, track progress.

**FR-008 View assigned plan and communicate** (high, user_input)
*As an athlete, I want to see my scheduled workouts and talk to my coach.*
- An athlete can view their daily and weekly scheduled workouts.
- An athlete can send messages to their coach, and to a delegated athlete working for their coach.
- An athlete can receive messages and feedback from their coach and delegated athletes.

**FR-009 Log training events** (high, user_input)
*As an athlete, I want to record what I actually did and how it felt, so that my coach sees the full picture.*
- An athlete can select a planned activity and mark it as complete.
- When logging, the athlete can record actual metrics (distance, time, intensity).
- The athlete can optionally add a comment or a subjective "feeling" score for the workout.

**FR-010 View training progress and volume** (medium, user_input)
*As an athlete, I want to see my progress, so that I stay motivated and can show my coach.*
- The system displays progress against the plan as a percentage.
- The system displays a graph showing planned vs. actual training volume over time.
- The athlete can share their progress view with their coach.

**FR-011 Race day experience** (medium, user_input)
*As an athlete, I want friends and family to follow my race, so that they can support me and my coach can see how it's going.*
- An athlete can create a "Race Day" event page with details provided by their coach.
- The athlete can share a public link with friends and family to follow their progress.
- The athlete can post check-ins (manual or live-tracked) during the race for followers and their coach to see.

*Public pages are the only unauthenticated surface in the product. Access, link expiry, and what the page shows need a decision (OQ-09).*

### FEAT-004 User Account Management (high)

Sign-in and profile management across roles. All sign-in uses Google.

**FR-012 User registration and onboarding** (high, inferred)
*As a new user, I want to sign up as an athlete or apply as a coach, using my Google account.*
- A user can sign up for an athlete account by signing in with Google. Signing up creates the account, with the athlete role.
- A prospective coach can sign in with Google and apply for a coach account. An Admin must approve it.
- The account's email address is the verified email on the Google account. Only a verified Google email can receive invitations (FR-004).

**FR-013 User sign-in and sign-out** (high, inferred)
*As a registered user, I want to sign in to my role-specific dashboard and sign out.*
- A registered user can sign in with their Google account.
- A signed-in user can sign out of the application.
- Signing in with a Google account that is suspended is refused, and the user sees a clear message.

*"Forgot password" does not apply, because the product has no passwords (section 14).*

### FEAT-005 Garmin Activity Import (Proposed; new feature; personal use only, see section 8)

The project brief asks to integrate with Garmin's personal APIs to automate tracking events. This is a new feature, not in the original `features.json`. Requirements are at product level. Technical design is in the system design.

**FR-014 Connect Garmin account** (Proposed, user_input)
*As an athlete, I want to link my Garmin account, so that my activities import without manual entry.*
- An athlete can connect Garmin by creating a Personal API key in Garmin Connect and entering it in Last Seen. The product does not use a Garmin login screen. *(Garmin's Personal API uses a key the athlete creates, not an OAuth sign-in.)*
- The key is stored encrypted and is never shown again after it is entered.
- An athlete can disconnect Garmin at any time. Disconnecting deletes the stored key and stops imports. The athlete is told to also delete the key in Garmin Connect.
- The athlete sees the connection status and the date of the last successful import.

**FR-015 Automatic activity import** (Proposed, user_input)
*As an athlete, I want completed Garmin activities to appear on my calendar automatically.*
- Completed Garmin activities appear on the athlete's calendar without manual entry, within the import interval (Proposed: one hour).
- Imported records include distance, duration, and intensity where Garmin provides them.
- The import does not create duplicates when it runs again or when an activity is imported twice.

**FR-016 Match imports to the plan** (Proposed, user_input)
*As an athlete, I want imported activities matched to my planned workouts.*
- An imported activity is matched to the planned workout for that day and sport.
- The athlete can confirm, change, or remove the match.
- An unmatched activity appears as unplanned.

**FR-017 Edit imported activities** (Proposed, user_input)
*As an athlete, I want to correct and annotate imported activities.*
- The athlete can correct imported values and add a comment or feeling score (FR-009).
- The originally imported values are kept, so a correction can be undone.

**FR-018 Coach visibility of imports** (Proposed, inferred)
*As a coach, I want imported activities to count toward my clients' progress.*
- Imported activities appear in the coach's and delegated athletes' views, and count toward adherence and volume (FR-006, FR-010).

**FR-019 Import status and failures** (Proposed, inferred)
*As an athlete, I want to know when my import is not working, so that I can log manually.*
- When the import fails (for example, an invalid or revoked key), the athlete sees a clear message and the action to take.
- Manual logging always works when the import is unavailable.
- An expired or revoked key stops the import. The athlete is asked to reconnect.

---

## 8. Garmin integration notes

These notes come from Garmin's own Personal API documentation (the Program FAQ and the Swagger documentation). The contract we build against is `docs/garmin/personal-api.openapi.json`, with source notes in `docs/garmin/README.md`. Garmin's open-source Python client was used as a cross-check. They describe FR-014 to FR-019.

> **Scope condition (RISK-003, OQ-17).** Garmin's FAQ says the Personal API "is intended for individual Garmin users who want programmatic access to their own data. It is not intended for commercial applications serving multiple end users", and that Garmin's Terms of Use prohibit commercial use of it. The product owner has confirmed that Last Seen is their personal, non-commercial app, and that they are both the coach and the athlete (section 14). FEAT-005 is unblocked on that basis. If Last Seen is opened to other people or used commercially, FEAT-005 must be revisited (OQ-17).

- **Authentication:** the user creates a Personal API key in Garmin Connect, choosing an expiry of 30, 90, 180 days or one year. The key is shown once. It is exchanged at a token endpoint (`POST /personalapitoken-service/personal-api/personal-api-key/token`, header `Authorization: ApiKey <key>`) for an OAuth2 access token. The token is valid for 24 hours or until the key expires, whichever is first. There are no refresh tokens: a new token is requested instead. Garmin emails the user about a week before the key expires. Deleting the key in Garmin Connect makes the key and its tokens unusable. The token endpoint is documented in the FAQ but is not in the Swagger spec.
- **Data access:** pull-only. Nothing in the documentation describes webhooks or push, so imports must poll per athlete.
- **Activity data:** the activity search endpoint (`/activitylist-service/activities/search/activities`) filters by date range, type, and paging. It returns activity summaries that include type, start time, distance, duration, average and maximum heart rate, aerobic and anaerobic training effect, training stress score, intensity factor, time in each heart-rate zone, and moderate and vigorous intensity minutes. This is enough for FR-015 without further calls. Activity detail, workouts, and the original file (ZIP) are separate endpoints.
- **Rate limits:** the FAQ says limits exist, may change, and that applications must handle rate-limit responses. The numbers are not published.
- **Coverage:** the FAQ warns that some attributes and activities are not included in Personal API responses, and that attributes may change.
- **Implementation:** the Swagger spec can generate a typed TypeScript client, so the Python package is not needed. The Python client is only a reference for the token flow.

---

## 9. Non-functional requirements

| ID | Category | Requirement | Acceptance criteria | Source |
| --- | --- | --- | --- | --- |
| NFR-001 | Usability | Logging a workout must be quick and simple, to encourage daily use. | An athlete can log a standard workout in under 60 seconds. | features.json |
| NFR-002 | Accessibility | The UI must comply with accessibility standards. | All user-facing components meet WCAG 2.1 AA. | features.json |
| NFR-003 | Security | User data and connected-service credentials are stored and transmitted securely. | HTTPS everywhere. Sign-in is by Google only, so the product stores no passwords. Garmin keys are encrypted at rest and readable only by server code. Role-based access is enforced by server and database rules. | features.json, updated |
| NFR-004 | Privacy | Training, messaging, and Garmin data is personal and may be health-related. Collection and sharing need consent. | Athletes can see what is shared and with whom, can disconnect Garmin, and can request export or deletion of their data. Applicable jurisdictions are TBD (OQ-11). | **Proposed** |
| NFR-005 | Data isolation | A coach sees only data for clients assigned to them. A delegated athlete sees only what the coach allows for their assigned clients. | Automated tests of access rules for each role. Public Race Day pages expose only fields the athlete chose to share. | **Proposed** |
| NFR-006 | Responsive design | Athletes log from phones, often right after a workout. | All athlete screens are usable at phone width. | **Proposed** |
| NFR-007 | Brand consistency | The brand is defined before development begins and kept consistent. | A Storybook "brand demonstration" page exists and is used to verify brand compliance. | **Proposed** (from brief) |
| NFR-008 | Observability and operations | The team can detect and diagnose failures, especially in the Garmin import. | Import failures are logged and visible to operators. | **Proposed** |

Performance and availability targets are not set (OQ-12).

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
| **2. Insight and automation** | FR-010, FR-014 to FR-019 (Garmin), FR-001 (templates) | Progress views and Garmin import. FR-001 may move into Phase 1 if template-driven plans are needed from day one. |
| **3. Events** | FR-011 Race Day | Medium priority. Introduces the public, unauthenticated surface. |

Garmin is in Phase 2 on the assumption that manual logging ships first. FEAT-005 (FR-014 to FR-019) is unblocked for personal use (section 8).

## 12. Risks

| ID | Risk | Severity | Mitigation | Source |
| --- | --- | --- | --- | --- |
| RISK-001 | Disputes between coaches and athletes over services could create liability for the platform. Payments are handled separately, so the dispute surface is services and pricing. | High | Clear Terms of Service. Rating and review system. Clear dispute process. *(Not in any FR; see OQ-05.)* | features.json, updated |
| RISK-002 | A security breach could expose sensitive athlete data and coach business information. | High | OWASP Top 10 practices, regular security audits, rate limiting on sign-in and API endpoints. | features.json |
| RISK-003 | Garmin's FAQ says the Personal API is not for commercial applications serving multiple end users, and its Terms of Use prohibit commercial use. FEAT-005 is acceptable only while Last Seen stays the owner's personal, non-commercial app. Rate limits are unpublished. | Medium | Keep the import behind an `ActivitySource` interface so another source can replace it. Revisit before any other person or commercial use (OQ-17). Keep manual logging as the fallback. | **Proposed**, updated |
| RISK-004 | Database access rules are easy to get wrong. A mistake exposes one client's data to another. | High | Design security rules alongside the data model, with automated rule tests (NFR-005). | **Proposed** |
| RISK-005 | Brand is undefined, which blocks development under the brief's own rule. | Medium | Brand definition is Phase 0. | **Proposed** |
| RISK-006 | Many requirements are `inferred`, not stated by you. Building on them unreviewed may produce the wrong product. | Medium | Review section 7 and confirm or remove each inferred requirement. | **Proposed** |
| RISK-007 | Garmin keys are personal credentials. A leak would let someone read an athlete's Garmin data. | High | Encrypt at rest, keep them out of client-readable data, log no key values, and delete them on disconnect (FR-014). | **Proposed** |

## 13. Open questions

| ID | Question |
| --- | --- |
| OQ-02 | **Delegated access scope.** The model is confirmed (section 14). Should delegated athletes see messages between a client and the coach, or only plans and logs? |
| OQ-03 | Can an athlete sign up without a coach (FR-012)? If so, what do they see before an invitation? Can an athlete have more than one coach? |
| OQ-05 | Are ratings, reviews, and a dispute process (the RISK-001 mitigations) in scope for the initial version? |
| OQ-06 | Which sports and units are supported at launch? How is "intensity" measured (RPE, heart-rate zone, pace, power)? What scale is the "feeling" score? |
| OQ-07 | Notification channels (in-app, email, push) and whether users can configure them. |
| OQ-08 | Is the public coach directory in scope, or are profiles reachable only by direct link? |
| OQ-09 | Race Day public pages: link format and expiry, what is visible to followers, whether followers can comment, and how a link is revoked. |
| OQ-10 | Does Race Day live tracking use Garmin, a phone, or manual check-ins only? |
| OQ-11 | Target markets and legal requirements for health-related personal data (e.g., GDPR, CCPA). Data retention after a coaching relationship ends (FR-004) or an account is suspended (FR-002). |
| OQ-12 | Expected scale (coaches, athletes, concurrent users) and availability or performance targets. |
| OQ-13 | Product name and brand direction. Needed before development starts. |
| OQ-14 | Who owns this document and approves it? |
| OQ-15 | **Answered by Garmin's FAQ (section 8): multi-user or commercial use of the Personal API is not allowed. Personal, non-commercial use is, which is how Last Seen is operated (section 14).** Remaining gap: the full Terms of Use and the Supplemental Terms for Personal API Access are not in `docs/garmin/README.md`. Read them before relying on any personal use. Rate limits are unpublished. |
| OQ-17 | **Resolved for now: the Personal API is used because Last Seen is personal and non-commercial.** If that changes (other people use the app, or it is offered commercially), choose a replacement: the Garmin Connect Developer Program (business APIs; its terms, approval, and data model are not in the local docs), athlete-uploaded activity files, or no Garmin import. |
| **OQ-19** | **Garmin scope conflict.** The owner keeps the separate roles (Admin, Coach, Athlete), coach approval, invitations, and delegated access (OQ-18). Those features mean other coaches and athletes would use the app, but Garmin's FAQ allows the Personal API only for personal, non-commercial use, and the features.json summary describes coaches selling services to athletes. Options: (a) Garmin import only for the owner's account, with other users unable to connect Garmin; (b) keep Garmin for everyone and accept the risk; (c) use the Garmin Connect Developer Program or athlete-uploaded files for other users. Decide before any user other than the owner signs up. |
| **OQ-18** | **Resolved: the owner keeps the separate roles** (Admin, Coach, Athlete), coach approval, client invitations, and delegated access. Other users are expected. See OQ-19 for the Garmin conflict this creates. |
| OQ-16 | Garmin import interval. Proposed one hour. Confirm that it is acceptable to athletes. |

## 14. Decisions

| Date | Decision | Source |
| --- | --- | --- |
| 2026-12-20 | Sign-in is Google only. No email and password, no password reset, no other providers. | Product owner |
| 2026-12-20 | Payment processing and invoicing are handled separately and are out of scope. Pricing is displayed only. The original payment-provider dependency is removed. | Product owner |
| 2026-12-20 | There is no "trainer" role. The term is "athlete". Delegated access is an athlete capability granted by a coach (section 4.1). Interpretation confirmed. | Product owner |
| 2026-12-20 | Garmin uses the Personal API. Athletes connect with a key they create in Garmin Connect. | Review of the Garmin client repository |
| 2026-12-20 | Garmin import is a new feature (FEAT-005), with IDs in the same sequence as `features.json`. | Product owner |
| 2026-12-20 | Hosting: Firebase Hosting for static built artifacts. | Product owner |
| 2026-12-20 | Server functions run on Cloud Functions for Firebase, not App Hosting. It supports database triggers, scheduled jobs, callable functions, and Hosting rewrites, which the Garmin import and notifications need. | Product owner, on engineering recommendation |
| 2026-12-20 | Garmin Personal API use is acceptable for personal accounts, starting with the owner's own. | Product owner |
| 2026-12-20 | Garmin's FAQ says the Personal API is not for commercial applications serving multiple end users. | Review of Garmin's documentation |
| 2026-12-20 | The owner keeps the separate roles (Admin, Coach, Athlete), coach approval, client invitations, and delegated access. Other users are expected. This conflicts with the Garmin personal-use condition, which is open as OQ-19. | Product owner |
| 2026-12-20 | Only the athlete role integrates with Garmin. Coach and Admin roles do not need Garmin access; athlete data is uploaded to the app. Whether other athlete accounts may connect is open (OQ-19). | Product owner |
| 2026-12-20 | Last Seen is the owner's personal, non-commercial app. The owner is both the coach and the athlete, so the Garmin Personal API is appropriate. FEAT-005 is unblocked on that basis. It must be revisited if the app is opened to other people or used commercially (OQ-17). | Product owner |

## 15. Glossary

- **Coach:** business owner who sells coaching services and may grant delegated access to athletes.
- **Delegated athlete:** an athlete account granted access by a coach to work on the coach's assigned clients (formerly "trainer").
- **Athlete / client:** person who follows a plan assigned by a coach.
- **Plan:** a schedule of planned workouts assigned to one athlete.
- **Template:** an admin-created plan structure that coaches can copy as a starting point.
- **Workout / activity:** a planned or completed training session.
- **Adherence:** the share of planned work the athlete actually completed.
- **Personal API key:** a key the athlete creates in Garmin Connect to let Last Seen read their Garmin data.

## 16. Change log

| Date | Version | Change |
| --- | --- | --- |
| 2026-12-20 | 0.1 | First draft from `docs/app-prompt.md` and `docs/features.json`. |
| 2026-12-20 | 0.2 | Applied decisions: Google-only sign-in, payments out of scope, "trainer" replaced by delegated athlete access, Garmin added as FEAT-005 (Personal API key model, polling, encrypted key storage). Added section 14 (decisions) and resolved OQ-01 and OQ-04. |
| 2026-12-20 | 0.3 | Applied decisions: Cloud Functions for Firebase instead of App Hosting, delegated-access model confirmed. Garmin Personal API accepted for personal accounts; multi-athlete use left open as OQ-15 (RISK-003 stays High). OQ-02 narrowed to delegate message visibility. |
| 2026-12-20 | 0.4 | Reviewed the local Garmin documentation. Section 8 rewritten from Garmin's FAQ and Swagger spec. Found that the Personal API is not permitted for commercial multi-user applications: FEAT-005 on hold, RISK-003 now blocking, OQ-15 answered, OQ-17 added. Token and key lifetimes, rate-limit statement, and available activity fields recorded. |
| 2026-12-20 | 0.5 | FEAT-005 unblocked: Last Seen is the owner's personal, non-commercial app, and the owner is both coach and athlete, which is the use Garmin's FAQ allows. RISK-003 lowered to Medium with a scope condition. OQ-17 resolved for now. OQ-18 added on which multi-user and business requirements remain in scope. |
| 2026-12-20 | 0.6 | Separate roles and multi-user features kept (OQ-18 resolved). This conflicts with the Garmin personal-use condition, so OQ-19 added. |
| 2026-12-20 | 0.7 | Garmin integration limited to the athlete role; coach and admin roles do not access Garmin. Garmin contract replaces the downloaded docs: `docs/garmin/personal-api.openapi.json`. Clarified OQ-19 for other athlete accounts. |
