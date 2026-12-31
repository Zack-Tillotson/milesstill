# Race Day notes (`@milesstill/race-day`)

> This document describes the build before the single-owner refactor (commits 37ebaf2 onwards). The current design is `docs/detailed-design.md` and `docs/high-level-design.md` (ADR-026, ADR-027). The per-athlete `raceEvents` paths, `raceEventOwner` and the coach's access below no longer hold, because the owner has one race (`race/{uid}`, ADR-027); the follower's callables still hold.

Work package WP-7: V-24 `RaceEventEditorView` and V-25 `RaceFollowerView` (PRD FR-011, HLD 10.6, ADR-010). Branch `wp/race-day`. Written for the lead to fold into the HLD and DLD. The design documents are not edited here.

## Built

| Piece | Where |
| --- | --- |
| V-24 athlete page: race list, create, editor, follower link, check-ins, comment moderation | `packages/race-day/src/views/RaceEventEditor/RaceEventEditorView.tsx` and `components/`, `hooks/` |
| V-25 follower page: shared race, check-ins, named comments, 30-second refresh | `packages/race-day/src/views/RaceFollower/RaceFollowerView.tsx` and `components/`, `hooks/` |
| Ports (`RaceEventPort`, `RaceFollowerPort`, `RaceDayPorts`, `RaceDayPublicPorts`) | `packages/race-day/src/ports.ts` |
| Provider and hooks (`RaceDayProvider`, `useRaceDayPorts`, `useRaceFollowerPort`) | `packages/race-day/src/RaceDayProvider.tsx` |
| In-memory ports and `demoRaceDay` | `packages/race-day/src/memory/` |
| Pure rules: deactivation text and status, follower comment form, check-in time and form, race form, list order | `packages/race-day/src/model/` |
| Firebase adapter: `createRaceDayPorts(deps)`, `createRaceDayPublicPorts(app)` | `packages/firebase/src/race-day/` (`events.ts`, `follower.ts`, `mapping.ts`, `errors.ts`, `index.ts`) |
| Routes | `apps/web/app/app/race-day/page.tsx` (reads `?e=`), `apps/web/app/race/page.tsx` (reads `?t=`, `SiteHeader`, public ports) |
| Stories | `Race Day/Views/RaceEventEditor/*` (8), `Race Day/Views/RaceFollower/*` (7) |

### Route parameters

- `/app/race-day/` lists the athlete's races.
- `/app/race-day/?e=new` creates a race. After a save the route replaces the address with `?e=<id>`.
- `/app/race-day/?e=<id>` edits one race.
- `/race/?t=<linkId>` is the follower page.

## Data read and written

| Path | Read by | Written by |
| --- | --- | --- |
| `raceEvents/{athleteId}` | athlete list (live). Each event node also carries its `checkIns`, which the adapter strips. | none (functions write the event) |
| `raceEvents/{athleteId}/{eventId}` | editor, one read (`getEvent`) | `saveRaceEvent`, `setCommenting` (functions) |
| `raceEvents/{athleteId}/{eventId}/checkIns` | check-in panel (live), and the list counts | athlete, direct: `push` then `set` of `{ id, time, note, place?, source: "manual" }` |
| `raceComments/{eventId}` | comment moderation (live), and the list counts | `hideComment` (function). Followers via `postRaceComment` |

Follower reads go only through `getRacePublic`. The follower page never reads the database.

## Callables used

| Callable | Caller | Input (from `contracts.ts`) | Notes |
| --- | --- | --- | --- |
| `saveRaceEvent` | athlete editor | `{ eventId?, name, date, coachNotes, shareFields, commentsEnabled, active }` | Always sends every field. `coachNotes` is `""` when blank. |
| `setCommenting` | moderation switch | `{ eventId, commentsEnabled }` | |
| `hideComment` | moderation | `{ eventId, commentId, status: "visible" \| "hidden" }` | |
| `getRacePublic` | follower page (every 30 s while visible, and after a post) | `{ linkId }` | Public. |
| `postRaceComment` | follower comment form | `{ linkId, authorName, text }` | Public. |

No contract change. `records.ts` gained one optional field (see Assumptions).

## Rules needed (`database.rules.json`, not written here)

