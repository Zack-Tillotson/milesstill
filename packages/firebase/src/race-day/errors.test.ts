import { describe, expect, it } from "vitest";
import { RaceFollowerError } from "@milesstill/race-day";
import { followerErrorFrom } from "./errors";

const firebaseError = (code: string) => Object.assign(new Error("message"), { code });

describe("followerErrorFrom", () => {
  it("maps each function error code to the follower's error", () => {
    expect(followerErrorFrom(firebaseError("functions/not-found")).code).toBe("not-found");
    expect(followerErrorFrom(firebaseError("functions/resource-exhausted")).code).toBe("rate-limited");
    expect(followerErrorFrom(firebaseError("functions/failed-precondition")).code).toBe("comments-off");
    expect(followerErrorFrom(firebaseError("functions/invalid-argument")).code).toBe("invalid");
  });

  it("treats anything else as unavailable", () => {
    expect(followerErrorFrom(firebaseError("functions/internal")).code).toBe("unavailable");
    expect(followerErrorFrom(new Error("network down")).code).toBe("unavailable");
    expect(followerErrorFrom("boom").code).toBe("unavailable");
  });

  it("passes a follower error through unchanged", () => {
    const original = new RaceFollowerError("rate-limited");
    expect(followerErrorFrom(original)).toBe(original);
  });
});
