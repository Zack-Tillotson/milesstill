import { describe, expect, it } from "vitest";
import { mapWithConcurrency } from "./concurrency";

const tick = () => new Promise((resolve) => setTimeout(resolve, 1));

describe("mapWithConcurrency", () => {
  it("keeps the order of the results", async () => {
    const out = await mapWithConcurrency([30, 10, 20], 2, async (ms, index) => {
      await tick();
      return `${index}:${ms}`;
    });
    expect(out).toEqual(["0:30", "1:10", "2:20"]);
  });

  it("never runs more than the limit at once", async () => {
    let running = 0;
    let peak = 0;
    await mapWithConcurrency(Array.from({ length: 10 }, (_, i) => i), 3, async () => {
      running++;
      peak = Math.max(peak, running);
      await tick();
      running--;
    });
    expect(peak).toBe(3);
  });

  it("handles fewer items than the limit, and no items", async () => {
    expect(await mapWithConcurrency([1, 2], 3, async (n) => n * 2)).toEqual([2, 4]);
    expect(await mapWithConcurrency([], 3, async (n: number) => n)).toEqual([]);
  });

  it("refuses a limit below one", async () => {
    await expect(mapWithConcurrency([1], 0, async (n) => n)).rejects.toThrow(RangeError);
  });
});
