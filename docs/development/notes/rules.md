# Notes: database rules

> This document describes the build before the single-owner refactor (commits 37ebaf2 onwards). The current design is `docs/detailed-design.md` and `docs/high-level-design.md` (ADR-026, ADR-027). The role and status claims, the rules that check them, and the rules for relationships, invitations, messages, plan drafts and `raceEvents` below no longer hold; the owner claim (`auth.token.owner`) replaces them.

Working notes from the rules work package (branch `wp/rules`). The source is `database.rules.json`; the tests are in `packages/firebase/rules/`. Where this file and `api.md` disagree, the deviations below are the ones taken on purpose.

## Claim shape (the functions must match this)

Custom claims, set by the functions with the Admin SDK, in the same step as the database write that grants or removes the role or status (api.md A7):

- `roles`: a map. Each role the account holds is a key set to `true`. Example for the owner, who holds coach and athlete: `{ "roles": { "coach": true, "athlete": true }, "status": "active" }`. A role not held is absent (not `false`). Keys: `admin`, `coach`, `athlete`.
- `status`: a string, `"active"`, `"suspended"`, or `"pending"`. A user with no status claim is refused every role-gated read and write.

The rules check `auth.token.roles.<role> === true` and `auth.token.status === 'active'`. They never read `users/{uid}/roles` or `users/{uid}/status` to decide access. The database copies stay as they are in api.md: `users/{uid}/roles` is an array of role strings for the UI, and `users/{uid}/status` is a string.

Consequences for the functions:

- `decideApplication` (approve): set `roles.coach = true` and `status = "active"` in the claims, and write the same to the database.
- `acceptInvitation`: set `roles.athlete = true` in the claims when the account gains the athlete role. The athlete writes logs, messages, and check-ins only after the claim is set.
- `setRoles`, `setStatus`, `grant-role`: write the map shape above, never an array.
- `raceEventOwner/{eventId}` (see additions): written by `saveRaceEvent` when the event is created. It holds the athlete id as a string.

## Roles and status used by the rules

| Helper in the rules | Meaning |
| --- | --- |
| `ACTIVE` | signed in and `status === 'active'` |
| `COACH` | `ACTIVE` and `roles.coach === true` |
| `ATHLETE` | `ACTIVE` and `roles.athlete === true` |
| `ADMIN` | `ACTIVE` and `roles.admin === true` |
| coach of athlete | `COACH` and `relationships/{auth.uid}/{athleteId}/status === 'active'` |

A `relationships` record that is `ended` never grants access.

## Every path and its rule

Read and write columns follow api.md. "Functions" means `.write: false`, because the Admin SDK bypasses rules.

