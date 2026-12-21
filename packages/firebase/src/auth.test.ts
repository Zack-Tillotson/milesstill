import { describe, expect, it } from "vitest";
import { describeSignInError } from "./auth";

describe("describeSignInError", () => {
  it("shows nothing when the user closes or replaces the popup", () => {
    expect(describeSignInError({ code: "auth/popup-closed-by-user" })).toBeNull();
    expect(describeSignInError({ code: "auth/cancelled-popup-request" })).toBeNull();
  });
  it("explains a blocked popup, a network failure, and a suspended account", () => {
    expect(describeSignInError({ code: "auth/popup-blocked" })).toMatch(/pop-ups/);
    expect(describeSignInError({ code: "auth/network-request-failed" })).toMatch(/connection/);
    expect(describeSignInError({ code: "auth/user-disabled" })).toMatch(/suspended/);
  });
  it("explains the two set-up problems so they are not mistaken for the user's fault", () => {
    expect(describeSignInError({ code: "auth/unauthorized-domain" })).toMatch(/web address/);
    expect(describeSignInError({ code: "auth/operation-not-allowed" })).toMatch(/turned on/);
  });
  it("gives a plain fallback for anything else, including non-Firebase errors", () => {
    expect(describeSignInError({ code: "auth/something-new" })).toBe("Couldn't sign you in. Try again.");
    expect(describeSignInError(new Error("boom"))).toBe("Couldn't sign you in. Try again.");
    expect(describeSignInError(undefined)).toBe("Couldn't sign you in. Try again.");
  });
});
