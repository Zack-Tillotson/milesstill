import { describe, expect, it } from "vitest";
import { backoffDelay, withRetry } from "./retry";
import { GarminAuthError, GarminHttpError, GarminNetworkError, GarminRateLimitError } from "./errors";

/** A fake clock: sleep records the wait and returns at once, so the test sees every delay without waiting. */
function fakeClock() {
  const waits: number[] = [];
  return { waits, sleep: async (ms: number) => void waits.push(ms) };
}

const options = { baseDelayMs: 1_000, maxDelayMs: 10_000 };

describe("backoffDelay", () => {
  it("doubles from the base, capped at the maximum", () => {
    const error = new GarminNetworkError();
    expect([1, 2, 3, 4, 5, 6].map((n) => backoffDelay(n, error, options))).toEqual([1_000, 2_000, 4_000, 8_000, 10_000, 10_000]);
  });

  it("uses Garmin's Retry-After instead of the schedule, still capped", () => {
    expect(backoffDelay(1, new GarminRateLimitError(3_000), options)).toBe(3_000);
    expect(backoffDelay(1, new GarminRateLimitError(60_000), options)).toBe(10_000);
  });

  it("falls back to the schedule when a rate limit has no Retry-After", () => {
    expect(backoffDelay(2, new GarminRateLimitError(), options)).toBe(2_000);
  });
});

describe("withRetry", () => {
  it("returns the first success without waiting", async () => {
    const clock = fakeClock();
    expect(await withRetry(async () => "ok", { ...options, sleep: clock.sleep })).toBe("ok");
    expect(clock.waits).toEqual([]);
  });

  it("retries rate limits and server errors with growing waits, then succeeds", async () => {
    const clock = fakeClock();
    const failures = [new GarminRateLimitError(), new GarminHttpError(503), new GarminNetworkError()];
    let calls = 0;
    const result = await withRetry(
      async () => {
        calls++;
        const next = failures.shift();
        if (next) throw next;
        return "done";
      },
      { ...options, attempts: 5, sleep: clock.sleep },
    );
    expect(result).toBe("done");
    expect(calls).toBe(4);
    expect(clock.waits).toEqual([1_000, 2_000, 4_000]);
  });

  it("never retries a refused key", async () => {
    const clock = fakeClock();
    let calls = 0;
    await expect(
      withRetry(
        async () => {
          calls++;
          throw new GarminAuthError(401);
        },
        { ...options, sleep: clock.sleep },
      ),
    ).rejects.toBeInstanceOf(GarminAuthError);
    expect(calls).toBe(1);
    expect(clock.waits).toEqual([]);
  });

  it("does not retry a client error such as 404", async () => {
    let calls = 0;
    await expect(
      withRetry(
        async () => {
          calls++;
          throw new GarminHttpError(404);
        },
        { sleep: fakeClock().sleep },
      ),
    ).rejects.toBeInstanceOf(GarminHttpError);
    expect(calls).toBe(1);
  });

  it("gives up after the last attempt and throws that error", async () => {
    const clock = fakeClock();
    let calls = 0;
    await expect(
      withRetry(
        async () => {
          calls++;
          throw new GarminRateLimitError(5_000);
        },
        { ...options, attempts: 3, sleep: clock.sleep },
      ),
    ).rejects.toBeInstanceOf(GarminRateLimitError);
    expect(calls).toBe(3);
    expect(clock.waits).toEqual([5_000, 5_000]);
  });

  it("does not retry an error it does not recognise, so a bug is not hidden", async () => {
    let calls = 0;
    await expect(
      withRetry(
        async () => {
          calls++;
          throw new TypeError("bug");
        },
        { sleep: fakeClock().sleep },
      ),
    ).rejects.toBeInstanceOf(TypeError);
    expect(calls).toBe(1);
  });
});
