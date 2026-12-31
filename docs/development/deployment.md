# Deploying Miles Still

The steps to put the app live on the `miles-still` Firebase project, and to set up the environment it needs. The design of each part is in `docs/high-level-design.md` (sections 6, 8, 11 and 14a) and `docs/detailed-design.md`. This file is the checklist.

## What gets deployed

| Part | Command | Needs |
| --- | --- | --- |
| Hosting: the app and Storybook at `/brand/` | `pnpm build:hosting`, then `firebase deploy --only hosting` | Nothing extra |
| Database rules | `firebase deploy --only database` | Nothing extra |
| Storage rules: who may upload a photo | `firebase deploy --only storage` | Cloud Storage turned on, and the one-time setup in step 4 |
| Cloud Functions: callables, triggers, the agent API, the hourly Garmin import | `firebase deploy --only functions` | **Blaze plan** (pay as you go). See step 1 |

`pnpm deploy` runs all four in one command: the hosting build, then `firebase deploy --only hosting,database,storage,functions`. The functions' predeploy step builds the bundle and stages it in `dist/functions` (`scripts/stage-functions.sh`), which carries its own `package.json` so the cloud build never sees workspace links.

The one-off migration of an existing database has its own order, which is not the order `pnpm deploy` uses. See "Migrate an existing database" below.

## One-time setup

### 1. Upgrade the project to Blaze

Cloud Functions, Cloud Build and the hourly Garmin import need the Blaze plan. Open the Firebase console for `miles-still`, go to **Usage and billing**, and link a billing account. Set a budget alert at a small amount first. The app's own usage is far below the free allowances.

### 2. Turn on Google sign-in

In the Firebase console: **Authentication, Sign-in method, Google, Enable**. Set the support email. Under **Settings, Authorized domains**, keep `miles-still.web.app` and `localhost`. Any other domain must be added before sign-in works from it.

### 3. Sign in tools

The `firebase` CLI must be logged in (`firebase login`). The `grant-owner` and `migrate-single-owner` scripts use Google's default credentials, so run one of these once on your machine:

```bash
gcloud auth application-default login
```

or set `GOOGLE_APPLICATION_CREDENTIALS` to the path of a service-account key kept outside the repository.

### 4. Photos: Storage and signed links

Photos on diary entries, race check-ins and injuries are private objects in Cloud Storage (ADR-024). A reader opens one through a link that a function signs, and a function can sign only if its service account may. Do this once.

1. **Turn on Cloud Storage** for the project in the Firebase console (**Build, Storage, Get started**). The default bucket is the one in `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET`. Deploy the rules with `firebase deploy --only storage --project miles-still`. Until you do, uploads are refused.
2. **Allow the functions to sign links.** The functions run as the project's default compute service account, `412583754801-compute@developer.gserviceaccount.com`. It needs the Service Account Token Creator role on itself, and the IAM Credentials API turned on:

```bash
gcloud services enable iamcredentials.googleapis.com --project=miles-still
gcloud iam service-accounts add-iam-policy-binding \
  412583754801-compute@developer.gserviceaccount.com \
  --member="serviceAccount:412583754801-compute@developer.gserviceaccount.com" \
  --role="roles/iam.serviceAccountTokenCreator" \
  --project=miles-still
```

   The grant can take a few minutes to apply. Without it, `getAttachmentUrls` fails with a permission error in the logs and no photo opens.
3. **Check it.** Sign in as the owner, add a photo to a diary entry, and open it. Signed links cannot be tested in the emulator, so this is the only check that proves the signing works.

## Functions environment

The functions read two values from the environment. They live in a file the repository never includes.

1. **Generate the Garmin key encryption key** (keep it safe; losing it makes stored Garmin keys unreadable):

   ```bash
   openssl rand -base64 32
   ```

2. **Find your Firebase uid.** Sign in once at `https://miles-still.web.app/sign-in/`. In the Firebase console, open **Authentication, Users** and copy the **User UID** of your account.

