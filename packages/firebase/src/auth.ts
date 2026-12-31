import type { FirebaseApp } from "firebase/app";
import { GoogleAuthProvider, getAuth, onAuthStateChanged, signInWithPopup, signOut, type Auth, type User } from "firebase/auth";
import { get, getDatabase, ref, serverTimestamp, set } from "firebase/database";
import { ensureUserProfile, type AuthUserInfo, type ProfileStore } from "./profile";

// Google is the only sign-in method (ADR-005).

export function getFirebaseAuth(app: FirebaseApp): Auth {
  return getAuth(app);
}

export async function signInWithGoogle(auth: Auth): Promise<AuthUserInfo> {
  const provider = new GoogleAuthProvider();
  // Always let the user choose an account, so a shared browser does not sign in the wrong person.
  provider.setCustomParameters({ prompt: "select_account" });
  const { user } = await signInWithPopup(auth, provider);
  return { uid: user.uid, displayName: user.displayName, email: user.email, photoURL: user.photoURL };
}

export function signOutUser(auth: Auth): Promise<void> {
  return signOut(auth);
}

/** Call back with the signed-in user, or null. Returns the function that stops listening. */
/** Whether the account is the owner: the `owner` claim on its ID token, which the grant-owner script sets. */
export async function readOwnerClaim(user: User): Promise<boolean> {
  const result = await user.getIdTokenResult();
  return result.claims.owner === true;
}

/** Calls back with whether the signed-in account is the owner, now and after each sign-in change. A failure reads as not the owner. */
export function subscribeToOwner(auth: Auth, callback: (owner: boolean) => void): () => void {
  return onAuthStateChanged(auth, (user) => {
    if (!user) return callback(false);
    readOwnerClaim(user).then(callback, () => callback(false));
  });
}

export function subscribeToAuth(auth: Auth, callback: (user: AuthUserInfo | null) => void): () => void {
  return onAuthStateChanged(auth, (user) =>
    callback(user ? { uid: user.uid, displayName: user.displayName, email: user.email, photoURL: user.photoURL } : null),
  );
}

/** Create the user's profile record if this is their first sign-in. */
export async function ensureProfileForUser(app: FirebaseApp, user: AuthUserInfo): Promise<boolean> {
  const db = getDatabase(app);
  const store: ProfileStore = {
    exists: async (path) => (await get(ref(db, path))).exists(),
    set: (path, value) => set(ref(db, path), value),
  };
  return ensureUserProfile(store, user, serverTimestamp());
}

/**
 * Turn a Firebase sign-in error into a message for the user. Returns null when there is nothing to show:
 * closing the popup, or opening a second one, is normal and not an error.
 */
export function describeSignInError(error: unknown): string | null {
  const code = typeof error === "object" && error !== null && "code" in error ? String((error as { code: unknown }).code) : "";
  switch (code) {
    case "auth/popup-closed-by-user":
    case "auth/canceled-popup-request":
      return null;
    case "auth/popup-blocked":
      return "Your browser blocked the sign-in window. Allow pop-ups for this site and try again.";
    case "auth/network-request-failed":
      return "Couldn't reach Google. Check your connection and try again.";
    case "auth/unauthorized-domain":
      return "Sign-in isn't set up for this web address yet.";
    case "auth/operation-not-allowed":
      return "Google sign-in isn't turned on for this project.";
    case "auth/user-disabled":
      return "This account has been suspended.";
    default:
      return "Couldn't sign you in. Try again.";
  }
}
