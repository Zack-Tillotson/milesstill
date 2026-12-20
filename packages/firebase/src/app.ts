import { getApp, getApps, initializeApp, type FirebaseApp } from "firebase/app";
import type { FirebaseConfig } from "./config";

/** Return the single shared Firebase app, creating it on first use. Safe to call repeatedly. */
export function getFirebaseApp(config: FirebaseConfig): FirebaseApp {
  return getApps().length > 0 ? getApp() : initializeApp(config);
}