1. `raceEvents/$athleteId`: `.read` for `auth.uid === $athleteId`, and for the coach of that athlete (through `athleteCoach/$athleteId`). No client writes to the event fields (functions only).
2. `raceEvents/$athleteId/$eventId/checkIns/$checkInId`: `.write` for `auth.uid === $athleteId` only. Validate: `time` is a number, `note` is a string of 1 to 280 characters, `place` is an optional string of at most 80, `source` equals `"manual"`, `position` is optional `{lat, lng}` numbers, and no other keys. `.read` for the athlete and their coach. Writing a check-in must not require writing the parent event node. Check that the rule for the event node does not block a child write.
3. `raceComments/$eventId`: **needs an owner index.** A rule cannot find the athlete for an event id without one. Add `raceEventOwner/{eventId}` = `athleteId`, written by `saveRaceEvent` (functions only). Then `.read` is allowed when `root.child('raceEventOwner/' + $eventId).val() === auth.uid`, or when the coach of that athlete is `auth.uid` (through `athleteCoach`). No client writes.
4. `raceLinks/*`, `private/*`: no client access, as now.

Tests for these belong in `packages/firebase/rules/` (roles: owner athlete, coach of the athlete, other coach, other athlete, anonymous).

## Assumptions

1. **Sharing defaults off.** A new race shares no coach notes and no check-ins. Comments and the link start on. The athlete opts in to each thing (PRD FR-011, "the athlete chooses").
2. **Coach notes.** The editor always sends `coachNotes`. Blank clears them. The in-memory port treats an omitted `coachNotes` as "keep" (the functions must do the same).
3. **Deactivation.** `deactivatesAt = raceDeactivationAt(date)` (start of the UTC day after the same date one month later). The editor shows "This link stops working on <day>." The day is the UTC date of that instant. Once the instant has passed, the words become "stopped working on". A link that is off and past its end shows "Ended".
4. **Check-in `place`.** `CheckIn` gained an optional `place` (for example "Mile 18"). `PublicRaceCheckIn` carries it through `projectPublicRace`. This is a change to `records.ts` and `records.test.ts` (one new test). Position text was in the brief and had no field, so the field was added.
5. **Check-in time.** The field is a `datetime-local` input, read in the runner's time zone. Blank means now. A time later than now by more than a minute is refused. A datetime that does not exist (30 February, or a skipped daylight-saving hour) is refused.
6. **One race at a time, newest first.** The list is sorted by race date, newest first. Ties go to the newest creation.
7. **Ended and not-found look the same to a follower.** `getRacePublic` answers not-found for an unknown link, an off link, and an ended one (HLD 10.6 step 6). The page says "This race page is no longer available" for all three, so the two stories show the same words.
8. **Follower refresh.** Reload every 30 seconds while the tab is visible. Pause while hidden. Reload at once when the tab becomes visible. A failed reload keeps the page on screen.
9. **Name and comment limits.** The client checks name 1 to 60 and text 1 to 1000 after trimming, the same as `isValidRaceComment`. The function checks the same limits again.
10. **Errors from the functions.** The adapter maps Firebase error codes to the follower's errors: `not-found`, `resource-exhausted` (rate limited), `failed-precondition` (comments off), `invalid-argument`, and anything else as `unavailable`. See Requested changes.
11. **Hidden comments.** The athlete sees hidden comments (greyed with a "Hidden" badge) and can show them again. Followers do not see them (`projectPublicRace`). Deleted comments are dropped in the adapter and in the in-memory port.
12. **Counts on the list.** Each row reads its own check-ins and comments live. That is fine for 0 to 10 followers (PRD OQ-12). It would not scale to many races.
13. **Moderation switch and form switch.** "Followers can comment" in the details form is saved with the form. "Accept new comments" in the moderation section calls `setCommenting` at once. Both show the same field, and the form follows the saved value.
14. **Hide uses a two-step button.** `ConfirmButton` with "Yes, hide it". The brief named ConfirmButton for destructive actions. There is no delete in the contract, so hiding is the only one.
15. **Demo dates are relative to today.** The marathon is 21 days out, and the ended race is 60 days back, so the demo does not age. The demo check-ins are timed before now, on a race that is still ahead. That is a demo artefact.
16. **Stories are untyped CSF.** See Requested changes.
17. **Public ports are built in the route.** `createRaceDayPublicPorts(firebaseApp())` is memoised in the route. It is built on the server during the static build as well, so the build needs the Firebase environment variables (the build already needs them).
18. **Race page copy.** "Comments are public and named" is stated on both the follower page and the form. No emoji, no exclamation marks.

## Requested changes

For the **lead** (HLD, DLD, wiring):

1. **Wiring, `apps/web/src/data/DataProviders.tsx`.** Inside `SessionProvider`, mount the athlete ports. Build them with `useMemo` before the early return, so a re-render does not rebuild them:
   ```tsx
   import { RaceDayProvider } from "@milesstill/race-day";
   import { createRaceDayPorts } from "@milesstill/firebase";
   // with the other hooks, before the early return:
   const racePorts = useMemo(() => (deps ? createRaceDayPorts(deps) : null), [deps]);
   // inside SessionProvider:
   <RaceDayProvider ports={racePorts ?? {}}>{children}</RaceDayProvider>
   ```
   Without this the athlete page throws "Mount RaceDayProvider with createRaceDayPorts(deps)". Only one `RaceDayProvider` is needed. The follower route mounts its own.
