// The Admin SDK, started once. Functions use it for every read and write, because it bypasses the
// database rules: the function itself is then the check (HLD section 8, layer 3).
import { getApp, getApps, initializeApp, type AppOptions, type App } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getDatabase } from "firebase-admin/database";

/** The default app. In Cloud Functions, `initializeApp()` reads its configuration from the environment. */
export function adminApp(options?: AppOptions): App {
  return getApps().length > 0 ? getApp() : initializeApp(options);
}

export function adminDb(): ReturnType<typeof getDatabase> {
  return getDatabase(adminApp());
}

export function adminAuth(): ReturnType<typeof getAuth> {
  return getAuth(adminApp());
}
