// Calendar days in UTC, as the functions keep them: a YYYY-MM-DD key from a time in epoch milliseconds.
import type { DateKey } from "@milesstill/shared";

export function utcDateKey(ms: number): DateKey {
  return new Date(ms).toISOString().slice(0, 10) as DateKey;
}
