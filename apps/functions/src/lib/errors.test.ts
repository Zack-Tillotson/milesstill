import { describe, expect, it } from "vitest";
import { failedPrecondition, invalidArgument, notFound, permissionDenied, resourceExhausted, unauthenticated } from "./errors";

describe("callable errors", () => {
  it.each([
    [invalidArgument("bad"), "invalid-argument"],
    [unauthenticated(), "unauthenticated"],
    [permissionDenied(), "permission-denied"],
    [notFound(), "not-found"],
    [failedPrecondition("state"), "failed-precondition"],
    [resourceExhausted("slow down"), "resource-exhausted"],
  ])("uses the matching HttpsError code", (error, code) => {
    expect(error.code).toBe(code);
  });

  it("has a default message for sign-in and permission", () => {
    expect(unauthenticated().message).toMatch(/Sign in/);
    expect(permissionDenied().message).toMatch(/cannot/);
  });
});