| Path | Rule |
| --- | --- |
| `/` | default `.read: false`, `.write: false` |
| `users` | read: `ADMIN` (added, see deviations) |
| `users/{uid}` | read: owner (signed in, no status needed), or `ADMIN`. Write: none at this level |
| `users/{uid}/profile` | unchanged from the original rules: write by owner when the record exists, the three required fields, field limits, `createdAt` fixed |
| `users/{uid}/preferences` | read: owner or `ADMIN`. Write: owner, when not suspended, `units` is `mi` or `km`, no other field (D-120) |
| `users/{uid}/roles`, `users/{uid}/status` | read: owner or `ADMIN`. Write: functions only |
| `applications/{uid}` | read: owner (no status needed, so a pending applicant can read it). Write: functions only |
| `applications` | read: `ADMIN` (added) |
| `coachProfiles/{coachId}` | read: anyone, signed in or not (deviation). Write: `COACH`, own id, valid shape: `coachId` equals the key, `displayName` 1 to 100, `bio` up to 2000, `photoURL` up to 2048, `qualifications` up to 200 each, `offerings` as fixed shape (`id`, `name`, `description`, `priceText`), `updatedAt` a number. No unknown fields |
| `invitations` | read: `COACH` with an index query `orderByChild('coachId')` and `equalTo(auth.uid)`. Write: functions only |
| `invitations/{invitationId}` | read: `COACH` and `coachId === auth.uid`. Write: functions only |
| `relationships/{coachId}` | read: `COACH` and `auth.uid === coachId` |
| `relationships/{coachId}/{athleteId}` | read: the coach (above) or `athleteId === auth.uid` with `ACTIVE`. Write: functions only |
| `athleteCoach/{athleteId}` | read: the athlete, or `COACH` whose uid is the stored coach id. Write: functions only |
| `coachDashboards/{coachId}` | read: `COACH` and `coachId === auth.uid`. Write: functions only |
| `plans/{athleteId}` | read: the athlete, or the coach of the athlete. Write: functions only |
| `workouts/{athleteId}` | read: the athlete, or the coach of the athlete. Write: functions only |
| `planDrafts/{coachId}` | read: `COACH` and `coachId === auth.uid`. Write: functions only (see deviations) |
| `logs/{athleteId}` | read: the athlete, or the coach of the athlete |
| `logs/{athleteId}/{date}` | `date` matches `YYYY-MM-DD` |
| `logs/{athleteId}/{date}/{logId}` | write: the athlete (`ATHLETE`) on a manual log (create, edit, delete), or on an edit of a Garmin log that keeps `source` and `original` (no delete). Validate: `id` and `date` equal the path, `athleteId` equals the path, `source` manual or garmin and fixed, distance 0 to 1,000,000 m, duration 1 to 1,000,000 s, zone 1 to 5 (absent when none), feeling 1 to 10 (absent when none), comment up to 2000, `matchedBy` auto or athlete. A manual log has no `original` or `externalId`. A Garmin log has both. `original` values are fixed after import |
| `conversations/{athleteId}` | read: the two participants. A participant is the athlete (`ATHLETE`, own id) or the coach of the athlete |
| `conversations/{athleteId}/meta` | write: a participant (the athlete needs an active coach relationship). `coachId` equals the stored coach, `lastMessageBy` equals the writer |
| `conversations/{athleteId}/messages/{messageId}` | create only: a participant writes, `senderId` equals the writer, text 1 to 4000 characters and not only spaces, `id` equals the key. Sent messages cannot change or be removed |
| `comments/{athleteId}/{logId}` | read: the two participants |
| `comments/{athleteId}/{logId}/{commentId}` | create only: a participant writes, `authorId` equals the writer, `authorDisplayName` up to 100, and text 1 to 2000 characters and not only spaces, or photos, or both. Photos: a map of slots `0` to `3`, each `{ id, path, contentType, bytes, width, height, alt? }`, the path `photos/{the writer}/{id}`, JPEG, PNG or WebP, 5 MB at most (D-117) |
| `reflections/{athleteId}/{date}` | read: the athlete, or the coach with an active relationship. Write: the athlete. A feeling 1 to 10, a comment 1 to 2000, or photos (same shape as comments): at least one |
| `injuries/{athleteId}/{injuryId}` | read: the athlete, or the coach with an active relationship. Write: the athlete, never a delete. Title 1 to 80, severity `noticed`, `managing` or `needs-attention`, status `open` or `healed` (a healed injury is final, and needs `healedAt`), start day a date, trend `better`, `same` or `worse`. The start day and creation time are fixed |
| `injuryUpdates/{athleteId}/{injuryId}/{updateId}` | read: as injuries. Write: the athlete, create only. Kind `reported` (only when the injury is new), `update` or `healed` (only while it is open), severity, note 1 to 2000, photos (same shape as comments) |
| `notifications/{uid}` | read: the owner (`ACTIVE`) |
| `notifications/{uid}/{notificationId}` | write: the owner, only to set `readAt` once. Every other field is unchanged. Functions create notifications and delete them |
| `garminStatus/{athleteId}` | read: the athlete, or the coach of the athlete (read-only). Write: functions only |
| `private/garmin/**` | no read and no write (default) |
| `private/agentKeys/**`, `private/agentKeyIndex/**` | no read and no write (default). The agent key functions write them with the Admin SDK (D-124). |
| `auditLog/**`, `idempotency/**`, `rateLimits/**` | no read and no write (default). The agent API writes them (D-124, D-125). |
| `raceEvents/{athleteId}` | read: the athlete, or the coach of the athlete |
| `raceEvents/{athleteId}/{eventId}` | write: functions only (`saveRaceEvent`, `setCommenting`) |
| `raceEvents/{athleteId}/{eventId}/checkIns/{checkInId}` | write: the athlete, when the event exists under their id. Validate: `id` equals the key, `time` a number, `note` up to 280, `place` text of up to 80 characters, `source` is `manual`, `position` lat -90 to 90 and lng -180 to 180 when present. Read: as the event (the athlete and the coach of the athlete) |
| `raceEventOwner/{eventId}` | read: the athlete named in it (`ACTIVE`). Write: functions only (addition, see below) |
| `raceComments/{eventId}` | read: the athlete of the event, or the coach of that athlete with an active relationship. The athlete id comes from `raceEventOwner`. Write: functions only |
| `raceLinks/**` | no read and no write (default) |