3. **Create `apps/functions/.env.miles-still`** (git-ignored, `.env.*` in `.gitignore`):

   ```text
   GARMIN_KEY_ENCRYPTION_KEY=<the value from step 1>
   GARMIN_ALLOWED_UIDS=<your uid from step 2>
   ```

   `GARMIN_ALLOWED_UIDS` limits Garmin to your account (PRD section 8). Without it, Garmin is refused in production. The staging script copies this file into the deploy folder, so Firebase reads it at deploy time.

## Deploy

```bash
pnpm deploy
```

Or, in the same order, one part at a time:

```bash
pnpm build:hosting
firebase deploy --only database --project miles-still
firebase deploy --only storage --project miles-still
firebase deploy --only functions --project miles-still
firebase deploy --only hosting --project miles-still
```

Functions deploy to `us-central1` by default. The database is `miles-still-default-rtdb`.

## Make your account the owner

The site has one owner. The owner is the account that holds the `owner` custom claim. The database rules and the functions both read that claim, and nothing else grants access. The claim is set by the `grant-owner` script, which needs the account to have signed in to the app once, so that it exists in Firebase Auth:

```bash
pnpm --filter @milesstill/functions grant-owner -- you@example.com
```

The script sets `{ owner: true }` and revokes the account's refresh tokens. Then sign out of the app and sign in again, so the new token carries the claim.

On a database that is migrated from the earlier model, the migration below sets the claim for you. Use `grant-owner` for a new project, or to set the claim again.

## Migrate an existing database to the single-owner shape

**Status: not run against production.** The earlier model had coaches, admins, invitations, several plans and several races. The one-off migration (`apps/functions/scripts/migrateSingleOwner.ts`, ADR-026 and ADR-027) turns the production database into the single-owner shape. This section is the runbook for its first run. Nothing in this repository has run it against the live database.

What the migration does, in short: it sets the owner claim, keeps one plan (`plan/{uid}`, ending on race day) and one race (`race/{uid}`), keeps the race's share link so links already shared still work, moves the follower comments to the owner's uid, deletes the removed paths and the notifications of removed kinds, disconnects Garmin for the other accounts (their data stays), and maps or revokes the owner's agent keys. The full list of paths is in the script's header and in `docs/detailed-design.md`.

### Before you start

- The old rules deny the owner from the moment the migration applies until the new rules are deployed (steps 6 to 8). Keep that window short.
- The Garmin import runs every 60 minutes on the functions that are live. Start the migration just after an import has finished, and finish the functions deploy before the next import is due, so that an import does not write between the migration and the new functions.

### Steps

1. **Back up the database.** Keep the file outside the repository.

   ```bash
   mkdir -p ~/milesstill-backups
   firebase database:get / --project miles-still > ~/milesstill-backups/before-single-owner.json
   ```

   Check that the file is not empty and parses as JSON before you go on:

   ```bash
   node -e 'JSON.parse(require("fs").readFileSync(process.argv[1], "utf8")); console.log("ok")' ~/milesstill-backups/before-single-owner.json
   ```

2. **Dry run.** The script is a dry run by default. It reads the database, works out every change, prints a JSON report, and writes nothing.

   ```bash
   pnpm --filter @milesstill/functions migrate-single-owner -- --email <owner email>
   ```

   If the owner has several plans or several races, the script refuses (exit code 1, with the candidates listed in the output). Run it again with the id you want to keep:

   ```bash
   pnpm --filter @milesstill/functions migrate-single-owner -- --email <owner email> --plan <planId> --race <raceId>
   ```

   The script also refuses when there is a plan but no race, when a plan starts after the race date, when the race has no link id, or when `race/{uid}` already exists. Each refusal writes nothing.

