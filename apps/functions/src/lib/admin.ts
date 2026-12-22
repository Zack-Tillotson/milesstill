// The Admin SDK, started once. Functions use it for every read and write, because it bypasses the
// database rules: the function itself is then the check (HLD section 8, layer 3).
import { getApps, initializeApp, type AppOptions, type App } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getDatabase } from "firebase-admin/database";
import { getStorage } from "firebase-admin/storage";

// The default app is "[DEFAULT]". Another app can already exist (the runtime may register one), so "any app exists"
// is not the same as "the default app exists": checking the name is what keeps every callable working.
const DEFAULT_APP_NAME = "[DEFAULT]";

/** The default app. In Cloud Functions, `initializeApp()` reads its configuration from the environment. */
export function adminApp(options?: AppOptions): App {
  const existing = getApps().find((app) => app.name === DEFAULT_APP_NAME);
  return existing ?? initializeApp(options);
}

export function adminDb(): ReturnType<typeof getDatabase> {
  return getDatabase(adminApp());
}

export function adminAuth(): ReturnType<typeof getAuth> {
  return getAuth(adminApp());
}

export function adminStorage(): ReturnType<typeof getStorage> {
  return getStorage(adminApp());
}
