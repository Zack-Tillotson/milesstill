# Notes: coaching domain (WP-2)

> Removed in the single-owner refactor (commit 7546891, ADR-026). The coaching package, invitations, relationships and applications are gone. What replaced it: the owner's one plan (`plan/{uid}`), the diary, and the race link for followers (`/race/?t=`).

Working notes from the coaching work package (branch `wp/coaching`). The lead folds these into `docs/high-level-design.md`, `docs/detailed-design.md`, and `docs/features.json`. This file is not a design document.

## What was built

| View | Route | Props | Ports | Stories |
| --- | --- | --- | --- | --- |
| `InviteAcceptView` (V-07) | `/invite/?i=` (`apps/web/app/invite/page.tsx`) | `invitationId?`, `signedIn`, `onSignIn`, `appHref` | `invitations.preview`, `invitations.accept` | `Coaching/Views/InviteAccept`: Valid Signed Out, Valid Signed In, Expired, Revoked, Accepted, Not Found, Incomplete Link, Loading, Error Checking |
| `CoachInvitationsView` (V-08) | `/app/coach/invitations/` | `coachId`, `inviteUrlFor(id)` | `invitations.subscribe`, `create`, `revoke` | `Coaching/Views/CoachInvitations`: Default, Empty, Loading, Load Error, Narrow |
| `CoachAthletesView` (V-09) | `/app/coach/` | `coachId`, `athleteHref(id)`, `invitationsHref` | `clients.subscribe` | `Coaching/Views/CoachAthletes`: Default, Empty, Needing Attention, Loading, Load Error |
| `CoachProfileEditorView` (V-10) | `/app/coach/profile/` | `coachId`, `profileUrlFor(id)` | `profiles.get`, `profiles.save` | `Coaching/Views/CoachProfileEditor`: Default, New Profile, Loading, Load Error |
| `PublicCoachProfileView` (V-11) | `/coaches/?c=` (`apps/web/app/coaches/page.tsx`) | `coachId?` | `profiles.get` | `Coaching/Views/PublicCoachProfile`: Default, Not Found, Missing Link, Loading, Load Error |

Story titles are `Coaching/Views/<folder name>` (for example `Coaching/Views/InviteAccept`, not `InviteAcceptView`), following the folder pattern in the brief. Storybook build confirmed all 28 entries in `apps/storybook/storybook-static/index.json`.

Shared helpers in the package: `src/CoachingProvider.tsx` (`CoachingProvider`, `useCoachingPorts`), `src/ports.ts`, `src/memory/` (`createMemoryCoachingPorts`, `demoCoaching`, `demoIds`, `PortsFrame` for stories, `storyTypes.ts`), `src/hooks.ts` (`useLive`), `src/format.ts` (date display, UTC).

Route-level helpers in `apps/web`: `src/data/PublicCoachingProvider.tsx` (mounts the public ports on the public pages, after mount) and `src/data/useOrigin.ts` (the origin for the copy-link fields).

## Pure rules (`src/model/`), with tests

- `clients.ts`: `needsAttention(summary)` (missed run in 7 days, or any unread message or comment), `attentionReasons`, `sortClientSummaries` (attention first, then name), `countNeedingAttention`.
- `invitations.ts`: `cleanAthleteLabel`, `invitationRows` (newest first, derived status with `invitationStatusAt`, revocable), `previewState`.
- `profile.ts`: field limits, photo URL must be https, qualifications add/remove, offering ids, `validateProfileDraft`, `profileFromDraft` (trims, drops blank photo).
- `parse.ts`: turns database values into records (`parseInvitation`, `parseClientSummaries`, `parseCoachProfile`). Malformed records are skipped, not shown.
- `records.ts` and `contracts.ts` are unchanged.

Tests: `@milesstill/coaching` 58 tests in 7 files (records, clients, invitations, parse, profile, format, memory). `@milesstill/firebase` 29 tests in 7 files (3 new in `coaching/errors.test.ts`).

## Data read and written

| Path | Read by | Written by | Notes |
| --- | --- | --- | --- |
| `coachDashboards/{coachId}` | coach, live (`CoachAthletesView`) | functions (summary writer, not built) | Read as one object keyed by athlete id. |
| `invitations`, query `orderByChild("coachId").equalTo(coachId)` | coach, live (`CoachInvitationsView`) | functions (through callables) | See rules. |
| `coachProfiles/{coachId}` | anyone, including signed-out visitors (`PublicCoachProfileView`, `InviteAccept` does not read it) | coach, directly (`CoachProfileEditorView`) | See rules. Written as the whole record. |

