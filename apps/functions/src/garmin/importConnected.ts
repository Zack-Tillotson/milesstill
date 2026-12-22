// The scheduled import (FR-015, ADR-009): every connected athlete, a few at a time. Each athlete runs in its own
// try/catch (importAthleteRuns never throws, and this guards anyway), so one failure never stops the others.
import type { GarminStatus } from "@milesstill/garmin/model/records";
import * as logger from "firebase-functions/logger";
import { mapWithConcurrency } from "../lib/concurrency";
import type { Deps } from "../lib/deps";
import { errorNameOf } from "./failure";
import { importAthleteRuns, type ImportOptions, type ImportResult } from "./importAthlete";

/** Garmin is called by at most this many athletes at once (ADR-009, OQ-H3). A tuning value. */
export const IMPORT_CONCURRENCY = 3;

const GARMIN_STATUS_ROOT = "garminStatus";

export type ImportRunSummary = Record<ImportResult["result"], number> & { athletes: number };

export async function importConnectedAthletes(deps: Deps, options: ImportOptions = {}): Promise<ImportRunSummary> {
  // Only connected accounts. The query is by state, so disconnected and failing accounts are not read.
  const connected = ((await deps.db.ref(GARMIN_STATUS_ROOT).orderByChild("state").equalTo("connected").get()).val() ?? {}) as Record<
    string,
    GarminStatus
  >;
  const athleteIds = Object.keys(connected);

  const results = await mapWithConcurrency(athleteIds, IMPORT_CONCURRENCY, async (athleteId): Promise<ImportResult> => {
    try {
      return await importAthleteRuns(deps, athleteId, options);
    } catch (error) {
      logger.error("garmin import crashed for one athlete", { athleteId, error: errorNameOf(error) });
      return { result: "failed" };
    }
  });

  const summary: ImportRunSummary = { athletes: athleteIds.length, imported: 0, skipped: 0, "rate-limited": 0, "needs-reconnect": 0, failed: 0 };
  for (const outcome of results) summary[outcome.result]++;
  logger.info("garmin import run finished", { ...summary });
  return summary;
}
