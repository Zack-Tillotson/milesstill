// The user profile record. Created once, on first sign-in, by the signed-in user.
// Roles and status are not here on purpose: only server code may write them (HLD section 8).

export type AuthUserInfo = {
  uid: string;
  displayName: string | null;
  email: string | null;
  photoURL: string | null;
};

export type UserProfile = {
  displayName: string;
  email: string;
  photoURL?: string;
  /** A server timestamp placeholder when written, a number when read. */
  createdAt: unknown;
};

/** The minimal storage a profile needs. The database adapter implements this, and tests use a fake. */
export type ProfileStore = {
  exists(path: string): Promise<boolean>;
  set(path: string, value: unknown): Promise<void>;
};

export function userProfilePath(uid: string): string {
  return `users/${uid}/profile`;
}

/** Build the profile for a signed-in user. Google accounts always have an email, so its absence is an error. */
export function profileFromUser(user: AuthUserInfo, createdAt: unknown): UserProfile {
  const email = user.email?.trim();
  if (!email) throw new Error("The Google account has no email address, so a profile cannot be created.");
  const displayName = (user.displayName?.trim() || email.split("@")[0] || "Athlete").slice(0, 100);
  return {
    displayName,
    email,
    ...(user.photoURL ? { photoURL: user.photoURL } : {}),
    createdAt,
  };
}

/**
 * Create the profile on first sign-in. Does nothing if it already exists, so a later sign-in never
 * overwrites the original creation time. Returns true when it created the profile.
 */
export async function ensureUserProfile(store: ProfileStore, user: AuthUserInfo, createdAt: unknown): Promise<boolean> {
  const path = userProfilePath(user.uid);
  if (await store.exists(path)) return false;
  await store.set(path, profileFromUser(user, createdAt));
  return true;
}
