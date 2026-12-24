// The Garmin implementation of training's ActivitySource (ADR-004). The import function calls it, with the
// athlete's key decrypted for that run. Nothing is stored: each run exchanges the key for a new token.
import type { DateRange, ImportedStrengthSession } from "@milesstill/training/model";
import type { GarminClient, ActivitySearchQuery } from "../client/client";
import type { RetryOptions } from "../client/retry";
import { withRetry } from "../client/retry";
import { GarminError } from "../client/errors";
import type { SummarizedActivityDTO } from "../client/types";
import { isRunningActivity, isStrengthActivity, toImportedActivity, toStrengthSession, type GarminImportedActivity } from "./convert";

export type GarminActivitySourceOptions = {
  client: GarminClient;
  /** Returns the athlete's Personal API key. Called once per listActivities call. Must not log or cache the key. */
  getKey: () => Promise<string>;
  /** Overrides the retry policy for each Garmin call. Tests pass a fake sleep. */
  retry?: Partial<RetryOptions>;
  /** Page size for the activity search. Garmin's default is 99. */
  pageSize?: number;
  /** A safety limit. A range that needs more pages than this fails rather than returning a partial list. */
  maxPages?: number;
};

/** Training's ActivitySource, with the Garmin-specific `zone` on each activity. */
export type GarminActivitySource = {
  listActivities(range: DateRange): Promise<GarminImportedActivity[]>;
  /** Strength sessions in the range (D-123). Searched by the strength parent type, kept apart from runs. */
  listStrengthSessions(range: DateRange): Promise<ImportedStrengthSession[]>;
};

export function createGarminActivitySource(options: GarminActivitySourceOptions): GarminActivitySource {
  const pageSize = options.pageSize ?? 99;
  const maxPages = options.maxPages ?? 20;
  const retry = <T>(operation: () => Promise<T>) => withRetry(operation, options.retry);

  /** Every page of one parent activity type in the range. Each call exchanges the key for a token once (see the file note). */
  async function searchAll(activityType: string, range: DateRange): Promise<SummarizedActivityDTO[]> {
    const key = await options.getKey();
    const token = await retry(() => options.client.getToken(key));
    const found: SummarizedActivityDTO[] = [];
    for (let page = 0; ; page++) {
      if (page >= maxPages) {
        throw new GarminError(`The activity search needed more than ${maxPages} pages. Narrow the date range.`);
      }
      const query: ActivitySearchQuery = {
        activityType,
        startDate: range.from,
        endDate: range.to,
        start: page * pageSize,
        limit: pageSize,
        sortOrder: "asc",
        excludeChildren: true,
      };
      const batch = await retry(() => options.client.listActivities(token.accessToken, query));
      found.push(...batch);
      if (batch.length < pageSize) break;
    }
    return found;
  }

  return {
    async listActivities(range) {
      const found = await searchAll("running", range);
      const activities: GarminImportedActivity[] = [];
      for (const activity of found) {
        if (!isRunningActivity(activity)) continue;
        const converted = toImportedActivity(activity);
        if (converted) activities.push(converted);
      }
      return activities;
    },

    async listStrengthSessions(range) {
      const found = await searchAll("fitness_equipment", range);
      const sessions: ImportedStrengthSession[] = [];
      for (const activity of found) {
        if (!isStrengthActivity(activity)) continue;
        const converted = toStrengthSession(activity);
        if (converted) sessions.push(converted);
      }
      return sessions;
    },
  };
}
