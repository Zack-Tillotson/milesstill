# @milesstill/firebase

The only package that talks to Firebase. It holds the configuration reader, the browser SDK start, the auth and profile code, and the adapters that implement the ports of the domain packages. Domain packages never import this one. The app wires the two together.

## Structure

```text
src/
  index.ts              The public API.
  config.ts             Reads and checks the NEXT_PUBLIC_FIREBASE_* values. Used by next.config.ts and the app.
  app.ts                Starts the Firebase app once.
  auth.ts               Google sign-in, sign-out, the auth subscription, sign-in error messages.
  profile.ts            The user's profile record, created on first sign-in.
  roles.ts              Where roles are stored (`users/{uid}/roles`). The role type is in @milesstill/identity.
  paths.ts              Every database path, one function each. Imported as `@milesstill/firebase/paths` by apps/functions, which then avoids the client SDK. Tested in `paths.test.ts`.
  callables.ts          Typed calls to the Cloud Functions, one wrapper per domain contract (`callCoaching(app, "createInvitation", input)`).
  rolesSubscription.ts  Live subscription to a user's roles.
  *.test.ts             Unit tests for the above (no emulator).
rules/
  database.rules.test.ts  Tests for database.rules.json, run against the emulator by `pnpm test:rules`.
```

The security rules themselves are `database.rules.json` at the repository root, which `firebase.json` names.

## Rules for this package

- Adapters go in `src/<domain>/` (one folder per domain package), each implementing a port that domain package defines. None exist yet.
- Writes that cross roles or touch secrets are done by Cloud Functions, not by this package's client code (HLD section 8).
- Every rule change adds or changes a test in `rules/`.

## Commands

```bash
pnpm test              # unit tests
pnpm test:rules:run    # rules tests; run `pnpm test:rules` from the root, which starts the emulator
```

Design references: `docs/detailed-design.md` sections 3 to 5 (auth, profile, rules) and 7 (configuration), `docs/high-level-design.md` sections 8 and 9.
