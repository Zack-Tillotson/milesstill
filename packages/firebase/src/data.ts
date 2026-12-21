import type { FirebaseApp } from "firebase/app";
import { getDatabase, type Database } from "firebase/database";
import { getFunctions, httpsCallable } from "firebase/functions";

// What a domain adapter needs from Firebase. Built once per signed-in user, in apps/web/src/data.
export type DataDeps = {
  app: FirebaseApp;
  db: Database;
  /** The signed-in user's uid. Adapters use it to build paths; the database rules still decide access. */
  uid: string;
};

export function dataDeps(app: FirebaseApp, uid: string): DataDeps {
  return { app, db: getDatabase(app), uid };
}

/**
 * Call a Cloud Function by name. Use this for every privileged write (HLD section 8): invitations,
 * roles, Garmin keys, Race Day links. The function re-checks the caller, so the client only sends
 * the request. Errors are rethrown as they came from the function.
 */
export async function callFunction<Input, Output>(app: FirebaseApp, name: string, input: Input): Promise<Output> {
  const callable = httpsCallable<Input, Output>(getFunctions(app), name);
  const result = await callable(input);
  return result.data;
}
