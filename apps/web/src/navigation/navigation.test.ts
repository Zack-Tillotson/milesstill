import { describe, expect, it } from "vitest";
import { activeRouteId, canAccess, mobileTabsFor, navigationFor, routeForPath } from "./navigation";
import { appRoutes } from "./routes";

const ids = (roles: Parameters<typeof navigationFor>[0]) => navigationFor(roles).flatMap((g) => g.items.map((r) => r.id));

describe("navigationFor", () => {
  it("gives a user with no role only the account pages", () => {
    expect(navigationFor([]).map((g) => g.section)).toEqual(["account"]);
  });

  it("never shows admin items to someone who is not an admin", () => {
    for (const roles of [[], ["athlete"], ["coach"], ["coach", "athlete"]] as const) {
      expect(navigationFor(roles).map((g) => g.section)).not.toContain("admin");
    }
  });

  it("shows only the areas for the roles held", () => {
    expect(navigationFor(["athlete"]).map((g) => g.section)).toEqual(["athlete", "account"]);
    expect(navigationFor(["coach"]).map((g) => g.section)).toEqual(["coach", "account"]);
  });

  it("combines areas for a user who holds several roles", () => {
    expect(navigationFor(["admin", "coach", "athlete"]).map((g) => g.section)).toEqual(["athlete", "coach", "admin", "account"]);
  });

  it("leaves detail pages out of the navigation", () => {
    expect(ids(["coach"])).not.toContain("coach-athlete");
    expect(ids([])).not.toContain("apply");
  });
});

describe("mobileTabsFor", () => {
  it("is empty unless the user is an athlete", () => {
    expect(mobileTabsFor(["coach", "admin"])).toEqual([]);
    expect(mobileTabsFor(["athlete"]).length).toBeGreaterThan(0);
  });

  it("is Training, Check-in and Messages for an athlete: Garmin is the record, so adding a run by hand is not a tab", () => {
    expect(mobileTabsFor(["athlete"]).map((route) => route.id)).toEqual(["training", "check-in", "messages"]);
  });

  it("keeps adding a run by hand as a page, out of the navigation", () => {
    expect(ids(["athlete"])).not.toContain("log");
    expect(routeForPath("/app/log/")?.label).toBe("Add a run by hand");
  });

  it("holds at most four tabs", () => {
    expect(mobileTabsFor(["athlete"]).length).toBeLessThanOrEqual(4);
  });
});

describe("canAccess and routeForPath", () => {
  it("lets any signed-in user open a route with no role list", () => {
    const account = appRoutes.find((r) => r.id === "account")!;
    expect(canAccess(account, [])).toBe(true);
  });

  it("refuses a coach route to an athlete", () => {
    const plans = appRoutes.find((r) => r.id === "coach-plans")!;
    expect(canAccess(plans, ["athlete"])).toBe(false);
    expect(canAccess(plans, ["athlete", "coach"])).toBe(true);
  });

  it("finds a route with or without the trailing slash", () => {
    expect(routeForPath("/app/log/")?.id).toBe("log");
    expect(routeForPath("/app/log")?.id).toBe("log");
    expect(routeForPath("/app/nope/")).toBeUndefined();
  });
});

describe("activeRouteId", () => {
  it("highlights the home route only on the home page", () => {
    expect(activeRouteId("/app/")).toBe("training");
    expect(activeRouteId("/app/check-in/")).toBe("check-in");
  });

  it("highlights the list a detail page came from", () => {
    expect(activeRouteId("/app/coach/athlete/")).toBe("coach-athletes");
    expect(activeRouteId("/app/coach/plans/")).toBe("coach-plans");
  });

  it("highlights nothing for an unknown page", () => {
    expect(activeRouteId("/somewhere/")).toBeUndefined();
  });
});
