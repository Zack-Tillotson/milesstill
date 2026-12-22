# Deploying Miles Still

The steps to put the app live on the `miles-still` Firebase project, and to set up the environment it needs. The design of each part is in `docs/high-level-design.md` (sections 6, 8, 11 and 14a). This file is the checklist.

## What gets deployed

| Part | Command | Needs |
| --- | --- | --- |
| Hosting: the app and Storybook at `/brand/` | `pnpm build:hosting`, then `firebase deploy --only hosting` | Nothing extra |
| Database rules | `firebase deploy --only database` | Nothing extra |
| Storage rules: who may upload a photo | `firebase deploy --only storage` | Cloud Storage turned on, and the one-time setup in step 4 |
| Cloud Functions: callables, triggers, the hourly Garmin import | `firebase deploy --only functions` | **Blaze plan** (pay as you go). See step 1 |

`pnpm deploy` runs all four in the right order: the hosting build, then `firebase deploy --only hosting,database,storage,functions`. The functions' predeploy step builds the bundle and stages it in `dist/functions` (`scripts/stage-functions.sh`), which carries its own `package.json` so the cloud build never sees workspace links.

## One-time setup

### 1. Upgrade the project to Blaze

Cloud Functions, Cloud Build and the hourly Garmin import need the Blaze plan. Open the Firebase console for `miles-still`, go to **Usage and billing**, and link a billing account. Set a budget alert at a small amount first. The app's own usage is far below the free allowances.

### 2. Turn on Google sign-in

In the Firebase console: **Authentication, Sign-in method, Google, Enable**. Set the support email. Under **Settings, Authorized domains**, keep `miles-still.web.app` and `localhost`. Any other domain must be added before sign-in works from it.

### 3. Sign in tools

The `firebase` CLI must be logged in (`firebase login`). The grant-role script uses Google's default credentials, so run one of these once on your machine:

```bash
gcloud auth application-default login
```

or set `GOOGLE_APPLICATION_CREDENTIALS` to the path of a service-account key kept outside the repository.

### 4. Photos: Storage and signed links

Photos on notes, comments and injuries are private objects in Cloud Storage (ADR-024). A reader opens one through a link that a function signs, and a function can sign only if its service account may. Do this once.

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
3. **Check it.** Sign in as an athlete, add a photo to a check-in note, and open it. Then open the same note as the coach. Signed links cannot be tested in the emulator, so this is the only check that proves the signing works.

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

Every role check reads the claims set on the account. The first account is made owner by the grant-role script, which needs the account to have signed in once:

```bash
pnpm --filter @milesstill/functions grant-role -- you@example.com admin,coach,athlete
```

Then sign out of the app and sign in again, so the new claims are read.

## Check the deployment

1. `https://miles-still.web.app/` loads, and the logo's "i" is violet on white.
2. `https://miles-still.web.app/sign-in/` signs you in with Google.
3. `/app/` shows the athlete's week, and the coaching and admin sections appear for your roles.
4. Watch the logs while you test: `firebase functions:log --project miles-still`.

## Rollback

- **Hosting:** `firebase hosting:rollback --project miles-still` returns to the previous release.
- **Database rules:** the console keeps the rules history under the Realtime Database's **Rules** tab. Restore a previous version there.
- **Functions:** `firebase functions:delete <name> --project miles-still` removes one. The scheduled Garmin import is `importGarminActivities`.

## Known gaps before real users

- Cloud Functions have only run against in-memory fakes. Run them on the emulators (`firebase emulators:start`) before the first real use.
- The Garmin key encryption uses an environment key, not Cloud KMS (ADR-007).
- Photos have no sweeper for an upload whose record was never saved, no way to delete a photo on request, and no backup or retention rule (OQ-11).
- The footer has few links. Terms of Service, Privacy, the accessibility statement and support pages are required before other users (HLD section 7.2).
- Admin templates are deferred (D-075). The page is a placeholder.
