// Grant roles to an account with the Admin SDK. This is how the owner first becomes admin, coach, and
// athlete, because the functions that grant roles need an admin already.
//
//   pnpm --filter @milesstill/functions grant-role -- owner@example.com admin,coach,athlete
//
// Against the emulators, set FIREBASE_DATABASE_EMULATOR_HOST (and FIREBASE_AUTH_EMULATOR_HOST) first.
// The account must have signed in to the app once, so that it exists in Firebase Auth.
import { adminApp, adminAuth, adminDb } from "../src/lib/admin";
import { grantedAccount, parseGrantArgs } from "../src/lib/grant";
import { accountClaims } from "../src/lib/claims";
import { userRolesPath, userStatusPath } from "@milesstill/firebase/paths";

async function main(): Promise<void> {
  const { email, roles } = parseGrantArgs(process.argv.slice(2));

  const projectId = process.env.GCLOUD_PROJECT ?? process.env.FIREBASE_PROJECT_ID ?? "miles-still";
  const databaseURL = process.env.FIREBASE_DATABASE_URL ?? `https://${projectId}-default-rtdb.firebaseio.com`;
  adminApp({ projectId, databaseURL });

  // Only "no such user" is turned into a message. Any other failure (network, emulator not running) is shown as is.
  const user = await adminAuth()
    .getUserByEmail(email)
    .catch((error: { code?: string }) => {
      if (error.code === "auth/user-not-found") return undefined;
      throw error;
    });
  if (!user) {
    throw new Error(
      `No Firebase Auth account for ${email}. Sign in to the app once with that Google account, then run this again.`,
    );
  }

  const account = grantedAccount(roles);
  const db = adminDb();
  await db.ref(userRolesPath(user.uid)).set(account.roles);
  await db.ref(userStatusPath(user.uid)).set(account.status);
  // The database is the source the functions check. The claims are what the rules read (HLD section 8).
  // Same shape as every other claim write: roles as a map, status as a string.
  await adminAuth().setCustomUserClaims(user.uid, accountClaims(account.roles, account.status));

  console.log(`Granted ${account.roles.join(", ")} to ${user.uid}. Sign out and back in for the new roles to take effect.`);
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
