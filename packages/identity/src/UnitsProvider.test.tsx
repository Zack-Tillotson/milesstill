import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { StaticUnitsProvider, UnitsProvider, cacheUnit, readCachedUnit, useUnits } from "./UnitsProvider";

function Show() {
  const { units, ready } = useUnits();
  return <span>{`${units} ${ready ? "ready" : "waiting"}`}</span>;
}

describe("useUnits", () => {
  it("is miles and ready outside any provider, as on the front page or a race link", () => {
    expect(renderToStaticMarkup(<Show />)).toContain("mi ready");
  });

  it("follows a fixed unit, for stories and tests", () => {
    expect(renderToStaticMarkup(<StaticUnitsProvider units="km"><Show /></StaticUnitsProvider>)).toContain("km ready");
  });

  it("is miles and ready when the live provider has no signed-in user", () => {
    expect(renderToStaticMarkup(<UnitsProvider><Show /></UnitsProvider>)).toContain("mi ready");
  });
});

describe("the unit remembered on this device", () => {
  const store = () => {
    const values = new Map<string, string>();
    return { getItem: (k: string) => values.get(k) ?? null, setItem: (k: string, v: string) => void values.set(k, v) };
  };

  it("reads back the unit saved for that account, and only for that account", () => {
    const storage = store();
    cacheUnit(storage, "alex", "km");
    expect(readCachedUnit(storage, "alex")).toBe("km");
    expect(readCachedUnit(storage, "jo")).toBeNull();
  });

  it("ignores a stored value that is not a unit", () => {
    const storage = store();
    storage.setItem("milesstill.units.alex", "yards");
    expect(readCachedUnit(storage, "alex")).toBeNull();
  });

  it("copes with storage that is missing or blocked", () => {
    expect(readCachedUnit(undefined, "alex")).toBeNull();
    const blocked = { getItem: () => { throw new Error("blocked"); }, setItem: () => { throw new Error("blocked"); } };
    expect(readCachedUnit(blocked, "alex")).toBeNull();
    expect(() => cacheUnit(blocked, "alex", "km")).not.toThrow();
  });
});