2. **Wiring, `packages/firebase/src/index.ts`.** One export line is added: `export { createRaceDayPorts, createRaceDayPublicPorts } from "./race-day";`.
3. **HLD 10.6 and ADR-010 describe HTTP paths**, `GET /api/race/{uuid}` and `POST /api/race/{uuid}/comments`. The contract uses callables `getRacePublic` and `postRaceComment`, and `apps/functions` implements those. Reconcile the HLD with the callables.
4. **HLD 9.1 check-in row.** The check-in record gained an optional `place` string. Add it, and note the check-in path is written by the athlete directly.
5. **views-plan.md.** Ports named there (`RaceRepository`, `RaceCommentAdmin`, `RaceFollowerGateway`) are `RaceEventPort` and `RaceFollowerPort` here, as the brief set them. Update the table, and mark V-24 and V-25 built.
6. **features.json.** FR-011 is built in the package, pending rules, functions and wiring.
7. **database.rules.json and `packages/firebase/rules/` (rules agent).** The rules in "Rules needed" above, including the `raceEventOwner` index.

For the **functions agent** (`apps/functions/src/callables/raceDay.ts`):

1. `saveRaceEvent`: keep the coach notes when the field is omitted, clear them when it is `""`. Set `deactivatesAt = raceDeactivationAt(date)` on create, and again on every update that changes the date. Create with `active: true` and `commentsEnabled: true` unless told otherwise. Write `raceEventOwner/{eventId}`.
2. `getRacePublic`: answer `not-found` for an unknown link, an inactive link, and an ended link. Return only `projectPublicRace` output (it now includes `place`).
3. `postRaceComment`: answer `not-found` when the link is not live, `failed-precondition` when comments are off, `invalid-argument` for a bad name or text, and `resource-exhausted` when rate limited. This matches `followerErrorFrom`. The rate limit is still missing (api notes A16, RISK-008).
4. `hideComment`: sets `status` only.

For **packages/race-day** itself, done here, but noted:

1. `records.ts`: `CheckIn.place?: string`, `CheckInInput`, and `PublicRaceCheckIn.place`. The functions compile against them.
2. **Stories need `@storybook/react-vite`.** `packages/race-day` does not depend on it, so its stories are written as untyped CSF. Core's stories are typed with `satisfies Meta<typeof X>`. If the lead approves adding `@storybook/react-vite` as a devDependency to race-day (the same version as core), the stories can be typed. I did not add it, because this brief says not to add dependencies.

## Verification

Run in the worktree:

| Command | Result |
| --- | --- |
| `pnpm --filter @milesstill/race-day typecheck` | pass |
| `pnpm --filter @milesstill/race-day test` | 70 tests in 8 files pass |
| `pnpm typecheck` | pass (12 tasks) |
| `pnpm -r test` | all packages pass; race-day 70, firebase 39 |
| `node scripts/check-boundaries.mjs` | pass (9 packages) |
| `pnpm --filter @milesstill/storybook build-storybook` | pass. Titles confirmed in `apps/storybook/storybook-static/index.json`: `Race Day/Views/RaceEventEditor` (List Empty, List With Events, List Loading, List Error, Editor New, Editor Saved With Link, Ended Event, Moderation With Hidden Comments) and `Race Day/Views/RaceFollower` (Loading, Live Race, Comments Off, Not Found, Ended, Rate Limited, Posting Comment) |

Not run: `next build` and `pnpm build:hosting` (the lead runs them). `pnpm test:rules` (no rules changed here). A visual check in a browser was not possible: headless Chrome did not return on this machine, and no DOM test library is installed. A server-render smoke test (a temporary file, removed afterwards) rendered the list, a new-race editor and the follower page to their first frame without error. The interactive behavior (forms, polling, the two-step hide, the play functions in the follower stories) is untested in a browser.

## Wiring

```text
apps/web/src/data/DataProviders.tsx   <RaceDayProvider ports={racePorts}> inside SessionProvider, racePorts = useMemo(() => createRaceDayPorts(deps), [deps])
packages/firebase/src/index.ts         export { createRaceDayPorts, createRaceDayPublicPorts } from "./race-day";
apps/web/src/navigation/routes.ts      no change needed (race-day query "e", race query "t")
```

_Folded into `docs/high-level-design.md` (v0.13) and `docs/detailed-design.md` (v0.4) on 2026-12-20._
