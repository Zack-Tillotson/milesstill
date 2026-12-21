# @milestill/identity

Who a person is and what they may do. Roles, the policy that says which role opens which area, coach applications and their approval, and suspension. Also the sign-in views.

## Structure

```text
src/
  index.ts              The public API.
  roles.ts              The Role type, parseRoles (unknown values are dropped), hasAccess (the role policy).
  roles.test.ts
  views/                Sign-in and account views. Planned; see the status below.
```

## Records and contracts

- `src/model/records.ts`: the account status, the coach application record, and the decision and status rules. Tested in `src/model/records.test.ts`.
- `src/contracts.ts`: `submitApplication`, `decideApplication`, `setRoles`, and `setStatus`.

## Status

The role type and policy are built. Applications, approval, suspension, and the sign-in views are not yet built, and their current versions are in `apps/web`. They move here as each is built.

## Rules for this package

- Roles are written only by the server. This package reads and checks them; it never grants one.
- A user may hold several roles (ADR-014). Access is granted when any one required role is held.
- The auth session is supplied by the app. This package states what it needs and does not import Firebase.

Design references: `docs/high-level-design.md` section 8 (authorization) and ADR-014, ADR-005; `docs/detailed-design.md` section 3 (auth states).
