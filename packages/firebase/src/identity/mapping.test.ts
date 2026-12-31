import { describe, expect, it } from "vitest";
import { toUserSummary } from "./mapping";

describe("toUserSummary", () => {
  it("reads the name and email from the profile", () => {
    expect(toUserSummary("alex", { displayName: "Alex Chen", email: "alex@example.com" })).toEqual({
      uid: "alex",
      displayName: "Alex Chen",
      email: "alex@example.com",
    });
  });

  it("reads a missing profile, or a field that is not text, as empty", () => {
    expect(toUserSummary("alex", null)).toEqual({ uid: "alex", displayName: "", email: "" });
    expect(toUserSummary("alex", { displayName: 3 })).toEqual({ uid: "alex", displayName: "", email: "" });
  });
});
