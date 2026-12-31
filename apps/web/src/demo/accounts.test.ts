import { describe, expect, it } from "vitest";
import { DEMO_HOME, DEMO_IDS, DEMO_ROLES, demoAccountFor } from "./accounts";

describe("demo accounts", () => {
  it("signs in Alex Chen, the owner", () => {
    expect(demoAccountFor("owner")).toEqual({
      user: { uid: "athlete-alex", displayName: "Alex Chen", email: "alex.chen@example.com", photoURL: null },
    });
    expect(DEMO_IDS.athlete).toBe("athlete-alex");
  });

  it("has one demo role, and it opens the training page", () => {
    expect(DEMO_ROLES).toEqual(["owner"]);
    expect(DEMO_HOME).toEqual({ owner: "/app/" });
  });
});
