# Notes: identity package (WP-1)

> This document describes the build before the single-owner refactor (commits 37ebaf2 onwards). The current design is `docs/detailed-design.md` and `docs/high-level-design.md` (ADR-026, ADR-027). The roles, status, application, admin and invitation parts below no longer hold, and the owner check in the shell (`PrivateSiteView`) replaces the account status gate.

Working notes from the identity build (branch `wp/identity`). The lead folds these into the HLD and DLD. This file is not a design document. The views are V-01 to V-06 in `views-plan.md`.

## What was built

| Area | Where |
| --- | --- |
| Ports (`IdentityPorts`: `profiles`, `applications`, `admin`) | `packages/identity/src/ports.ts` |
| In-memory ports, seed data (`demoIdentity`) | `packages/identity/src/memory/` |
| Provider and hook | `packages/identity/src/IdentityProvider.tsx` |
| Pure rules and labels, with tests | `packages/identity/src/model/` (`users.ts`, `applications.ts`, `validation.ts`, `labels.ts`, `format.ts`) |
| Loading and live-list hooks | `packages/identity/src/hooks/` |
| Views | `packages/identity/src/views/{SignIn,Account,AccountStatus,ApplyCoach,AdminApplications,AdminUsers}/` |
| Stories (plain CSF, see assumption A10) | beside each view: `Identity/Views/<Name>` |
| Firebase adapter | `packages/firebase/src/identity/` (`index.ts`, `mapping.ts`) and tests |
| App route files | `apps/web/app/sign-in/` (page and `SignInRoute.tsx`), `apps/web/app/app/account/` (page and `AccountRoute.tsx`), `apps/web/app/app/apply/page.tsx`, `apps/web/app/app/admin/users/page.tsx`, `apps/web/app/app/admin/applications/page.tsx` |

Removed: `apps/web/src/views/SignIn/SignInView.tsx`. The page still renders `SiteHeader` from `apps/web/src/views/Shared/SiteHeader.tsx`.

Routes: `apps/web/src/navigation/routes.ts` is unchanged. The roles and paths for these routes already match the views.

## Ports

| Port | Method | Kind | Behavior |
| --- | --- | --- | --- |
| `profiles` | `get(uid)` | read | The account: profile, roles and status. Null when there is no profile. |
| `applications` | `get(uid)` | read | One application, or null. |
| `applications` | `submit({ reason })` | callable | `submitApplication`. The caller is the signed-in user, so the input has no uid. |
| `applications` | `list()` | read | Every application, any order. |
| `applications` | `subscribe(onChange, onError?)` | live read | Calls back now and on each change. Returns the stop function. |
| `admin` | `listUsers()` | read | Every user (profile, roles, status). |
| `admin` | `subscribeUsers(onChange, onError?)` | live read | As above, live. |
| `admin` | `decideApplication({ uid, decision, note? })` | callable | `decideApplication` |
| `admin` | `setRoles({ uid, roles })` | callable | `setRoles` |
| `admin` | `setStatus({ uid, status })` | callable | `setStatus` |

The Firebase adapter is `createIdentityPorts(deps: DataDeps): IdentityPorts`. The firebase package's `index.ts` exports it (one line).

## Data read and written

| Path | Read by | Written by |
| --- | --- | --- |
| `users/{uid}/profile` | `profiles.get` (own account) | nothing here. Written once at first sign-in by the shell |
| `users/{uid}/roles` | `profiles.get` (own account) | functions (`setRoles`, `decideApplication`) |
| `users/{uid}/status` | `profiles.get` (own account) | functions (`submitApplication`, `decideApplication`, `setStatus`) |
| `applications/{uid}` | `applications.get` (own), `applications.list` and `subscribe` (admin) | functions (`submitApplication`, `decideApplication`) |
| `users` (whole list) | `admin.listUsers` and `subscribeUsers` (admin) | nothing here |
| `applications` (whole list) | `applications.list` and `subscribe` (admin) | nothing here |

Paths are built with `packages/firebase/src/paths.ts`. Two builders were added there: `usersPath` and `applicationsPath`, for the admin lists.

## Callables used

