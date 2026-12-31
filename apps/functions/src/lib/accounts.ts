// Reads for the signed-in account: its uid, its Auth record, and the name to show for it.
import { userProfilePath } from "@milesstill/firebase/paths";
import type { AuthUser, DatabaseLike, Deps } from "./deps";
import { notFound } from "./errors";
import type { Caller } from "./auth";

/** Drops `undefined` fields, which the database rejects. `null` stays, and removes a field in an update. */
export function clean<T>(value: T): T {
  if (Array.isArray(value)) return value.map((entry) => clean(entry)) as T;
  if (value !== null && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [key, entry] of Object.entries(value)) {
      if (entry !== undefined) out[key] = clean(entry);
    }
    return out as T;
  }
  return value;
}

/** The signed-in caller's uid. Handlers that need a signed-in caller call this; the access check has already run. */
export function uidOf(caller: Caller): string {
  if (!caller.uid) throw notFound("No signed-in account.");
  return caller.uid;
}

/** The value at a database path, or null when there is none. */
export async function readPath(db: DatabaseLike, path: string): Promise<any> {
  return (await db.ref(path).get()).val();
}

/** The Auth record. An unknown uid is not-found, not an internal error. */
export async function authUser(deps: Pick<Deps, "auth">, uid: string): Promise<AuthUser> {
  try {
    return await deps.auth.getUser(uid);
  } catch (error) {
    if ((error as { code?: string }).code === "auth/user-not-found") throw notFound("No account for this user.");
    throw error;
  }
}

/**
 * A name to show for a user: the profile's display name, then the Auth display name, then a fallback.
 * Never returns an empty string, because the views show it as is.
 */
export async function displayNameOf(deps: Pick<Deps, "db" | "auth">, uid: string, fallback: string): Promise<string> {
  const profile = await readPath(deps.db, userProfilePath(uid));
  const fromProfile = typeof profile?.displayName === "string" ? profile.displayName.trim() : "";
  if (fromProfile) return fromProfile.slice(0, 100);
  const fromAuth = await deps.auth
    .getUser(uid)
    .then((user) => user.displayName?.trim() ?? "")
    .catch(() => "");
  return (fromAuth || fallback).slice(0, 100);
}
