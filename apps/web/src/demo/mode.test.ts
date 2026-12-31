import { afterEach, describe, expect, it, vi } from "vitest";
import { demoModeFrom, demoParamFrom } from "./mode";
import { loadDemoPorts } from "./ports";

describe("demo mode from the URL", () => {
  it("reads the demo parameter: the owner, off, or nothing for anything else", () => {
    expect(demoParamFrom("?demo=owner")).toBe("owner");
    expect(demoParamFrom("?demo=off")).toBe("off");
    expect(demoParamFrom("?demo=coach")).toBeNull();
    expect(demoParamFrom("")).toBeNull();
  });

  it("is always off in a production build, whatever the URL, the tab or the environment says", () => {
    const production = { nodeEnv: "production", stored: "owner", configured: "owner" };
    expect(demoModeFrom({ ...production, search: "?demo=owner" })).toBe("off");
    expect(demoModeFrom({ ...production, search: "" })).toBe("off");
  });

  it("prefers the URL, then the remembered tab, then the environment, then off", () => {
    const base = { nodeEnv: "development", search: "", stored: null, configured: undefined };
    expect(demoModeFrom({ ...base, search: "?demo=owner" })).toBe("owner");
    expect(demoModeFrom({ ...base, stored: "owner" })).toBe("owner");
    expect(demoModeFrom({ ...base, configured: "owner" })).toBe("owner");
    expect(demoModeFrom({ ...base, search: "?demo=off", stored: "owner", configured: "owner" })).toBe("off");
    expect(demoModeFrom(base)).toBe("off");
  });
});

describe("demo code in a production build", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("loads no demo ports", async () => {
    vi.stubEnv("NODE_ENV", "production");
    await expect(loadDemoPorts("owner")).resolves.toBeNull();
  });

  it("loads the demo ports outside production", async () => {
    vi.stubEnv("NODE_ENV", "development");
    const ports = await loadDemoPorts("owner");
    expect(ports).not.toBeNull();
    expect(Object.keys(ports ?? {}).sort()).toEqual(["garmin", "identity", "media", "messaging", "raceDay", "training", "wellbeing"]);
    // It loads every package's demo data on a cold start, which can pass the default 5 seconds when the suite runs in parallel.
  }, 30_000);
});
