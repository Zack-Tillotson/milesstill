// Maps a Cloud Functions error to the follower's error. The functions use these codes (see the notes for race-day):
// not-found (no live link), resource-exhausted (rate limit), failed-precondition (comments are off), invalid-argument.
import { RaceFollowerError } from "@milesstill/race-day";

export function followerErrorFrom(error: unknown): RaceFollowerError {
  if (error instanceof RaceFollowerError) return error;
  const raw = typeof error === "object" && error !== null && "code" in error && typeof error.code === "string" ? error.code : "";
  const code = raw.startsWith("functions/") ? raw.slice("functions/".length) : raw;
  switch (code) {
    case "not-found":
      return new RaceFollowerError("not-found");
    case "resource-exhausted":
      return new RaceFollowerError("rate-limited");
    case "failed-precondition":
      return new RaceFollowerError("comments-off");
    case "invalid-argument":
      return new RaceFollowerError("invalid");
    default:
      return new RaceFollowerError("unavailable");
  }
}