No other path is read or written. Invitations are never written by the client.

## Callables called (`packages/coaching/src/contracts.ts`, through `callCoaching`)

| Callable | Called by | Access |
| --- | --- | --- |
| `getInvitationPreview` | invite page (public, no sign-in) | public |
| `acceptInvitation` | invite page, when signed in | signed in |
| `createInvitation` | `CoachInvitationsView` | coach |
| `revokeInvitation` | `CoachInvitationsView` | coach (own, open only) |

Errors: `getInvitationPreview` must return `not-found` for an unknown id. The adapter maps that to `null`, and the view shows "We could not find this invitation". Other errors show the generic message.

## Rules needed (for the rules agent)

1. **`coachProfiles/{coachId}`**
   - `.read`: `true`. The public page is for visitors who are not signed in (the brief: "public, read-only, for the pages that have no signed-in user"). **This differs from `api.md`, which says "any signed-in user".** Confirm with the lead. If it must stay signed-in only, the public profile page cannot work for visitors.
   - `.write`: only `auth.uid === $coachId`, and the coach role (per HLD section 8, claims or the roles record).
   - `.validate`: `displayName` string 1 to 100; `bio` string up to 2000; `photoURL` string up to 2048 (https only); `qualifications` children strings up to 200; `offerings` children with `id`, `name`, `description`, `priceText` strings; `updatedAt` number; `$other` false.
2. **`invitations`**
   - `".indexOn": ["coachId"]` on `invitations`.
   - `.read` at `invitations`: `auth != null && query.orderByChild == 'coachId' && query.equalTo == auth.uid`, so a coach can list only their own invitations.
   - No client `.write`. Functions write.
   - If the rule cannot allow this query, the fallback is a per-coach index `coachInvitations/{coachId}/{invitationId}` written by the functions. The view and port are the same; only `invitationPort.ts` changes.
3. **`coachDashboards/{coachId}`**: `.read` for `auth.uid === $coachId`, no client write.

## Functions behavior needed (for the functions agent)

- `createInvitation`: coach role. UUID v4 id. `status: "pending"`, `createdAt`, `expiresAt = createdAt + 1 day`. `coachId` and `coachDisplayName` set from the caller. `athleteLabel` trimmed, optional.
- `revokeInvitation`: caller must be the invitation's coach, and the invitation must be `pending` and unexpired (`canRevokeInvitation`). Sets `status: "revoked"`.
- `getInvitationPreview`: public. Returns the derived status (`invitationStatusAt`), not the stored one. `not-found` for an unknown id. Rate limit (not built).
- `acceptInvitation`: signed in and not suspended. Uses `invitationAcceptBlock` with "does the athlete already have a coach" (`athleteCoach/{uid}`). On success: writes `relationships/{coachId}/{athleteId}`, `athleteCoach/{athleteId}`, marks the invitation `accepted` with `acceptedBy` and `acceptedAt`, and adds the athlete role and claim. Returns `{ coachId, coachDisplayName, startedAt }`.
- Summary writer: `coachDashboards/{coachId}/{athleteId}` must hold `ClientSummary` fields, including `missedRuns7d`, `plannedRuns7d`, `completedRuns7d`, `unreadMessages`, `unreadComments`, `lastLogDate`. Without it the coach sees "No athletes yet".

## Wiring (for the lead)

**`apps/web/src/data/DataProviders.tsx`**: inside the signed-in branch, with the deps, add the coaching provider. Memoise the ports with the deps:

```tsx
import { CoachingProvider } from "@milesstill/coaching";
import { createCoachingPorts } from "@milesstill/firebase";
// ...
const coaching = useMemo(() => (deps ? createCoachingPorts(deps) : null), [deps]);
// in the signed-in return, wrapping children:
<CoachingProvider ports={coaching!}>{children}</CoachingProvider>
```

The signed-in routes (`/app/coach/`, `/app/coach/invitations/`, `/app/coach/profile/`) need this line. They read the session with `useSession()` and pass `uid` as `coachId`.

**Public pages**: nothing to wire. `/invite/` and `/coaches/` mount `PublicCoachingProvider` in their own route files.

## Assumptions

