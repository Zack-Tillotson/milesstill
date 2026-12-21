import { describe, expect, it } from "vitest";
import { ensureUserProfile, profileFromUser, userProfilePath, type ProfileStore } from "./profile";

const user = { uid: "u1", displayName: "Sam Runner", email: "sam@example.com", photoURL: "https://example.com/p.png" };

function fakeStore(initial: Record<string, unknown> = {}) {
  const data = { ...initial };
  const store: ProfileStore = {
    exists: async (p) => p in data,
    set: async (p, v) => {
      data[p] = v;
    },
  };
  return { store, data };
}

describe("profileFromUser", () => {
  it("copies the Google account fields", () => {
    expect(profileFromUser(user, 123)).toEqual({ displayName: "Sam Runner", email: "sam@example.com", photoURL: "https://example.com/p.png", createdAt: 123 });
  });
  it("omits the photo when there is none", () => {
    expect(profileFromUser({ ...user, photoURL: null }, 1)).not.toHaveProperty("photoURL");
  });
  it("falls back to the email name when there is no display name", () => {
    expect(profileFromUser({ ...user, displayName: null }, 1).displayName).toBe("sam");
    expect(profileFromUser({ ...user, displayName: "   " }, 1).displayName).toBe("sam");
  });
  it("limits the display name to 100 characters, as the database rules require", () => {
    expect(profileFromUser({ ...user, displayName: "x".repeat(300) }, 1).displayName).toHaveLength(100);
  });
  it("refuses a user with no email", () => {
    expect(() => profileFromUser({ ...user, email: null }, 1)).toThrow(/no email/);
  });
});

describe("ensureUserProfile", () => {
  it("creates the profile on first sign-in", async () => {
    const { store, data } = fakeStore();
    expect(await ensureUserProfile(store, user, 111)).toBe(true);
    expect(data[userProfilePath("u1")]).toMatchObject({ email: "sam@example.com", createdAt: 111 });
  });
  it("leaves an existing profile untouched, including its creation time", async () => {
    const { store, data } = fakeStore({ [userProfilePath("u1")]: { createdAt: 5 } });
    expect(await ensureUserProfile(store, user, 999)).toBe(false);
    expect(data[userProfilePath("u1")]).toEqual({ createdAt: 5 });
  });
});
