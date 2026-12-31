# @milesstill/messaging

The notifications for the owner: the bell, its rules, and the port that reads and marks them. Conversations and comments are not in the product. The only notice is an import notice, which the Garmin import writes in `apps/functions`.

## Owns

The notification record, the kinds of notice (`import` only), the bell's rules (what is shown, the unread count, the newest first), and the port that reads a notification and marks it read or dismissed.

## Requirements

Notices for imported runs (OQ-07). Conversations and run comments are not in the product.

## Routes

None of its own. The bell is in the signed-in shell (`apps/web/src/views/Shell`). The route registry is `apps/web/src/navigation/routes.ts`.

## Records and contracts

- `src/model/records.ts`: `NOTIFICATION_KINDS` (only `import`), the `AppNotification` record (title, optional body and link, created, read and dismissed times), `isUnread` and `isDismissed`. Tested in `src/model/records.test.ts`.
- `src/model/notifications.ts`: the bell's rules. The notices the owner has not dismissed, the unread count, the newest first, and the list of up to twenty.
- No contract: functions write the notices. The owner's reads and marks are direct database writes under the rules.

## Status

Built: the record, the bell's rules, the port with its in-memory implementation and demo data, `NotificationsView`, and the Firebase adapter in `packages/firebase/src/messaging/`. The notice text and its write are in `apps/functions/src/notifications/`. Notes: `docs/development/notes/messaging.md`.

## Structure

```text
src/
  index.ts                      The public API. Export only what other packages or the app need.
  model/                        records.ts (the notice and its kinds) and notifications.ts (the bell's rules). Pure. No React, no I/O, no Firebase.
  ports.ts                      NotificationPort and MessagingPorts. `packages/firebase` implements them.
  MessagingProvider.tsx         Provides the port to the views.
  hooks/useLive.ts              A live subscription with loading and error states.
  memory/                       createMemoryMessagingPorts and demoMessaging, for tests, Storybook and demo mode.
  storybook/StoryHarness.tsx    The story wrapper: the session, the media provider and the messaging port.
  views/Notifications/          NotificationsView, the bell's menu.
```

Views take links and callbacks as props. They read data through a port from React context, so they run with the in-memory implementation in Storybook and with the Firebase one in the app. They do not import `next/link` or `firebase`.

## May depend on

`shared`, `identity`, `media` and `core`. It must not import `firebase`, `next`, or `@milesstill/firebase`. `pnpm check:boundaries` enforces this.

## Commands

```bash
pnpm test         # unit tests in src/
pnpm typecheck
```

Design references: `docs/prd.md` OQ-07 (in-app notifications); `docs/development/notes/messaging.md`.

How to build a feature here: `docs/development/feature-guide.md`.
