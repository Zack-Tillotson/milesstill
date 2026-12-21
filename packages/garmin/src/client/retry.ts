import { isRetryable, GarminRateLimitError } from "./errors";

export type RetryOptions = {
  /** Total tries, including the first. */
  attempts: number;
  baseDelayMs: number;
  /** No wait is longer than this, including a longer Retry-After from Garmin. */
  maxDelayMs: number;
  /** Waits. Tests pass a fake clock. */
  sleep: (ms: number) => Promise<void>;
};

export const DEFAULT_RETRY: RetryOptions = {
  attempts: 4,
  baseDelayMs: 1_000,
  maxDelayMs: 60_000,
  sleep: (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
};

/**
 * How long to wait after the `failures`-th failure (1 for the first). Garmin's Retry-After wins when it
 * sent one. Otherwise the wait doubles each time from the base. Either way it never exceeds the cap.
 */
export function backoffDelay(failures: number, error: unknown, options: Pick<RetryOptions, "baseDelayMs" | "maxDelayMs">): number {
  const requested =
    error instanceof GarminRateLimitError && error.retryAfterMs !== undefined
      ? error.retryAfterMs
      : options.baseDelayMs * 2 ** (failures - 1);
  return Math.min(options.maxDelayMs, Math.max(0, requested));
}

/** Run an operation, retrying rate limits, server errors, and network failures with capped exponential backoff. */
export async function withRetry<T>(operation: () => Promise<T>, overrides: Partial<RetryOptions> = {}): Promise<T> {
  const options = { ...DEFAULT_RETRY, ...overrides };
  for (let attempt = 1; ; attempt++) {
    try {
      return await operation();
    } catch (error) {
      if (attempt >= options.attempts || !isRetryable(error)) throw error;
      await options.sleep(backoffDelay(attempt, error, options));
    }
  }
}
