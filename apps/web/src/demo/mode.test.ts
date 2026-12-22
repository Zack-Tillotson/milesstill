import { afterEach, describe, expect, it, vi } from "vitest";
import { demoModeFrom, demoParamFrom } from "./mode";
import { loadDemoPorts, loadDemoCoachingPublic } from "./ports";

const base = { nodeEnv: "development", search: "", stored: null, configured: undefined };

describe("demoParamFrom", () => {
  it("reads a role or off from the demo parameter", () => {
    expect(demoParamFrom("?demo=athlete")).toBe("athlete");
    expect(demoParamFrom("?demo=coach&x=1")).toBe("coach");
    expect(demoParamFrom("?demo=admin")).toBe("admin");
    expect(demoParamFrom("?demo=off")).toBe("off");
  });

  it("ignores a missing or unknown value", () => {
    expect(demoParamFrom("")).toBeNull();
    expect(demoParamFrom("?demo=owner")).toBeNull();
    expect(demoParamFrom("?demo=")).toBeNull();
  });
});

describe("demoModeFrom", () => {
  it("is off by default", () => {
    expect(demoModeFrom(base)).toBe("off");
  });

  it("returns \"off\" in a production build, whatever the URL, storage or configuration says", () => {
    const production = { nodeEnv: "production" };
    expect(demoModeFrom({ ...base, ...production, search: "?demo=athlete" })).toBe("off");
    expect(demoModeFrom({ ...base, ...production, stored: "coach" })).toBe("off");
    expect(demoModeFrom({ ...base, ...production, configured: "admin" })).toBe("off");
  });

  it("takes the role from the URL", () => {
    expect(demoModeFrom({ ...base, search: "?demo=coach" })).toBe("coach");
  });

  it("keeps the role remembered for the tab when the URL does not name one", () => {
    expect(demoModeFrom({ ...base, stored: "admin" })).toBe("admin");
  });

  it("prefers the URL over the remembered role", () => {
    expect(demoModeFrom({ ...base, search: "?demo=athlete", stored: "admin" })).toBe("athlete");
  });

  it("uses NEXT_PUBLIC_DEMO when nothing else names a role", () => {
    expect(demoModeFrom({ ...base, configured: "athlete" })).toBe("athlete");
    expect(demoModeFrom({ ...base, stored: "coach", configured: "athlete" })).toBe("coach");
  });

  it("ignores a configured value that is not a role", () => {
    expect(demoModeFrom({ ...base, configured: "true" })).toBe("off");
  });

  it("turns demo off for this load when the URL says off, even if the environment names a role", () => {
    expect(demoModeFrom({ ...base, search: "?demo=off", stored: "coach", configured: "athlete" })).toBe("off");
  });
});

describe("demo code in a production build", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("loads no demo ports", async () => {
    vi.stubEnv("NODE_ENV", "production");
    await expect(loadDemoPorts("athlete")).resolves.toBeNull();
    await expect(loadDemoCoachingPublic()).resolves.toBeNull();
  });

  it("loads the demo ports outside production", async () => {
    vi.stubEnv("NODE_ENV", "development");
    const ports = await loadDemoPorts("athlete");
    expect(ports).not.toBeNull();
    expect(Object.keys(ports ?? {}).sort()).toEqual(["coaching", "garmin", "identity", "media", "messaging", "raceDay", "training", "wellbeing"]);
    // It loads every package's demo data on a cold start, which can pass the default 5 seconds when the suite runs in parallel.
  }, 30_000);
});
