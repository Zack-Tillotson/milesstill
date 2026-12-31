// Make an account the owner of this site (ADR-026). The owner holds the `owner` custom claim, which the database rules and
// the functions read. This is the only way the claim is set, so it is run by hand, once, for the owner's Google account.
//
//   pnpm --filter @milesstill/functions grant-owner -- owner@example.com
//
// Against the emulators, set FIREBASE_DATABASE_EMULATOR_HOST (and FIREBASE_AUTH_EMULATOR_HOST) first.
// The account must have signed in to the app once, so that it exists in Firebase Auth. Its sessions are revoked, so the
// owner signs in again and gets a token with the claim.
import { adminApp, adminAuth } from "../src/lib/admin";

async function main(): Promise<void> {
  const email = process.argv[2];
  if (!email || !email.includes("@")) throw new Error("Usage: grant-owner -- <email>");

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
    throw new Error(`No Firebase Auth account for ${email}. Sign in to the app once with that Google account, then run this again.`);
  }

  await adminAuth().setCustomUserClaims(user.uid, { owner: true });
  await adminAuth().revokeRefreshTokens(user.uid);

  console.log(`Granted the owner claim to ${user.uid}. Sign out and back in for it to take effect.`);
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
