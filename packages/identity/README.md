# @milesstill/identity

The owner in the app: the signed-in session, the owner's preferences and distance unit, the agent keys (personal keys for AI agents), and the sign-in, account and private-site views. The site has one owner. The owner claim is read by `packages/firebase` and by the app, and this package holds no roles, approvals or suspension.

## Structure

```text
src/
  index.ts              The public API.
  contracts.ts          The agent key callables: createAgentKey, listAgentKeys and revokeAgentKey.
  session.tsx           SessionProvider, useSession and useOptionalSession: the signed-in uid, for the views. Public pages have no session.
  ports.ts              IdentityPorts: profiles, preferences and agent keys. What the views read and write.
  IdentityProvider.tsx  IdentityProvider and useIdentityPorts.
  UnitsProvider.tsx     The distance unit the owner chose: UnitsProvider, StaticUnitsProvider and useUnits.
  memory/               createMemoryIdentityPorts(seed) and demoIdentity, for Storybook, tests and demo mode.
  model/                agentKeys.ts (the scopes, the lifetimes and the key status), preferences.ts (the saved preferences), format.ts (dates as people read them). Pure.
  hooks/                useLoad and useSubscription, for the views' loading, error and live lists.
  views/<Name>/         SignIn (SignInView), Account (AccountView, with the agent access panel) and PrivateSite (PrivateSiteView).
```

The Firebase implementation of the ports is in `packages/firebase/src/identity/`.

## Records and contracts

- `src/model/agentKeys.ts`: the twelve scopes, each with its label and whether it writes. The key lifetimes (30, 90 or 365 days, 90 by default), the name limit, the limit on keys per account, and `agentKeyStatus`. Pure: the functions and the Account view both use it.
- `src/model/preferences.ts`: `UserPreferences` (the distance unit) and `parsePreferences`. Tested in `src/model/preferences.test.ts`.
- `src/contracts.ts`: `createAgentKey`, `listAgentKeys` and `revokeAgentKey`. All three are owner only. The secret is in the output of `createAgentKey` once, and nowhere else.

## Views and ports

| View | Route | Ports and callables |
| --- | --- | --- |
| `SignInView` | `/sign-in/` | None. Takes `status`, `error`, `onSignIn` and `onSignedIn` as props. |
| `AccountView` | `/app/account/` | `profiles.get`, the distance unit, and the agent keys panel (`agentKeys.list`, `create` and `revoke`). Sign out is a prop. |
| `PrivateSiteView` | Shown by the signed-in shell to any account that is not the owner | None. Takes `onSignOut`. |

## Status

Built: the session, the ports with an in-memory implementation, the units, the agent keys and their panel, and the three views. Their stories are under `Identity/Views/`. The Firebase adapter is in `packages/firebase/src/identity/`. Notes for the lead are in `docs/development/notes/identity.md`.

## Rules for this package

- The site has one owner. This package never grants the owner claim. The database rules and the functions check it.
- The session carries the uid. Whether the account is the owner is decided in the app's shell, which shows `PrivateSiteView` to every other account.
- The auth session is supplied by the app. This package states what it needs and does not import Firebase.
- Views take props or read ports and the session. They never read the app's auth state.

## May depend on

`shared` and `core`. It must not import `firebase`, `next`, or `@milesstill/firebase`. `pnpm check:boundaries` enforces this.

## Commands

```bash
pnpm test         # unit tests in src/
pnpm typecheck
```

Design references: `docs/high-level-design.md` section 8 (authorization), ADR-026 (owner-only access), D-124 (agent keys), D-120 (preferences); `docs/detailed-design.md` section 3 (auth states).