## Additions beyond api.md

1. **`raceEventOwner/{eventId}`** (functions write, athlete reads). The rules cannot find the athlete of an event from its id without it, and `raceComments` needs that. Its value is the athlete id string. `saveRaceEvent` writes it when the event is created. Added to api.md's table.
2. **Admin reads of `users` and `applications`** (`ADMIN`). The admin lists users and applications. Admins never write these paths.
3. **`athleteCoach` read for the coach** is by checking the stored coach id against `auth.uid`, so a coach can read only the athlete's coach id where they are that coach.
4. **Message and comment immutability.** Messages and comments can be created but not changed or deleted from the client. The brief said "validate length and shape", and this goes one step further, because a sent message is a record.
5. **Deleting a manual log** is allowed for the athlete. Garmin logs cannot be deleted from the client.
6. **`comments/.../authorDisplayName`** is limited to 100 characters. The record has no limit in api.md; 100 matches the display-name limit in the profile rule.

## Deviations from the brief and HLD 9.1

1. **`coachProfiles/{coachId}` is readable by anyone, including signed-out visitors.** HLD 9.1 says "anyone signed in". The coach profile page `/coaches/?c=` is a public direct-link page, so `.read: true` on that path. It holds public fields only.
2. **`users` and `applications` are readable by an active admin.** HLD 9.1 says owner and admin for `applications`, and for `users` the owner and coach. The admin needs the list (see addition 2). A coach reads nobody's `users` record.
3. **`planDrafts/{coachId}` is written by functions, not by the coach.** The brief said "coach only (read and write)". api.md's "Written by" column says functions (`savePlan`), and the brief says to match that column exactly. The coach reads their own drafts. `savePlan` writes them. If the functions agent needs client writes, the rule is one line to change, but api.md would have to change first.
4. **`users/{uid}/profile` keeps the original rule exactly**, as the brief asked. That rule does not check `status`, so a suspended owner can still write their own profile. The brief's rule that a suspended account is refused any write conflicts with it. Left as asked. The fix is one clause (`auth.token.status === 'active'`), with the existing profile tests updated to set that claim. **Open for the lead.**
5. **The owner reads their own `users/{uid}/roles` and `status` while suspended.** A suspended user needs to see why they cannot use the app. The owner read has no status check.
6. **The applicant reads their own application while pending.** Same reason.
7. **Whitespace check.** The database rules regex does not support `\s`, so a message or comment of only spaces is refused, and tabs or newlines alone are accepted. The record helper trims. The rule refuses spaces only.
8. **Zone and feeling are absent, not `null`.** An RTDB write of `null` removes the field, so "zone 1..5 or null" means the field is left out.

## Open items for the lead

- `decideApplication` and `setStatus`: api.md A8 says a rejected applicant keeps `status: active`. The rules follow that.
- Deviation 4 (suspended owner can still write their profile) needs a decision.
- `users/{uid}` under `ADMIN` is a read of the whole record, including `profile.email`. That matches the admin role's purpose. Confirm it is acceptable.


## Lead change after merge

`users/{uid}/profile` writes are now refused for a suspended owner (`auth.token.status !== 'suspended'`), as the brief requires. A test covers it. First sign-in still works, because a new account has no status claim yet.

_Folded into `docs/high-level-design.md` (v0.13) and `docs/detailed-design.md` (v0.4) on 2026-12-20._