| Callable | Caller | Input | Output used |
| --- | --- | --- | --- |
| `submitApplication` | `ApplyCoachView` | `{ reason }` (trimmed, 1 to 1000) | `{ status, createdAt }` |
| `decideApplication` | `AdminApplicationsView` | `{ uid, decision, note? }` (note at most 500) | `{ status, decidedAt }` (not shown) |
| `setRoles` | `AdminUsersView` | `{ uid, roles }` | `{ roles }` (not shown) |
| `setStatus` | `AdminUsersView` | `{ uid, status: active \| suspended }` | `{ status }` (not shown) |

All four go through `callIdentity` in `packages/firebase/src/callables.ts`. No new callable was needed.

## Rules tests

No rules were changed, so no tests were added under `packages/firebase/rules/`. `pnpm test:rules` passes (15 tests). The admin list reads below need rules that do not exist yet (see Requested changes).

## Assumptions

- **A1. The ports are for one signed-in user.** `applications.submit` takes only `{ reason }`, as the contract does. The Firebase adapter sends it through the callable, which identifies the caller. The memory ports act for `seed.currentUid`.
- **A2. A rejected applicant cannot apply again in the app.** Decisions are final in the MVP (`canDecideApplication`). The form is hidden once an application exists, whatever its status. The memory adapter refuses a second submit. The server's behavior on a second submit is not in the contract and should refuse it too.
- **A3. The admin's note is not shown to the applicant.** The `ApplyCoachView` shows the status and dates only. The PRD does not say the applicant sees a reason. The lead can change this.
- **A4. Field limits in the UI.** The reason is 1 to 1000 characters after trimming (A10 in `api.md`). The admin note is at most 500 characters. Both are checked in `model/validation.ts`.
- **A5. A missing `users/{uid}/status` reads as `pending`.** A new account with no status has no access to role callables (api notes A8), so `pending` is the honest label. It also means the admin sees no suspend action on it.
- **A6. No profile.** `profiles.get` returns null. `AccountView` shows "not set up yet". In the admin list a user with no profile shows its uid, and the name and email are blank.
- **A7. Admin views read the session's roles.** `AdminApplicationsView` and `AdminUsersView` show an empty state unless the session holds `admin`. The route registry also requires `admin`, so this is a second check, not the only one. The database rules and the callables are the real gate.
- **A8. Last-admin rule.** `wouldLeaveNoActiveAdmin` in `model/users.ts` blocks a change that would leave no active admin: removing the admin role from the last active admin, or suspending them. Only active admins count, so a suspended admin does not stop the block. The UI disables the switch or Suspend and says why. The server must enforce the same rule (requested below). The UI check is not a security boundary.
- **A9. Role switches apply to pending accounts too.** `setRoles` has no status condition in the contract.
- **A10. Stories are plain CSF objects.** The identity package has no Storybook dependency, and the brief forbids adding one. So stories are typed by the view's props and not by `Meta`/`StoryObj`. Adding `@storybook/react-vite` as a dev dependency of this package would allow `satisfies Meta`. Not done.
- **A11. The admin lists are live.** `applications.subscribe` and `admin.subscribeUsers` use `onValue`. Writes do not reload the list; the subscription delivers the change.
- **A12. Approval sets the account active, and so does rejection.** Per api notes A7 and A8. The memory adapter mirrors this (approve: add `coach`, status `active`; reject: status `active`, no role).
- **A13. Demo data.** Sam Rivera: coach and admin, active. Alex Chen: athlete, active. Jo Park: no roles, pending, with a pending application. Emails in the demo data are invented under `example.com`. The suspended copy on `AccountStatusView` does not name an email address.
- **A14. Copy for AccountStatusView.** Pending: "Your coach application is waiting for an admin". Suspended: "Contact the owner of Miles Still to ask about it." The shell chooses when to show it.
- **A15. The apply link.** `AccountView` shows "Become a coach" whenever the account has no coach role. Pending accounts never reach `AccountView` (the shell shows `AccountStatusView`), so the link is not shown to them.
- **A16. Sign-in redirect.** `SignInView` calls `onSignedIn` when `status` is `signed-in`. The route sends the person to `/app/` with `router.replace`.
- **A17. Dates.** Shown with `Intl.DateTimeFormat("en-GB")` in the reader's own time zone.

## Requested changes

For the lead and other agents. Nothing outside this package was changed for them.

