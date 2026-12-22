// The date range one import asks Garmin for (HLD 10.3 step 3). Pure.
import type { DateRange } from "@milesstill/training/model";
import { addDays, type DateKey } from "@milesstill/shared";
import { utcDateKey } from "../summary/clientSummary";

/** A first import reaches back this many days. */
export const FIRST_IMPORT_DAYS = 14;
/** Each import starts this many days before the last successful one, to catch activities Garmin finished later. */
export const IMPORT_OVERLAP_DAYS = 2;

/**
 * From the last successful import minus the overlap, or the last 14 days for a first import, to tomorrow (UTC).
 * Tomorrow is included so a run dated a day ahead of UTC, in an athlete's own time zone, is still found.
 */
export function importRangeFor(input: { lastImportAt?: number; now: number }): DateRange {
  const to: DateKey = addDays(utcDateKey(input.now), 1);
  const from: DateKey =
    input.lastImportAt === undefined
      ? addDays(utcDateKey(input.now), -FIRST_IMPORT_DAYS)
      : addDays(utcDateKey(input.lastImportAt), -IMPORT_OVERLAP_DAYS);
  return { from, to };
}
