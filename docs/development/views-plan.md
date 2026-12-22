# Views plan

The list of views that build out Miles Still, each assigned to the package that owns it. It is the plan for fanning out work: each work package below can be built by one agent or person without touching another's files.

It implements the layering rule in `docs/high-level-design.md` section 5 (ADR-017) and the view pattern in `.claude/rules/este-web-react-nextjs/use-the-react-view-component-pattern.md`. Requirements are in `docs/features.json`. Routes are in `apps/web/src/navigation/routes.ts`.

## How to read the tables

- **ID.** `V-` is a view in a domain package. `C-` is a composition view in `apps/web/src/views/`, because it combines views from more than one domain.
- **Phase** follows the route registry. 1 is needed for the MVP, 2 and 3 come later.
- **Ports** are the data a view needs, as interfaces. `packages/firebase` implements them. Storybook implements them in memory.
- **Needs** lists functions (`apps/functions`) that a view calls for a privileged write. Read-only views need none.

## The layering rule, applied

A domain package may depend only on the packages listed for it in `scripts/check-boundaries.mjs`. So a view can use another domain's view only when that domain sits below it. Where a screen needs several domains (for example, the coach's view of one athlete uses plans, messages and imports), the screen is a composition view in `apps/web`. The app owns that composition and holds no business logic.

Consequences for the plan:

- The coach's athlete dashboard counts (missed runs, last log) are read from the denormalised `coachDashboards` summaries, written by a function that uses `training`. `coaching` never imports `training`.
- Log comments live in `messaging`, and a log view lives in `training`. The log page is a composition (C-02), so `training` never imports `messaging`.
- Injuries live in `wellbeing`, and the day's notes in `training`. The Check-in page is a composition (C-05), so neither imports the other. Photos are `media`, which both may use.

## Shared UI first (`packages/core`)

Views need these, so the lead builds them before the work packages start. They are generic, with stories.

| Component | Used by |
| --- | --- |
| `PageHeader` (title, optional back link, actions) | Every page |
| `EmptyState`, `LoadingState`, `ErrorState` (wraps `Alert`) | Every list and detail |
| `ConfirmButton` (two-step, for revoke, delete, suspend) | V-08, V-06, V-24 |
| `CopyLinkField` (read-only field with copy) | V-08, V-24 |
| `DistanceField`, `DurationField` (validated, metric or imperial by setting) | V-13, V-14 |
| `FeelingScale` (1 to 10, labeled) | V-13, V-14 |
| `HeartRateZonePicker` (Garmin's five zones, in the brand's zone colors) | V-13, V-14 |
| `WeekStrip` (seven days, selectable, with status marks) | V-12, V-16 |
| `StatusBadge` (the four status colors, D-025) | V-05, V-06, V-23 |
| `NotificationBell` (count and menu, no data) | Shell header, V-22 |

## Views

### Identity (`@milesstill/identity`)

| ID | View | Route | Requirements | Ports | Needs | Phase | Status |
| --- | --- | --- | --- | --- | --- | --- | --- |
| V-01 | `SignInView` | `/sign-in/` | FR-012, FR-013 | `AuthSession` | none | 1 | Built |
| V-02 | `AccountView` | `/app/account/` | FR-013 | `ProfileRepository` | none | 1 | Built |
| V-03 | `AccountStatusView` | shown in the shell for pending or suspended users | FR-012 | `ProfileRepository` | none | 1 | Built |
| V-04 | `ApplyCoachView` | `/app/apply/` | FR-012 | `ApplicationRepository` | `submitApplication` | 1 | Built |
| V-05 | `AdminApplicationsView` | `/app/admin/applications/` | FR-002, FR-012 | `ApplicationAdminRepository` | `decideApplication` | 1 | Built |
| V-06 | `AdminUsersView` | `/app/admin/users/` | FR-002 | `UserAdminRepository` | `setRoles`, `setStatus` | 1 | Built |

### Coaching (`@milesstill/coaching`)

| ID | View | Route | Requirements | Ports | Needs | Phase | Status |
| --- | --- | --- | --- | --- | --- | --- | --- |
| V-07 | `InviteAcceptView` | `/invite/?i=` | FR-004, FR-012 | `InvitationRepository`, `AuthSession` | `acceptInvitation` | 1 | Built |
| V-08 | `CoachInvitationsView` | `/app/coach/invitations/` | FR-004 | `InvitationRepository` | `createInvitation`, `revokeInvitation` | 1 | Built |
| V-09 | `CoachAthletesView` | `/app/coach/` | FR-004, FR-006 | `ClientSummaryRepository` | none (summaries written by functions) | 1 | Built |
| V-10 | `CoachProfileEditorView` | `/app/coach/profile/` | FR-003 | `CoachProfileRepository` | none | 1 | Built |
| V-11 | `PublicCoachProfileView` | `/coaches/?c=` | FR-003 | `CoachProfileRepository` (public read) | none | 1 | Built |

