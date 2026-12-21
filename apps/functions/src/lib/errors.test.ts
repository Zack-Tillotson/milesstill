import { describe, expect, it } from "vitest";
import { failedPrecondition, invalidArgument, notFound, permissionDenied, unauthenticated, unimplemented } from "./errors";

describe("callable errors", () => {
  it.each([
    [invalidArgument("bad"), "invalid-argument"],
    [unauthenticated(), "unauthenticated"],
    [permissionDenied(), "permission-denied"],
    [notFound(), "not-found"],
    [failedPrecondition("state"), "failed-precondition"],
    [unimplemented("savePlan"), "unimplemented"],
  ])("uses the matching HttpsError code", (error, code) => {
    expect(error.code).toBe(code);
  });

  it("names the callable that is not built yet", () => {
    expect(unimplemented("savePlan").message).toBe("savePlan is not built yet.");
  });

  it("has a default message for sign-in and permission", () => {
    expect(unauthenticated().message).toMatch(/Sign in/);
    expect(permissionDenied().message).toMatch(/cannot/);
  });
});
