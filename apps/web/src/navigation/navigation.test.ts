import { describe, expect, it } from "vitest";
import { activeRouteId, mobileTabs, navigationFor, routeForPath } from "./navigation";
import { appRoutes } from "./routes";

const ids = () => navigationFor().flatMap((g) => g.items.map((r) => r.id));

describe("navigationFor", () => {
  it("lists the owner's sections: training and the account", () => {
    expect(navigationFor().map((g) => g.section)).toEqual(["athlete", "account"]);
  });

  it("leaves detail pages out of the navigation", () => {
    expect(ids()).not.toContain("log");
    expect(ids()).not.toContain("strength");
  });
});

describe("mobileTabs", () => {
  it("is the owner's bottom bar: training, plan, check-in and race, with a run added by hand as a page, not a tab", () => {
    expect(mobileTabs().map((route) => route.id)).toEqual(["training", "plan", "check-in", "race-day"]);
    expect(routeForPath("/app/log/")?.label).toBe("Add a run by hand");
  });

  it("holds at most four tabs", () => {
    expect(mobileTabs().length).toBeLessThanOrEqual(4);
  });
});

describe("routeForPath and activeRouteId", () => {
  it("finds a route with or without the trailing slash", () => {
    expect(routeForPath("/app/log/")?.id).toBe("log");
    expect(routeForPath("/app/log")?.id).toBe("log");
    expect(routeForPath("/app/nope/")).toBeUndefined();
  });

  it("highlights the home route only on the home page, and a detail page highlights its list", () => {
    expect(activeRouteId("/app/")).toBe("training");
    expect(activeRouteId("/app/check-in/")).toBe("check-in");
    expect(activeRouteId("/somewhere/")).toBeUndefined();
  });

  it("keeps every route in the registry under a unique id", () => {
    const registered = appRoutes.map((route) => route.id);
    expect(new Set(registered).size).toBe(registered.length);
  });
});