### Training (`@milesstill/training`)

| ID | View | Route | Requirements | Ports | Needs | Phase | Status |
| --- | --- | --- | --- | --- | --- | --- | --- |
| V-12 | `WeekPlanView` | Replaced for the athlete by `TrainingView` (D-109). Still used by C-01 with an `athleteId` | FR-008 | `PlanRepository`, `LogRepository` (read) | none | 1 | Built |
| V-13 | `LogRunView` | `/app/log/?w=` | FR-009, NFR-001 | `LogRepository`, `PlanRepository` | none (athlete writes own logs under rules) | 1 | Built |
| V-14 | `ImportedRunView` | `/app/log/?l=` (new parameter, see below) | FR-016, FR-017 | `LogRepository` | none (match stored on the athlete's log) | 2 | Built |
| V-15 | `ProgressView` | Replaced on the athlete's page by `PlanProgressSection` (D-110). Still used by C-01 | FR-010 | `LogRepository`, `PlanRepository` (ranges) | none | 2 | Built |
| V-16 | `CoachPlansView` | `/app/coach/plans/` (list and assign) | FR-005 | `PlanRepository`, `ClientSummaryRepository` (from coaching) | `assignPlan` | 1 | Built |
| V-17 | `PlanEditorView` | `/app/coach/plans/?p=` | FR-005 | `PlanRepository` | `savePlan`, `assignPlan` | 1 | Built |
| V-18 | `TemplateLibraryView` | `/app/admin/templates/` | FR-001 | `TemplateRepository` | `saveTemplate`, `deleteTemplate` | Deferred | Placeholder. Not built (D-075) |
| V-19 | `TemplateEditorView` | `/app/admin/templates/?t=` | FR-001 | `TemplateRepository` | `saveTemplate` | Deferred | Placeholder. Not built (D-075) |
| V-26 | `RunListView` | used by C-01 and V-14 (read-only, with match status) | FR-018 | `LogRepository` | none | 2 | Built |

`WeekStructureEditor` is a component inside V-17 and V-19. It is not a view. `RunListView` is a view because two screens use it.

### Messaging (`@milesstill/messaging`)

| ID | View | Route | Requirements | Ports | Needs | Phase | Status |
| --- | --- | --- | --- | --- | --- | --- | --- |
| V-20 | `ConversationView` | `/app/messages/` (athlete); also inside C-01 | FR-007, FR-008 | `ConversationRepository` (live) | none. Sending is a database write under rules (D-076) | 1 | Built |
| V-21 | `CommentThreadView` | inside C-01 and C-02 | FR-007 | `CommentRepository` (live) | `postComment` (if rules cannot allow it) | 1 | Built |
| V-22 | `NotificationsView` | the bell in the shell header | OQ-07 | `NotificationRepository` (live) | none | 2 | Built |

### Garmin (`@milesstill/garmin`)

| ID | View | Route | Requirements | Ports | Needs | Phase | Status |
| --- | --- | --- | --- | --- | --- | --- | --- |
| V-23 | `GarminView` (athlete only: connect form, status, disconnect, last import, failures) | `/app/garmin/` | FR-014, FR-015, FR-019 | `GarminConnectionRepository`, `GarminStatusRepository` (own) | `connectGarmin`, `disconnectGarmin`, scheduled import | 2 | Built |
| V-27 | `GarminStatusView` (read-only: connection state, last import, failures; no key, no controls) | used by C-01 | FR-018, FR-019 | `GarminStatusRepository` (read) | none | 2 | Built |
| V-28 | `InjuriesView` (wellbeing: open and healed injuries, report form; read only for a coach) | inside C-05 and C-01 | FR-021 | `InjuryPort` (live) | none. Direct writes under rules (D-116) | 1 | Built |
| V-29 | `InjuryDetailView` (wellbeing: one injury's history, update form, mark healed) | inside C-05 and C-01 | FR-021 | `InjuryPort` (live) | none | 1 | Built |
| V-30 | `DayCheckInView` (training: the day's note, with photos, and recent notes) | inside C-05 | FR-020, FR-022 | `NotesPort` (live) | none | 1 | Built |
| V-31 | `DayNotesView` (training: one day's notes as the coach reads them) | inside C-01 | FR-020 | `NotesPort` (live) | none | 1 | Built |
| V-32 | `RecentNotesView` (training: the last 28 days of notes, for the coach) | inside C-01 (Health tab) | FR-020 | `NotesPort` (live) | none | 1 | Built |

### Race Day (`@milesstill/race-day`)

| ID | View | Route | Requirements | Ports | Needs | Phase | Status |
| --- | --- | --- | --- | --- | --- | --- | --- |
| V-24 | `RaceEventEditorView` (event, link and sharing, check-ins, comment moderation) | `/app/race-day/?e=` | FR-011 | `RaceRepository`, `RaceCommentAdmin` | `saveRaceEvent`, `setCommenting`, `hideComment` | 3 | Built |
| V-25 | `RaceFollowerView` (read, check in, comment, public by link) | `/race/?t=` | FR-011 | `RaceFollowerGateway` | `GET /api/race/{uuid}`, `postRaceComment` | 3 | Built |

### Core (`@milesstill/core`)

Shared UI only, listed above. No views.

## Composition views (`apps/web/src/views/`)

| ID | View | Route | Combines | Requirements | Phase | Status |
| --- | --- | --- | --- | --- | --- | --- |
| C-01 | `CoachAthleteView` (one athlete: week, progress, messages, imports, Garmin status, comments) | `/app/coach/athlete/?a=` | V-12 (with `athleteId`), V-15, V-20, V-26, V-27, V-21 | FR-006, FR-007, FR-018 | 1 | Built |
| C-05 | `CheckInView` (the day's note and injuries; an injury opens in place) | `/app/check-in/` | V-30, V-28, V-29 | FR-020, FR-021, FR-022 | 1 | Built |
| C-02 | `LogEntryView` (routes `?w=` to V-13, `?l=` to V-14, with comments; "Add a run by hand") | `/app/log/` | V-13, V-14, V-21 | FR-009, FR-016, FR-017 | 1 | Built |
| C-03 | `ShellView` and `NotAvailableView` | the `/app/` shell | V-22 in the header | FR-013 | 1 | Built |
| C-04 | `LandingView`, `SiteHeader`, footer | `/` and the public header | none | NFR-007, FR-024 | 1 | The front page sells the product (D-121): framed screens of the plan, the check-in and the coach, what is different, plain facts, a coach section. Footer links to Why Miles Still and log in; terms and privacy not built |
| C-06 | `WhyMilesStillView`, `SiteHeader`, footer | `/why-miles-still/` and the public header | none | FR-024 | 1 | The story, moved from the front page: story, beliefs, coach voice, people behind the athlete, closing band |

`PlaceholderView` and `Home/HomeView.tsx` are removed when the last placeholder is replaced. Nothing else uses them.

## Route changes this plan needs

These go in `routes.ts` in the lead's change, because it is a shared file.

- `/app/log/` gains `?l=` for an existing or imported log (V-14). Registry `query` becomes `"w"` for planned workouts, with `l` added. The route test allows one letter; extend it to a list.
- `/app/coach/plans/` already takes `?p=`. Its list (V-16) and editor (V-17) share the route. No change.

## Functions this plan needs (`apps/functions`, not built)

Writes that cross roles or touch secrets go through functions (HLD section 8). The first functions to build, because several views wait on them:

| Function | Used by | Purpose |
| --- | --- | --- |
| `acceptInvitation` | V-07 | Checks the UUID, is unexpired, is unused and is for this user; sets the relationship; marks it accepted. |
| `createInvitation`, `revokeInvitation` | V-08 | One day, single use. |
| `submitApplication`, `decideApplication` | V-04, V-05 | Sets the `pending` claim, then the role. |
| `setRoles`, `setStatus` | V-06 | Admin only. Writes claims and `users/{uid}/roles`. |
| `assignPlan`, `savePlan` | V-16, V-17 | Assigns a plan to an athlete. Templates are deferred (D-075). |
| `connectGarmin`, `disconnectGarmin` | V-23 | Encrypts the key (ADR-007). Also writes `garminStatus/{clientId}` (D-076). |
| Scheduled import | V-23, V-26 | Hourly per athlete (ADR-009). |
| `saveRaceEvent`, `setCommenting`, `hideComment`, `GET /api/race/{uuid}`, `postRaceComment` | V-24, V-25 | Rate-limited comments; deactivation one month after the event. |
| `updateClientSummary` (trigger) | V-09 | Keeps `coachDashboards` current. |

## Work packages for fan-out

Each package owns its files. Packages marked "after" wait for a listed package. Work package 0 is the lead's and comes first.

| WP | Scope | Owns (files) | Depends on |
| --- | --- | --- | --- |
| **WP-0** | Foundations (lead). Shared UI in core. Port interfaces (`ports.ts`) for every package. In-memory fakes. Route registry change. Move `SignInView` to identity. Functions skeleton and the first callables' contracts. | `packages/core`, each `ports.ts`, `routes.ts`, `apps/functions` skeleton | none |
| **WP-1** | Identity: V-01 to V-06 and adapters. | `packages/identity`, `packages/firebase/src/identity/`, their route files | WP-0 |
| **WP-2** | Coaching: V-07 to V-11 and adapters. | `packages/coaching`, `packages/firebase/src/coaching/`, their route files | WP-0 |
| **WP-3** | Training, athlete side: V-12, V-13, V-15, and V-14 and V-26 (phase 2). | `packages/training/src/views/{WeekPlan,LogRun,Progress,ImportedRun,RunList}`, `packages/firebase/src/training/` (log and plan read and write) | WP-0 |
| **WP-4** | Training, coach side: V-16 and V-17. V-18 and V-19 are deferred (D-075). | `packages/training/src/views/{CoachPlans,PlanEditor,TemplateLibrary,TemplateEditor}`, `WeekStructureEditor` | WP-0. Shares `packages/training/src/ports.ts` and `packages/firebase/src/training/` with WP-3, so the lead merges the ports first |
| **WP-5** | Messaging: V-20, V-21, V-22. Sending is a database write under rules (D-076). | `packages/messaging`, `packages/firebase/src/messaging/`, `database.rules.json` (conversations) | WP-0 |
| **WP-6** | Garmin: V-23 (athlete), V-27 (coach, read-only), the client generated from the OpenAPI file, the import pipeline, `garminStatus` writes. | `packages/garmin`, `packages/firebase/src/garmin/`, `apps/functions` (import) | WP-0, WP-3 (`ActivitySource` port) |
| **WP-7** | Race Day: V-24, V-25 and the public function. | `packages/race-day`, `packages/firebase/src/raceDay/`, `apps/functions` (race) | WP-0 |
| **WP-8** | Compositions: C-01, C-02, the footer in C-04. | `apps/web/src/views/{CoachAthlete,LogEntry}`, their route files | WP-3, WP-4 (for C-01 plans link), WP-5 |
| **WP-F** | Functions: the callables in the table above and the triggers. Can run from the start, alongside WP-0. | `apps/functions/` | WP-0 contracts |

**Rules for every package.** Business rules get tests in the package. Each view gets a story (with the in-memory port). A route change is a separate change to `routes.ts`. A rules change goes with a test in `packages/firebase/rules/`. The design documents change in the same pull request, as the repo rule requires.

**Collision points.** `packages/firebase/src/index.ts` and each package's `index.ts` are shared within a package. Keep exports to one line per view. `pnpm-lock.yaml` changes only through `pnpm add --filter`. See `docs/development/feature-guide.md` section 4.

## Coverage

Every requirement in `docs/features.json` has at least one view.

| Requirement | Views |
| --- | --- |
| FR-001 Templates | V-18, V-19. Deferred after the MVP (D-075). |
| FR-002 Users and roles | V-05, V-06 |
| FR-003 Coach profile and pricing | V-10, V-11 |
| FR-004 Invitations and client management | V-07, V-08, V-09, C-01 |
| FR-005 Create and assign plans | V-16, V-17 |
| FR-006 Monitor client progress | V-09, C-01 |
| FR-007 Coach-athlete communication | V-20, V-21, C-01 (database rules, D-076) |
| FR-008 View plan and communicate | V-12, V-20 |
| FR-009 Log training events | V-13, C-02 |
| FR-020 Check-in notes | V-30, V-31, V-32, C-05, C-01 |
| FR-021 Report and track injuries | V-28, V-29, C-05, C-01 |
| FR-022 Photos on notes, comments and injuries | `AttachmentPicker`, `AttachmentGallery`, V-21, V-28, V-29, V-30 |
| FR-010 Progress and volume | V-15 |
| FR-011 Race Day | V-24, V-25 |
| FR-012 Registration and onboarding | V-01, V-04, V-05, V-07, V-03 |
| FR-013 Sign-in and sign-out | V-01, V-02, C-03 |
| FR-014 Connect Garmin | V-23 (athlete only) |
| FR-015 Automatic import | V-23 |
| FR-016 Match imports to the plan | V-14 (athlete only) |
| FR-017 Edit imported activities | V-14 |
| FR-018 Coach visibility of imports | V-26, V-27, C-01 (read-only) |
| FR-019 Import status and failures | V-23 (athlete), V-27 (coach, read-only) |

## Decided

- **Message sending** is a direct database write under rules, limited to the athlete and their coach (D-076, HLD 10.5). No function.
- **Coaches see Garmin information read-only** (D-076). A coach sees the connection status, the last import and any failure through V-27, and sees imported runs read-only through V-26. Only the athlete connects, disconnects, or edits a match.
- **Templates are deferred after the MVP** (D-075). V-18 and V-19 are not built, and the admin templates page is out of the navigation.

## Open points

- **Route parameter for logs.** `?l=` is proposed above for imported runs. The alternative is `/app/log/imported/`. The parameter keeps one log page.
