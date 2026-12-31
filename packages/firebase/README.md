# @milesstill/firebase

The only package that talks to Firebase. It holds the configuration reader, the browser SDK start, the sign-in and owner-claim code, the profile, every database path, the calls to the Cloud Functions, and the adapters that implement the ports of the domain packages. Domain packages never import this one. The app wires the two together.

## Structure

```text
src/
  index.ts              The public API.
  config.ts             Reads and checks the NEXT_PUBLIC_FIREBASE_* values. Used by next.config.ts and the app.
  app.ts                Starts the Firebase app once.
  auth.ts               Google sign-in and sign-out, the auth subscription, sign-in error messages. The owner claim: `readOwnerClaim` reads the `owner` claim from the ID token with `getIdTokenResult`, and `subscribeToOwner` says whether the signed-in account is the owner.
  profile.ts            The user's profile record (`users/{uid}/profile`), created on first sign-in.
  data.ts               `dataDeps` (the app, the database and the signed-in uid) and `callFunction`, the call to one Cloud Function by name.
  paths.ts              Every database path and Storage path, one function each. Imported as `@milesstill/firebase/paths` by apps/functions, which then avoids the client SDK. Tested in `paths.test.ts`.
  callables.ts          Typed calls to the Cloud Functions: `callContract`, and one wrapper per domain contract (`callIdentity`, `callTraining`, `callGarmin`, `callRaceDay`, `callMedia`).
  race-day/, training/, garmin/, identity/, messaging/, media/, wellbeing/
                        One adapter folder per domain package. Each implements the ports that domain package defines, and has its tests beside it.
  *.test.ts             Unit tests for the above (no emulator).
rules/
  helpers.ts            Shared setup for the rules tests: the emulator, the rules files, and the claim shapes the functions write.
  *.rules.test.ts       The rules tests, one file per area: the owner, training, injuries, race day, Garmin, agent keys, messaging, identity, strength, reflections, storage, and the database as a whole. Run against the emulator by `pnpm test:rules`.
```

## Database paths

`paths.ts` holds every path. The site has one owner, so the records are keyed by the owner's uid:

- `plan/{uid}`: the one plan.
- `race/{uid}`, with the check-ins under `race/{uid}/checkIns`: the one race. `raceComments/{uid}` holds the follower comments on it.
- `workouts/{uid}`, `logs/{uid}`, `strengthSessions/{uid}`, `reflections/{uid}`, `injuries/{uid}`, `injuryUpdates/{uid}/{injuryId}`, `garminStatus/{uid}` and `private/garmin/{uid}`: the owner's records. Those that are dated are keyed by date below the uid. The `athleteId` argument in these functions is the owner's uid.
- `notifications/{uid}`: the owner's notices.
- `users/{uid}/preferences` and `users/{uid}/profile`: the owner's settings and profile. `userProfilePath` is defined in `profile.ts` and re-exported from `paths.ts`.
- Functions only: `private/agentKeys/{uid}`, `private/agentKeyIndex/{keyId}`, `auditLog/{uid}`, `idempotency/{uid}`, `rateLimits/{keyId}`, `raceLinks/{linkId}` and `raceCommentLimits/{linkId}`.

Apart from `userProfilePath`, every path is built in `src/paths.ts`. The owner claim is not a path: it sits on the ID token.

The security rules themselves are `database.rules.json` at the repository root, which `firebase.json` names.

## Rules for this package

- Adapters go in `src/<domain>/` (one folder per domain package), each implementing a port that domain package defines.
- Writes that need the Admin SDK or touch a secret are done by Cloud Functions, not by this package's client code (HLD section 8): the plan and race saves, agent keys, and the Garmin key. The owner's other writes go to the database under the rules.
- Every rule change adds or changes a test in `rules/`.

## Commands

```bash
pnpm test              # unit tests (no emulator)
pnpm test:rules:run    # rules tests; run `pnpm test:rules` from the root, which starts the emulator
pnpm typecheck         # TypeScript
```

Design references: `docs/detailed-design.md` sections 3 to 5 (auth, profile, rules) and 7 (configuration), `docs/high-level-design.md` sections 8 and 9.
