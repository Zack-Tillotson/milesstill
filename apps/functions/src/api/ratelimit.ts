// A limit on each key (D-124): so many requests a minute and so many a day. One small record per key holds the two windows,
// so the database does not grow with use. A transaction keeps the count right when requests arrive together.
import { agentRateLimitPath } from "@milesstill/firebase/paths";
import type { Deps } from "../lib/deps";
import { ApiError } from "./errors";

export const RATE_LIMITS = { perMinute: 60, perDay: 2000 } as const;

type State = { minuteWindow: number; minuteCount: number; dayWindow: number; dayCount: number };

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;

/** Counts one request for the key. Throws a 429 with Retry-After when a limit is passed. */
export async function checkRateLimit(deps: Deps, keyId: string): Promise<void> {
  const now = deps.now();
  const minuteWindow = Math.floor(now / MINUTE);
  const dayWindow = Math.floor(now / DAY);
  let refused: { retryAfter: number } | null = null;

  await deps.db.ref(agentRateLimitPath(keyId, "state")).transaction((current: State | null) => {
    refused = null;
    const sameMinute = current?.minuteWindow === minuteWindow;
    const sameDay = current?.dayWindow === dayWindow;
    const minuteCount = sameMinute ? (current as State).minuteCount : 0;
    const dayCount = sameDay ? (current as State).dayCount : 0;
    if (minuteCount >= RATE_LIMITS.perMinute) {
      refused = { retryAfter: Math.max(1, Math.ceil(((minuteWindow + 1) * MINUTE - now) / 1000)) };
      return current ?? undefined;
    }
    if (dayCount >= RATE_LIMITS.perDay) {
      refused = { retryAfter: Math.max(1, Math.ceil(((dayWindow + 1) * DAY - now) / 1000)) };
      return current ?? undefined;
    }
    return { minuteWindow, minuteCount: minuteCount + 1, dayWindow, dayCount: dayCount + 1 } satisfies State;
  });

  if (refused) {
    const { retryAfter } = refused as { retryAfter: number };
    throw new ApiError(429, "rate-limited", "Too many requests. Slow down.", { "Retry-After": String(retryAfter) });
  }
}