1. Views take `coachId` as a prop. The route files read it with `useSession().uid` (signed-in) and never read auth state in the view.
2. Expiry: a pending invitation at or after `expiresAt` shows as expired (derived). The stored status stays `pending` until a function changes it.
3. Expiry dates and times are shown in UTC ("21 Dec, 09:00 UTC") so every viewer sees the same instant.
4. An athlete's name on an invitation is optional and kept on the coach's list only ("No name given" when blank). It is not shown to the athlete.
5. "Needs attention" is missed runs in the last 7 days, or any unread message or comment. The list sorts attention first, then by name. Attention is shown as text ("Needs attention", "Missed a run", "Unread messages") as well as color.
6. Profile limits are assumptions, not from the PRD: name 100, bio 2000, photo URL 2048, qualification 200 (max 20), offering name 100, description 500, price text 100 (max 20 offerings).
7. Photo: https URL only, pasted by the coach. No upload for a coach's profile photo (per the brief). Photos on notes, comments and injuries are a separate feature (FR-022, `packages/media`).
8. Pricing is free text. The platform does not process payments (ADR-006). The public page says so in words.
9. The public profile shows all saved fields. Nothing in the profile is private.
10. Signed-out visitors can read `coachProfiles` (rule above). The invitation preview is always via the callable.
11. `acceptInvitation` runs through the same Functions client as the other callables, so when the visitor is signed in the public ports can call it. The public ports reject list, create and revoke.
12. The invite page waits for the auth state before it shows the button, so a signed-in visitor never sees "Continue with Google".
13. Demo data: Sam Rivera (`coach-sam`) coaches Alex Chen (`athlete-alex`) and Jo Park (`athlete-jo`). One open invitation (Riley Morgan) and one expired (Casey Lin). Times are set from the time the module loads.
14. Stories: `@storybook/react-vite` is not a dependency of `coaching`, so the stories use the local types in `src/memory/storyTypes.ts`. They typecheck with the package and are erased at build time. The Storybook a11y addon test runner was not run here (only the build was).
15. The coaching `tsconfig.json` is unchanged. `index.ts` exports the views and the public API.

## Changes to shared files

- `packages/firebase/src/paths.ts`: added `invitationsPath` (the collection, for the coach's query).
- `packages/firebase/src/index.ts`: one export line for `createCoachingPorts` and `createCoachingPublicPorts`.
- `packages/firebase/src/coaching/` (new): `index.ts`, `invitationPort.ts`, `clientSummaryPort.ts`, `coachProfilePort.ts`, `errors.ts`, `errors.test.ts`.
- `packages/coaching/README.md`: status and structure updated.
- `apps/web/app/invite/page.tsx`, `apps/web/app/coaches/page.tsx`, `apps/web/app/app/coach/page.tsx`, `apps/web/app/app/coach/invitations/page.tsx`, `apps/web/app/app/coach/profile/page.tsx`: replaced the placeholders.
- `apps/web/src/data/PublicCoachingProvider.tsx`, `apps/web/src/data/useOrigin.ts` (new).

No change to `database.rules.json`, `packages/firebase/rules/`, `packages/*/src/contracts.ts`, `records.ts`, `routes.ts`, `DataProviders.tsx`, `apps/functions`, `packages/core`, or `scripts/`.

## Requested changes

1. **Ending a relationship (FR-004)**: not built. Needs an `endRelationship` callable (coach only) in `coaching/contracts.ts` and the functions agent. Then a `ConfirmButton` on the athlete page (C-01) and the list. Not in this pass.
2. **`coachProfiles` public read** (rules): anonymous read is required for `/coaches/`. `api.md` says "any signed-in user". The lead decides.
3. **Invitation list query** (rules, or the `coachInvitations/{coachId}` fallback): see "Rules needed".
4. **Summary writer** (functions): `coachDashboards` must be written, or `CoachAthletesView` shows an empty list.
5. **`getInvitationPreview`** must return `not-found` (not another code) for an unknown id.
6. **HLD and DLD**: a new coaching route list (invite, coaches, the three coach pages), the public profile read, the invitation list query, and the `coachProfiles` write rule. `features.json` FR-003, FR-004 (and FR-006 partly) are now built pending the functions. The lead updates these, not this branch.
7. **Storybook a11y**: run the addon test runner (`a11y: test: "error"`) on the `Coaching/Views/*` stories.

_Folded into `docs/high-level-design.md` (v0.13) and `docs/detailed-design.md` (v0.4) on 2026-12-20._
