import { describe, expect, it } from "vitest";
import { DEMO_HOME, DEMO_IDS, demoAccountFor } from "./accounts";

describe("demo accounts", () => {
  it("signs in Alex Chen as an athlete", () => {
    expect(demoAccountFor("athlete")).toEqual({
      user: { uid: "athlete-alex", displayName: "Alex Chen", email: "alex.chen@example.com", photoURL: null },
      roles: ["athlete"],
    });
  });

  it("signs in Sam Rivera as a coach, and adds admin for the admin demo", () => {
    expect(demoAccountFor("coach").roles).toEqual(["coach"]);
    expect(demoAccountFor("coach").user.uid).toBe(DEMO_IDS.coach);
    expect(demoAccountFor("admin").roles).toEqual(["coach", "admin"]);
    expect(demoAccountFor("admin").user).toEqual(demoAccountFor("coach").user);
  });

  it("opens each role on a page that role may open", () => {
    expect(DEMO_HOME).toEqual({ athlete: "/app/", coach: "/app/coach/", admin: "/app/admin/users/" });
  });
});
