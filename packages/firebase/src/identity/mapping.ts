// Turns the owner's stored profile into the identity record the views use. Pure: no database here, so the tests need no
// emulator. A missing name or email reads as empty, so bad data shows as blank rather than failing the page.
import type { UserSummary } from "@milesstill/identity";

/** The owner from the profile at users/{uid}/profile. */
export function toUserSummary(uid: string, profile: unknown): UserSummary {
  const record = typeof profile === "object" && profile !== null ? (profile as { displayName?: unknown; email?: unknown }) : {};
  return {
    uid,
    displayName: typeof record.displayName === "string" ? record.displayName : "",
    email: typeof record.email === "string" ? record.email : "",
  };
}
