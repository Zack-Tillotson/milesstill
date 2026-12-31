# Notes: messaging (V-20, V-21, V-22)

> Removed in the single-owner refactor (commit 37ebaf2, ADR-026): conversations and run comments are gone. What replaced it: the owner's diary (`/app/diary/`), and the race link for followers (`/race/?t=`), where followers comment on the race. The notifications bell (V-22) stays and shows only import notices (6b62cb2).

Branch `wp/messaging`. The lead folds these into `docs/high-level-design.md` (sections 9.1 and 10.5) and `docs/detailed-design.md`. This file is not a design document.

## Built

| View | File | Route or use | Story title |
| --- | --- | --- | --- |
| V-20 `ConversationView` | `packages/messaging/src/views/Conversation/ConversationView.tsx` | `/app/messages/` (athlete, `apps/web/app/app/messages/page.tsx`). The coach's side composes it with `athleteId` and `viewerRole="coach"` (C-01) | `Messaging/Views/Conversation` |
| V-21 `CommentThreadView` | `packages/messaging/src/views/CommentThread/CommentThreadView.tsx` | Inside C-02 (log page) and C-01 (athlete page), with `athleteId`, `logId`, `viewerName` | `Messaging/Views/CommentThread` |
| V-22 `NotificationsView` | `packages/messaging/src/views/Notifications/NotificationsView.tsx` | The shell header bell (`hrefFor`, `renderLink` from the app) | `Messaging/Views/Notifications` |
| Composer (shared by V-20 and V-21) | `packages/messaging/src/components/MessageComposer/MessageComposer.tsx` | none | `Messaging/Components/MessageComposer` |

Stories (23 in total, all indexed in `apps/storybook/storybook-static/index.json`):

- `Messaging/Views/Conversation`: Default, Empty, No Coach, Long Conversation, Sending, Send Error, Loading, Read Error, Coach View, Coach View Without Coach.
- `Messaging/Views/CommentThread`: Default, No Comments, Loading, Read Error.
- `Messaging/Views/Notifications`: Unread, Empty, Loading, Read Error.
- `Messaging/Components/MessageComposer`: Default, Sending, Near Limit, Over Limit, Comment.

Package pieces: `ports.ts` (`MessagingPorts`), `MessagingProvider.tsx` (`MessagingProvider`, `useMessagingPorts`), `memory/createMemoryMessagingPorts.ts`, `memory/demo.ts` (`demoMessaging`, a Sam Rivera and Alex Chen conversation of 12 messages over 3 days, three comments on one run, three notifications), `model/` (pure rules), `storybook/StoryHarness.tsx` (stories only).

Firebase: `packages/firebase/src/messaging/index.ts` (`createMessagingPorts(deps: DataDeps): MessagingPorts`, and `messagingPortsOver(store, uid)` used by the tests), `packages/firebase/src/messaging/store.ts` (the few database calls, behind a small interface so the tests use a fake).

## Data read and written

Paths from `packages/firebase/src/paths.ts`. No functions are called: sending, commenting and marking read are direct writes (D-076).

| Path | Read by | Written by | How |
| --- | --- | --- | --- |
| `athleteCoach/{athleteId}` | athlete, coach (for `getCoachId` and for the coach id on send) | nobody here | read |
| `conversations/{athleteId}/messages` | the two participants, live, last 200 | the two participants | `send`: a new key under the path |
| `conversations/{athleteId}/meta` | participants | participants | `send`: in the **same** multi-path `update` as the message: `{ athleteId, coachId, lastMessageAt, lastMessageBy }` |
| `comments/{athleteId}/{logId}` | participants, live | participants | `add`: a new key, `{ id, authorId, authorDisplayName, text, createdAt }` |
| `notifications/{uid}` | the owner, live | functions create them (not built). The owner sets `readAt` and `dismissedAt`, once each | `markRead`: one update to `.../readAt`. `dismiss`: one update to `.../dismissedAt`, with `readAt` too when it was unread |

Every write is one `update()` on the database root. A message and its meta therefore change together, or not at all.

## Rules needed (for the rules agent: `database.rules.json` and `packages/firebase/rules/`)

Nothing here is in `database.rules.json` yet. I did not change the rules. The adapter depends on these, and the tests should cover each role (owner, coach of the athlete, other coach, other athlete, anonymous).

1. **`conversations/{athleteId}`**. Participants are `auth.uid === $athleteId` or `auth.uid === root.child('athleteCoach/' + $athleteId).val()`.
   - `meta`: read and write for participants. Validate `athleteId === $athleteId`, `coachId === root.child('athleteCoach/'+$athleteId).val()`, `lastMessageBy === auth.uid`, `lastMessageAt` a number. Require all four children.
   - `messages/{messageId}`: read for participants. Create only (`!data.exists()`), for participants. Validate `senderId === auth.uid`, `text` a string of 1 to 4000 characters, `sentAt` a number, `id === $messageId`. No updates or deletes. `$other` validates false.
