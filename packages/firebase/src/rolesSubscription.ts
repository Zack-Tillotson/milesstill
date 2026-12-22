import type { FirebaseApp } from "firebase/app";
import { getDatabase, onValue, ref } from "firebase/database";
import { parseRoles, type Role } from "@milesstill/identity";
import { userRolesPath } from "./roles";

/**
 * Call back with the user's roles now, and again whenever the server changes them. Returns the function
 * that stops listening. A read error means no roles, so a failure can never grant access.
 */
export function subscribeToRoles(app: FirebaseApp, uid: string, callback: (roles: Role[]) => void): () => void {
  return onValue(
    ref(getDatabase(app), userRolesPath(uid)),
    (snapshot) => callback(parseRoles(snapshot.val())),
    () => callback([]),
  );
}
