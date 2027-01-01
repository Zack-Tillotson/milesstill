import { describe, expect, it } from "vitest";
import { comparePlan } from "./compare";

const run = (km: number, minutes = 50, zone?: 1 | 2 | 3 | 4 | 5) => ({ distanceMetres: km * 1000, durationSeconds: minutes * 60, zone });

describe("comparePlan: distance", () => {
  it("is on plan within 10% either way", () => {
    expect(comparePlan({ distanceMetres: 10_000 }, run(10))?.verdict).toBe("on-plan");
    expect(comparePlan({ distanceMetres: 10_000 }, run(10.9))?.verdict).toBe("on-plan");
    expect(comparePlan({ distanceMetres: 10_000 }, run(9.1))?.verdict).toBe("on-plan");
  });

  it("is on plan exactly at the 10% boundaries", () => {
    expect(comparePlan({ distanceMetres: 10_000 }, run(11))?.verdict).toBe("on-plan");
    expect(comparePlan({ distanceMetres: 10_000 }, run(9))?.verdict).toBe("on-plan");
  });

  it("is longer than planned just beyond 10% over", () => {
    expect(comparePlan({ distanceMetres: 10_000 }, run(11.2))).toMatchObject({ verdict: "longer", percent: 12 });
  });

  it("is shorter than planned between 10% and 40% under", () => {
    expect(comparePlan({ distanceMetres: 10_000 }, run(8.5))).toMatchObject({ verdict: "shorter", percent: -15 });
    expect(comparePlan({ distanceMetres: 10_000 }, run(6.1))).toMatchObject({ verdict: "shorter", percent: -39 });
  });

  it("is cut short more than 40% under, the signal for a run called off or stopped by an injury", () => {
    expect(comparePlan({ distanceMetres: 10_000 }, run(5.9))).toMatchObject({ verdict: "cut-short", percent: -41 });
    expect(comparePlan({ distanceMetres: 10_000 }, run(2))).toMatchObject({ verdict: "cut-short", percent: -80 });
    expect(comparePlan({ distanceMetres: 10_000 }, run(0))).toMatchObject({ verdict: "cut-short", percent: -100 });
  });
});

describe("comparePlan: time", () => {
  it("judges on time when the plan has no distance", () => {
    expect(comparePlan({ durationSeconds: 3000 }, run(10, 50))).toMatchObject({ basis: "time", verdict: "on-plan", percent: 0 });
    expect(comparePlan({ durationSeconds: 3000 }, run(10, 20))).toMatchObject({ basis: "time", verdict: "cut-short" });
  });

  it("judges on distance when the plan has both, and ignores time", () => {
    expect(comparePlan({ distanceMetres: 10_000, durationSeconds: 3000 }, run(10, 20))).toMatchObject({ basis: "distance", verdict: "on-plan" });
  });

  it("has nothing to compare when the plan has neither", () => {
    expect(comparePlan({}, run(10))).toBeNull();
    expect(comparePlan({ zone: 2 }, run(10))).toBeNull();
  });
});

describe("comparePlan: heart-rate zone", () => {
  it("notes a zone that differs from the plan, without changing the verdict", () => {
    const result = comparePlan({ distanceMetres: 10_000, zone: 2 }, run(10, 50, 3));
    expect(result).toMatchObject({ verdict: "on-plan", zone: { planned: 2, actual: 3 } });
  });

  it("has no zone note when the zones match, or either side has none", () => {
    expect(comparePlan({ distanceMetres: 10_000, zone: 2 }, run(10, 50, 2))?.zone).toBeNull();
    expect(comparePlan({ distanceMetres: 10_000 }, run(10, 50, 2))?.zone).toBeNull();
    expect(comparePlan({ distanceMetres: 10_000, zone: 2 }, run(10))?.zone).toBeNull();
  });
});