2. **`comments/{athleteId}/{logId}/{commentId}`**. Read for the athlete and their coach. Create only, for the same two, with `authorId === auth.uid`. Validate `authorDisplayName` 1 to 100 characters, `text` 1 to 2000 characters, `createdAt` a number, `id === $commentId`. No edits or deletes. `$other` validates false.
3. **`notifications/{uid}`**. `.read` for `auth.uid === $uid`. No client write at the notification level: functions create notifications. Under `notifications/{uid}/{notificationId}/readAt`, `.write` for `auth.uid === $uid` when `data.exists()` and `readAt` does not yet exist, and `.validate` `newData.isNumber()`. Under `dismissedAt`, the same owner write, `.validate` `newData.isNumber()` and only once `readAt` is set. Nothing else is writable by the owner. The owner cannot delete a notification: dismissing hides it from the bell and keeps the record.
4. **`athleteCoach/{athleteId}`**. The athlete and their coach must be able to read it (the rules above use it). Confirm with the rules agent; the api notes say this is already the intent.

Tests to add in `packages/firebase/rules/messaging.rules.test.ts`: send by the athlete and by the coach succeeds; send by another coach or another athlete fails; a message with `senderId` of someone else fails; a 4001-character message fails; a comment with another `authorId` fails; a notification `title` edit fails; `readAt` set by the owner succeeds; by another user fails; anonymous reads fail everywhere.

Note: the rules cannot check that a log exists or that text is trimmed. Both are left to the client (see assumptions).

## Functions

None are called. Functions this package will need from others:

- A notification function (HLD 10.5, OQ-07) writes `notifications/{uid}/{id}` with `{ id, kind, title, body?, link?, createdAt }` and no `readAt`. `kind` is one of `message`, `comment`, `plan`, `import`. `link` is a route in the registry (for example `/app/messages/` for the athlete, `/app/coach/athlete/?a={athleteId}` for the coach, and `/app/log/?w={id}` for a run).

## Assumptions

1. **Sender and author are the signed-in user, set by the adapter or the memory seed.** `send({ athleteId, text })` and `add({ athleteId, logId, text, authorDisplayName })` take no sender id, so a view cannot write as someone else. The adapter uses `deps.uid`. The memory ports use `currentUserId` from the seed.
2. **The coach id is read at send time.** `send` reads `athleteCoach/{athleteId}` and writes the full meta with it. An athlete with no coach gets an error before any write.
3. **Text is trimmed, then checked.** The stored text is trimmed, and the limits (4000 messages, 2000 comments) count the trimmed length. Rules cannot trim, so they check only length and non-empty.
4. **Times are client clock time** (`Date.now()`), not server timestamps, because the records are numbers. The rules should bound the drift (for example within a few minutes of `now`). If the lead wants server timestamps, the records change; I did not change them.
5. **Message list: the newest 200, no paging** in the MVP. The view subscribes with `limitToLast(200)`. Older messages are not shown.
6. **Enter sends on a keyboard, not on a touch-only device.** Shift+Enter is a new line everywhere. On a touch-only device (`pointer: coarse`), Enter makes a new line and the Send button sends. This follows "Enter sends" on desktop and the phone-first rule.
7. **No coach.** An athlete with no `athleteCoach` entry sees an EmptyState: "No coach yet" and the explanation that messaging starts when a coach invites them. A coach who opens such an athlete sees a shorter version. The coach's composer and list are not shown in that case.
8. **Notifications are marked read per item, on selection.** Opening the bell does not mark anything read. Selecting an unread item sets its `readAt` and follows the link. A failed mark leaves the item unread, and the link still works. The bell lists the newest 20 that are not dismissed. An item can be dismissed (its × button), which sets `dismissedAt`, and "Clear all" dismisses every item at once. Dismissing an unread item also sets its `readAt`, so the badge clears. The count is unread items that are not dismissed.
9. **Notification and comment shape in the UI.** The bell shows `title` and `body`. Comments show `authorDisplayName`, and the adapter trims that name and caps it at 100 characters. The comment view takes the viewer's name as a prop (`viewerName`), because the session has only `uid` and `roles`.
10. **Comments are not edited or deleted** in the MVP. There is no moderation for log comments.
11. **Day headings** are "Today", "Yesterday", then "Mon 14 Dec". Times are 24-hour, local. The headings are English in every locale.
12. **A message from an athlete to a coach and back** uses the same path. The coach's side is the same view with `viewerRole="coach"`.
13. **Loading, error and empty states** exist for each view. A failed send keeps the draft and shows an error with "Send again". A failed comment does the same.
14. **Demo ids** are `demo-sam` (coach), `demo-alex` (athlete), and `demo-log-long-run`. They are not real uids.
15. **Route file** `apps/web/app/app/messages/page.tsx` is a client page (`"use client"`), like the other pages that use a session. The shell renders its children only when signed in, so the session exists when the view renders.
16. **Tests.** The pure logic (text limits, day grouping and headings, unread count, bell order, conversation records) is in `src/model/messaging.test.ts`. The memory ports are in `src/memory/createMemoryMessagingPorts.test.ts`. The adapter is in `packages/firebase/src/messaging/messaging.test.ts`, with a fake store that keeps values by path, records each write, and delivers live changes.