3. **Read the report.** Stop and do not apply if anything in it is unexpected. Check:
   - `owner`, and `ownerClaim` (`would set` on a first run).
   - `plan.kept`, `plan.startDate` and `plan.endDate`. The end date is the race date.
   - `plan.otherPlansDeleted`, and `workouts.deletedOtherPlan` and `workouts.deletedAfterRace`.
   - `race.kept`, `race.name`, `race.date`, `race.checkInsMoved` and `race.otherEventsDeleted`.
   - `links.kept` and `links.deleted`. The kept link is the share link that already exists.
   - `comments.moved` and `comments.deleted`.
   - `runs.cleared`. These runs keep their figures and lose the match to a deleted workout.
   - `pathsDeleted` and `notificationsDeleted`.
   - `garminDisconnected`. These are the other accounts. Their data stays, and their Garmin connection is set to disconnected.
   - `agentKeys`. Each key whose scopes change, and each key revoked because no scope is left.
   - `writes` and `changed`.

4. **Apply.** Use the same `--plan` and `--race` choices as the dry run, if you passed any, and a backup file that does not exist yet, outside the repository.

   ```bash
   pnpm --filter @milesstill/functions migrate-single-owner -- --email <owner email> --apply --backup ~/milesstill-backups/migration-backup.json
   ```

   The script writes the backup of the whole database to the `--backup` file first, and refuses to overwrite one. It then sets the owner claim and revokes the owner's refresh tokens (once), makes one multi-path update, reads the database back, and reports `applied.writes` and `verification.writesLeft`. On a clean run `writesLeft` is 0. If it is not 0, stop and keep the backups.

5. **Run the dry run again.** It should report that nothing needs to change, with zero writes. The script can be run twice safely.

6. **Deploy the functions.** Firebase asks whether to delete the functions that are no longer in the code (the coach and admin callables, the summary and notification triggers). Answer yes to those.

   ```bash
   firebase deploy --only functions --project miles-still
   ```

7. **Deploy the database and storage rules.**

   ```bash
   firebase deploy --only database,storage --project miles-still
   ```

8. **Deploy the hosting.** Build first, because the hosting folder is built, not written by hand.

   ```bash
   pnpm build:hosting
   firebase deploy --only hosting --project miles-still
   ```

9. **The owner signs out and back in.** The migration revoked the owner's refresh tokens, so the old session ends at its next refresh. The new token carries the `owner` claim.

### After the migration

- The owner opens `/app/`, and the Training page shows the countdown and this week. `/app/plan/` shows the one plan, ending on race day.
- A second Google account that is not the owner, and that has signed in once, sees the private-site page at `/app/`.
- The existing share link still opens the race at `/race/?t=`, because the link id was kept.
- Each agent key the report listed still works, or is listed as revoked on the Account page.

### If the migration must be undone

The backup is the only way back for the data. `firebase database:set / <backup file> --project miles-still` would replace the whole database with it. That has not been tried against this project, and it must go with the matching functions and rules, so treat it as a last resort and plan it before the first run.

## Check the deployment

1. `https://miles-still.web.app/` loads, and the logo's "i" is violet on white.
2. `https://miles-still.web.app/sign-in/` signs you in with Google.
3. `/app/` shows the owner's week and the countdown to the race. The sidebar has Training (Training, Plan, Diary, Garmin, Race) and Account.
4. Sign in with a second Google account, if you have one. It sees the private-site page, not the app.
5. Watch the logs while you test: `firebase functions:log --project miles-still`.

## Rollback

- **Hosting:** `firebase hosting:rollback --project miles-still` returns to the previous release.
- **Database rules:** the console keeps the rules history under the Realtime Database's **Rules** tab. Restore a previous version there.
- **Functions:** `firebase functions:delete <name> --project miles-still` removes one. The scheduled Garmin import is `importGarminActivities`.
- **Data:** see "If the migration must be undone" above.

## Known gaps before real users

- Cloud Functions have only run against in-memory fakes. Run them on the emulators (`firebase emulators:start`) before the first real use.
- The Garmin key encryption uses an environment key, not Cloud KMS (ADR-007).
- Photos have no sweeper for an upload whose record was never saved, no way to delete a photo on request, and no backup or retention rule (OQ-11).
- The footer has few links. Terms of Service, Privacy, the accessibility statement and support pages are required before other users (HLD section 7.2).
- The migration has not been run against the production database (see above).
