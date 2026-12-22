import type { FirebaseApp } from "firebase/app";
import { getDatabase, onValue, ref } from "firebase/database";
import { parseUserStatus, type UserStatus } from "@milesstill/identity";
import { userStatusPath } from "./paths";

/**
 * Call back with the user's account status now, and again whenever the server changes it. Returns the function
 * that stops listening. The status is written by functions only. A missing status is null (a new account), and a
 * read error is also null, so a failure never shows anything the server has not said.
 */
export function subscribeToStatus(app: FirebaseApp, uid: string, callback: (status: UserStatus | null) => void): () => void {
  return onValue(
    ref(getDatabase(app), userStatusPath(uid)),
    (snapshot) => callback(parseUserStatus(snapshot.val())),
    () => callback(null),
  );
}
