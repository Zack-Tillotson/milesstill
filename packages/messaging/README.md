# @milesstill/messaging

Conversation between an athlete and their coach, comments on logs, and the rules for in-app notifications.

## Owns

Conversations and messages, comments on logs, and which events notify whom.

## Requirements

Coach-athlete communication (FR-007), the athlete's side of messages (FR-008).

## Routes

`/app/messages/`. The coach's conversation view is composed on the client detail page in the app. The route registry is `apps/web/src/navigation/routes.ts`; the pages are one-line files in `apps/web/app/`.

## Records and contracts

- `src/model/records.ts`: the conversation, message, log comment, and notification records, and the text and participant rules. Tested in `src/model/records.test.ts`.
- No contract: messages, comments, and reads are direct database writes under the rules (D-076).

## Status

Built: the conversation (`ConversationView`), comments on a run (`CommentThreadView`), and the notification bell (`NotificationsView`), with their ports, the in-memory implementation and demo data, and the Firebase adapter in `packages/firebase/src/messaging/`. Notes and the rules they need: `docs/development/notes/messaging.md`.

## Structure

```text
src/
  index.ts                      The public API. Export only what other packages or the app need.
  model/                        Types, text limits, day grouping, unread counts. No React, no I/O, no Firebase.
  ports.ts                      Interfaces the package needs implemented. `packages/firebase` implements them.
  memory/                       In-memory ports and demo data, for tests and stories.
  MessagingProvider.tsx         Provides the ports to the views.
  components/MessageComposer/   The shared composer (conversation and comments).
  views/<Name>/<Name>View.tsx   View components. Each view folder holds its components/ and hooks/.
```

Views take links and callbacks as props. They read data through a port from React context, so they run with the in-memory implementation in Storybook and with the Firebase one in the app. They do not import `next/link` or `firebase`.

## May depend on

`shared`, `identity`, `coaching` and `core`. It must not import `firebase`, `next`, or `@milesstill/firebase`. `pnpm check:boundaries` enforces this.

## Commands

```bash
pnpm test         # unit tests in src/
pnpm typecheck
```

Design references: High-level design sections 9.1 (`conversations`, `comments`) and 10.5 (coach messages an athlete).

How to build a feature here: `docs/development/feature-guide.md`.
