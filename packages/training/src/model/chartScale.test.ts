import { describe, expect, it } from "vitest";
import { niceScale, weekTicks } from "./chartScale";

describe("niceScale", () => {
  it("rounds the top up to a round number, with a step to match", () => {
    expect(niceScale(412_000)).toEqual({ maxKm: 500, stepKm: 100, ticks: [0, 100, 200, 300, 400, 500] });
    expect(niceScale(83_000)).toEqual({ maxKm: 100, stepKm: 20, ticks: [0, 20, 40, 60, 80, 100] });
  });

  it("keeps the highest value off the edge of the graph", () => {
    expect(niceScale(100_000).maxKm).toBe(100);
    expect(niceScale(100_001).maxKm).toBeGreaterThan(100);
  });

  it("gives an empty plan a small axis, not a flat one", () => {
    expect(niceScale(0).ticks).toEqual([0, 1, 2, 3, 4]);
  });

  it("starts at zero and ends at the top, with equal steps", () => {
    const { ticks, maxKm, stepKm } = niceScale(37_500);
    expect(ticks[0]).toBe(0);
    expect(ticks[ticks.length - 1]).toBe(maxKm);
    expect(ticks.every((t, i) => i === 0 || Math.abs(t - ticks[i - 1] - stepKm) < 1e-9)).toBe(true);
  });
});

describe("weekTicks", () => {
  it("labels every week of a short plan", () => {
    expect(weekTicks(6)).toEqual([1, 2, 3, 4, 5, 6]);
  });

  it("thins out a long plan so there are never more than the limit", () => {
    expect(weekTicks(52).length).toBeLessThanOrEqual(8);
    expect(weekTicks(52)[0]).toBe(1);
  });

  it("has no labels for no weeks", () => {
    expect(weekTicks(0)).toEqual([]);
  });
});
