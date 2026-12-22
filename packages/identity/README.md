# @milesstill/identity

Who a person is and what they may do. Roles, the policy that says which role opens which area, coach applications and their approval, and suspension. Also the sign-in views.

## Structure

```text
src/
  index.ts              The public API.
  roles.ts              The Role type, parseRoles (unknown values are dropped), hasAccess (the role policy).
  session.tsx           SessionProvider and useSession: the signed-in uid and roles, for the views.
  ports.ts              IdentityPorts: profiles, applications, admin. What the views read and write.
  IdentityProvider.tsx  IdentityProvider and useIdentityPorts.
  memory/               createMemoryIdentityPorts(seed) and demoIdentity, for Storybook, tests and demo mode.
  model/                Pure rules: labels, validation of the reason and note, the last-admin rule, review order.
  hooks/                useLoad and useSubscription, for the views' loading, error and live lists.
  views/<Name>/         The views: SignIn, Account, AccountStatus, ApplyCoach, AdminApplications, AdminUsers.
```

The Firebase implementation of the ports is in `packages/firebase/src/identity/`.

## Records and contracts

- `src/model/records.ts`: the account status, the coach application record, and the decision and status rules. Tested in `src/model/records.test.ts`.
- `src/contracts.ts`: `submitApplication`, `decideApplication`, `setRoles`, and `setStatus`.

## Views and ports

| View | Route | Ports and callables |
| --- | --- | --- |
| `SignInView` (V-01) | `/sign-in/` | none. Takes `status`, `error`, `onSignIn`, `onSignedIn` as props. |
| `AccountView` (V-02) | `/app/account/` | `profiles.get`. Sign out and the apply link are props. |
| `AccountStatusView` (V-03) | shown by the shell for pending or suspended users | none. Props `state`, `onSignOut`. |
| `ApplyCoachView` (V-04) | `/app/apply/` | `applications.get`, `applications.submit` (`submitApplication`) |
| `AdminApplicationsView` (V-05) | `/app/admin/applications/` | `applications.subscribe`, `admin.decideApplication` (`decideApplication`) |
| `AdminUsersView` (V-06) | `/app/admin/users/` | `admin.subscribeUsers`, `admin.setRoles` (`setRoles`), `admin.setStatus` (`setStatus`) |

The admin views guard themselves: without the admin role they show an empty state.

## Status

The role type, policy, records, contracts, ports, memory adapter, and all six views are built. Their stories are under `Identity/Views/`. The Firebase adapter and its tests are in `packages/firebase`. Notes for the lead are in `docs/development/notes/identity.md`.

## Rules for this package

- Roles are written only by the server. This package reads and checks them; it never grants one.
- A user may hold several roles (ADR-014). Access is granted when any one required role is held.
- The auth session is supplied by the app. This package states what it needs and does not import Firebase.
- Views take props or read ports and the session. They never read the app's auth state.

Design references: `docs/high-level-design.md` section 8 (authorization) and ADR-014, ADR-005; `docs/detailed-design.md` section 3 (auth states).