## Model changes

No changes to `records.ts` or `contracts.ts`. New files only: `model/text.ts`, `model/days.ts`, `model/conversation.ts`, `model/notifications.ts`, `model/index.ts`. `src/index.ts` was a stub and is now the public API.

## Requested changes (for the lead)

1. **`packages/firebase/src/index.ts`**: add `export { createMessagingPorts } from "./messaging";`. I did not add it, because the brief names only `package.json` and `check-boundaries.mjs` as outside changes. Without it, `DataProviders` cannot import the adapter from `@milesstill/firebase`.
2. **`apps/web/src/data/DataProviders.tsx`**: mount the provider inside the session, one line:
   `<MessagingProvider ports={createMessagingPorts(deps)}>` (import `MessagingProvider` from `@milesstill/messaging`, `createMessagingPorts` from `@milesstill/firebase`). Until this is mounted, `/app/messages/` and the bell throw "useMessagingPorts must be used inside MessagingProvider".
3. **`database.rules.json` and `packages/firebase/rules/messaging.rules.test.ts`**: the rules in the section above (the rules agent).
4. **`@storybook/react-vite` as a dev dependency of `packages/messaging`** (the same `^11.0.7` as `packages/core`, already in the lockfile). The stories import its types, and this package cannot resolve them, so `packages/messaging/tsconfig.json` excludes `src/**/*.stories.tsx` from `tsc`. The stories still build (type-only imports are erased) and are indexed. I did not add it, because the brief forbids new dependencies. If the lead agrees, add it and remove the `exclude` line.
5. **Composition (C-01 and C-02)**: the coach's athlete page uses `<ConversationView athleteId={a} viewerRole="coach" otherPartyName={name} />`. The log page uses `<CommentThreadView athleteId logId viewerName={userDisplayName} />`. The session has no display name, so the page needs it from `useAuth().user?.displayName`.
6. **Shell header (ShellView)**: `<NotificationsView hrefFor={(n) => n.link} renderLink={({href, children}) => <Link href={href}>{children}</Link>} />`. The bell needs `useMessagingPorts`, so it sits inside `MessagingProvider`.
7. **HLD and DLD**: section 9.1 lists `conversations/{convId}` and `comments/{clientId}/{logId}`. The data model uses `conversations/{athleteId}` and `comments/{athleteId}/{logId}` (the api notes), because the athlete id is the conversation key. Please align the table. Section 10.5 needs the athlete-side route and the fact that the notification writer is a function (not yet built). The `messaging` entry in `docs/features.json` for FR-007, FR-008 and OQ-07 should move to in progress or built.
8. **`scripts/check-boundaries.mjs`**: `firebase` now lists `messaging`, and `packages/firebase/package.json` depends on `@milesstill/messaging`. The lockfile has one new importer line, from `pnpm install`.

## Verification

- `pnpm --filter @milesstill/messaging typecheck` and `pnpm typecheck` (all packages): pass.
- `pnpm -r test`: all packages pass. Messaging: 45 tests in 3 files. Firebase: 42 tests in 7 files, including 16 new in `messaging.test.ts`.
- `pnpm test:rules`: 15 passed (existing rules; none changed).
- `node scripts/check-boundaries.mjs`: "Package boundaries OK (9 packages)."
- `pnpm --filter @milesstill/storybook build-storybook`: succeeds. Only the `"use client"` bundling notices that core also produces.
- `pnpm --filter @milesstill/web typecheck`: pass. `next build` was not run.

## Wiring

DataProviders: `<MessagingProvider ports={createMessagingPorts(deps)}>` inside `SessionProvider`, with `createMessagingPorts` exported from `packages/firebase/src/index.ts` (request 1).

_Folded into `docs/high-level-design.md` (v0.13) and `docs/detailed-design.md` (v0.4) on 2026-12-20._