1. **Rules (`database.rules.json`, rules agent).** The admin views read whole lists:
   - `users`: admin may read (the `.read` must sit on `users`, not only on `users/{uid}`, because `get(ref('users'))` needs it).
   - `applications`: admin may read the list.
   - Owner reads `users/{uid}/profile`, `users/{uid}/roles`, `users/{uid}/status`, and `applications/{uid}`.
   - Nobody but the admin reads other users' status or roles.
   Without these, the admin views show the error state, and `AccountView` cannot read status.
2. **Functions (`apps/functions`, functions agent).**
   - `submitApplication`: refuse when `applications/{uid}` already exists (A2).
   - `decideApplication`: approval grants `coach`, sets `users/{uid}/status = active`, and sets the claims in the same step (api notes A7). Rejection sets `status = active` and grants no role (A12).
   - `setRoles` and `setStatus`: refuse a change that would leave no active admin (A8). The same rule as `wouldLeaveNoActiveAdmin` in `@milesstill/identity`.
3. **Functions bundle size (functions agent, and api notes D5).** `apps/functions` imports `parseRoles` from the `@milesstill/identity` index. That index now exports the views, Mantine, and `@milesstill/core`, so the functions bundle grows by all of them. Asked for: a `./roles` subpath in `packages/identity/package.json` (`"./roles": "./src/roles.ts"`) and the functions importing it. The subpath is not added here because nothing in this branch would use it, and the functions package is not mine to change.
4. **Shell (lead).** The shell should render `AccountStatusView` (`state: "pending"` or `"suspended"`) in place of the app when `users/{uid}/status` says so, with `onSignOut` from `useAuth()`. The shell and `AuthProvider` are not touched here.
5. **Design documents (lead).** HLD and DLD views table: V-01 moved to `packages/identity`; V-02 to V-06 built; the admin-list reads and the `usersPath` and `applicationsPath` builders; the "Become a coach" link and status copy. `docs/features.json`: FR-002, FR-012, FR-013 now have views in code. Not edited here.
6. **`packages/firebase/src/index.ts`.** One line added: `export { createIdentityPorts } from "./identity";`. It is the shared index, so the lead should know.

## Wiring

For `apps/web/src/data/DataProviders.tsx` (the lead mounts it, inside `SessionProvider`, so the views under `/app/` and the account and admin routes can read ports):

```tsx
// import { createIdentityPorts, dataDeps } from "@milesstill/firebase";
// import { IdentityProvider, SessionProvider } from "@milesstill/identity";
const identityPorts = useMemo(() => (deps ? createIdentityPorts(deps) : null), [deps]);
// ...inside SessionProvider, around children:
// {identityPorts ? <IdentityProvider ports={identityPorts}>{children}</IdentityProvider> : children}
```

`useMemo` keeps the ports object stable, because `useLoad` and `useSubscription` re-run when `ports` changes. The sign-in route needs no provider: `SignInView` takes its data as props, and `SiteHeader` reads `useAuth()` as it did.

## Verification

Run in the worktree on `wp/identity`:

| Check | Result |
| --- | --- |
| `pnpm --filter @milesstill/identity typecheck` | pass |
| `pnpm --filter @milesstill/identity test` | 52 tests in 8 files (16 existing, 36 new) |
| `pnpm --filter @milesstill/firebase test` | 45 tests in 8 files (new: `identity/mapping.test.ts`, `identity/index.test.ts`) |
| `pnpm typecheck` | pass, all packages |
| `pnpm -r test` | pass, all packages |
| `pnpm test:rules` | pass, 15 tests |
| `node scripts/check-boundaries.mjs` | pass |
| `pnpm --filter @milesstill/storybook build-storybook` | pass. 36 `Identity/Views/*` entries in `apps/storybook/storybook-static/index.json` |

Storybook was also loaded in headless Chromium for all 36 identity stories (no console errors, the expected text on each), and two of the dense views were checked at 360px width.

Not run: `next build`, `pnpm build:hosting` (the lead runs them). The Storybook a11y addon runs in the browser, not in the build; the stories use labeled inputs, labeled switches, and status badges with text, but the addon was not run.

_Folded into `docs/high-level-design.md` (v0.13) and `docs/detailed-design.md` (v0.4) on 2026-12-20._
