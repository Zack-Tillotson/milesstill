import { describe, expect, it } from "vitest";
import { authorize, requireOwner } from "./auth";

// A request as the callable sees it. The token carries the custom claims; the owner has `owner: true`.
const owner = (uid = "u1") => ({ auth: { uid, token: { owner: true } } });
const visitor = (uid = "u1") => ({ auth: { uid, token: {} } });

describe("requireOwner", () => {
  it("lets the owner through, with their uid", () => {
    expect(requireOwner(owner())).toEqual({ uid: "u1" });
  });

  it("refuses a signed-in account that is not the owner, with permission-denied", () => {
    expect(() => requireOwner(visitor())).toThrow(expect.objectContaining({ code: "permission-denied" }));
  });

  it("refuses a claim that is not exactly true", () => {
    expect(() => requireOwner({ auth: { uid: "u1", token: { owner: "true" } } })).toThrow();
    expect(() => requireOwner({ auth: { uid: "u1", token: { owner: false } } })).toThrow();
  });

  it("refuses a request with nobody signed in, with unauthenticated", () => {
    expect(() => requireOwner({})).toThrow(expect.objectContaining({ code: "unauthenticated" }));
  });
});

describe("authorize", () => {
  it("lets anyone through a public callable, and names the signed-in uid when there is one", () => {
    expect(authorize({}, "public")).toEqual({ uid: undefined });
    expect(authorize(visitor("u9"), "public")).toEqual({ uid: "u9" });
  });

  it("runs the owner check for an owner-only callable", () => {
    expect(authorize(owner(), "owner")).toEqual({ uid: "u1" });
    expect(() => authorize(visitor(), "owner")).toThrow(expect.objectContaining({ code: "permission-denied" }));
  });
});
