// One athlete's import run (HLD 10.3, FR-015 to FR-017, FR-019, ADR-009). The Garmin calls go through the activity
// source; everything else is the database. Each run is its own unit: it never throws to the caller, so one
// athlete's failure cannot stop the others (the scheduler checks the result).
import { canImport, nextGarminState, safeFailureReason, type GarminState, type GarminStatus } from "@milesstill/garmin/model/records";
import { createGarminActivitySource, type GarminActivitySourceOptions } from "@milesstill/garmin/source";
import { GarminRateLimitError } from "@milesstill/garmin/client";
import { garminStatusPath, logsPath, privateGarminPath, strengthSessionsPath, workoutsPath } from "@milesstill/firebase/paths";
import type { DateKey } from "@milesstill/shared";
import type { ImportedStrengthSession, PlannedWorkout, RunLog, DateRange, StrengthSession } from "@milesstill/training/model";
import * as logger from "firebase-functions/logger";
import { clean, readPath } from "../lib/accounts";
import type { Deps } from "../lib/deps";
import { transactFrom } from "../lib/transactions";
import { openGarminKey, type SealedKey } from "../lib/garminCrypto";
import { notifyImported } from "../notifications/handlers";
import { failureKindOf, StoredKeyError, errorNameOf, type FailureKind } from "./failure";
import { planImportWrites, type KnownLog } from "./planWrites";
import { planStrengthWrites, type KnownStrength } from "./strengthWrites";
import { importRangeFor } from "./window";

export type ImportResult =
  | { result: "imported"; created: number; updated: number }
  | { result: "skipped" }
  | { result: "rate-limited" }
  | { result: "needs-reconnect" }
  | { result: "failed" };

type Dated<T> = Record<DateKey, Record<string, T> | null> | null;

/** Runs one athlete's import. Returns what happened. Errors are recorded on the status, not thrown. */
export type ImportOptions = {
  /** Retry policy for Garmin calls. Tests pass a fake sleep. */
  retry?: GarminActivitySourceOptions["retry"];
};

export async function importAthleteRuns(deps: Deps, athleteId: string, options: ImportOptions = {}): Promise<ImportResult> {
  const now = deps.now();
  const status = (await readPath(deps.db, garminStatusPath(athleteId))) as GarminStatus | null;
  if (!status || !canImport(status.state)) return { result: "skipped" };

  try {
    const apiKey = await readApiKey(deps, athleteId);
    const range = importRangeFor({ lastImportAt: status.lastImportAt, now });
    const source = createGarminActivitySource({ client: deps.garmin, getKey: async () => apiKey, retry: options.retry });
    const activities = await source.listActivities(range);

    const { known, manual } = await readKnownLogs(deps, athleteId, range);
    const workoutsByDate = await readWorkoutsByDate(deps, athleteId, range);
    const plan = planImportWrites({ athleteId, activities, known, manual, workoutsByDate, now, newId: deps.newId });
    const strength = await planStrength(deps, athleteId, source, range, now);

    const writes = { ...plan.writes, ...strength.writes };
    if (Object.keys(writes).length > 0) await deps.db.ref().update(cleanAll(writes));
    const recorded = await markImportSucceeded(deps, athleteId, now, status);
    if (!recorded) logger.warn("garmin import finished after the connection changed", { athleteId });

    if (plan.created.length > 0) {
      try {
        await notifyImported(deps, athleteId, plan.created);
      } catch (error) {
        logger.error("garmin import notification not written", { athleteId, error: errorNameOf(error) });
      }
    }
    return { result: "imported", created: plan.created.length, updated: plan.updated };
  } catch (error) {
    return recordFailure(deps, athleteId, error, now, status);
  }
}

/**
 * The strength sessions this run writes (D-123). A problem with the strength search is logged and skipped: it must not stop
 * the athlete's runs from importing, since the type keys are not confirmed on a live account yet (OQ-28).
 */
async function planStrength(
  deps: Deps,
  athleteId: string,
  source: ReturnType<typeof createGarminActivitySource>,
  range: DateRange,
  now: number,
): Promise<{ writes: Record<string, StrengthSession> }> {
  try {
    const sessions: ImportedStrengthSession[] = await source.listStrengthSessions(range);
    const known = await readKnownStrength(deps, athleteId, range);
    return { writes: planStrengthWrites({ athleteId, sessions, known, now, newId: deps.newId }).writes };
  } catch (error) {
    // An expired key or a rate limit ends the whole import in the run search, which comes first. This is anything else.
    logger.warn("garmin strength import skipped", { athleteId, error: errorNameOf(error) });
    return { writes: {} };
  }
}

async function readKnownStrength(deps: Deps, athleteId: string, range: DateRange): Promise<Map<string, KnownStrength>> {
  const byDate = (await deps.db.ref(strengthSessionsPath(athleteId)).orderByKey().startAt(range.from).endAt(range.to).get()).val() as Dated<StrengthSession>;
  const known = new Map<string, KnownStrength>();
  for (const [date, byId] of Object.entries(byDate ?? {})) {
    for (const [id, session] of Object.entries(byId ?? {})) {
      if (session.externalId) known.set(session.externalId, { id, date: date as DateKey, session });
    }
  }
  return known;
}

async function readApiKey(deps: Deps, athleteId: string): Promise<string> {
  const sealed = (await readPath(deps.db, privateGarminPath(athleteId))) as SealedKey | null;
  if (!sealed) throw new StoredKeyError();
  try {
    return openGarminKey(sealed, athleteId, deps.garminDataKey());
  } catch {
    // A wrong data key or a damaged record. The message is not kept: it says nothing the athlete can act on.
    throw new StoredKeyError();
  }
}

/**
 * The logs of the range. Those that carry a Garmin activity id are keyed by that id. Those the athlete made by hand (no id)
 * are listed apart, because a new activity that is the same run may take one over.
 */
async function readKnownLogs(deps: Deps, athleteId: string, range: DateRange): Promise<{ known: Map<string, KnownLog>; manual: KnownLog[] }> {
  const byDate = (await deps.db.ref(logsPath(athleteId)).orderByKey().startAt(range.from).endAt(range.to).get()).val() as Dated<RunLog>;
  const known = new Map<string, KnownLog>();
  const manual: KnownLog[] = [];
  for (const [date, byId] of Object.entries(byDate ?? {})) {
    for (const [id, log] of Object.entries(byId ?? {})) {
      if (log.externalId) known.set(log.externalId, { id, date: date as DateKey, log });
      else if (log.source === "manual") manual.push({ id, date: date as DateKey, log });
    }
  }
  return { known, manual };
}

async function readWorkoutsByDate(deps: Deps, athleteId: string, range: DateRange): Promise<Record<DateKey, PlannedWorkout[]>> {
  const byDate = (await deps.db.ref(workoutsPath(athleteId)).orderByKey().startAt(range.from).endAt(range.to).get()).val() as Dated<PlannedWorkout>;
  const out: Record<DateKey, PlannedWorkout[]> = {};
  for (const [date, byId] of Object.entries(byDate ?? {})) {
    out[date as DateKey] = Object.values(byId ?? {});
  }
  return out;
}

/** Drops undefined fields in every log, which the database rejects. */
function cleanAll<T extends object>(writes: Record<string, T>): Record<string, T> {
  return Object.fromEntries(Object.entries(writes).map(([path, value]) => [path, clean(value)]));
}

/**
 * Sets lastImportAt and clears the last failure, only while the connection is still connected. A disconnect that
 * happened during the run wins, and no status is created for an account that has none.
 */
async function markImportSucceeded(deps: Deps, athleteId: string, now: number, known: GarminStatus | null): Promise<boolean> {
  const result = await transactFrom(deps.db.ref(garminStatusPath(athleteId)), known, (current: GarminStatus | null) => {
    if (!current || current.state !== "connected") return undefined;
    const { lastFailureAt: _a, lastFailureReason: _r, ...rest } = current;
    return clean({ ...rest, lastImportAt: now });
  });
  return result.committed;
}

async function recordFailure(deps: Deps, athleteId: string, error: unknown, now: number, known: GarminStatus | null): Promise<ImportResult> {
  const kind: FailureKind = failureKindOf(error);
  const code = error instanceof Error ? error.name : "unknown";
  if (kind.action === "rate-limited") {
    logger.info("garmin import rate limited; the next run tries again", { athleteId, retryAfterMs: error instanceof GarminRateLimitError ? error.retryAfterMs : undefined });
    return { result: "rate-limited" };
  }

  const reason = safeFailureReason(kind.reason);
  const logCode = kind.action === "record" ? kind.logCode : "auth";
  logger.error("garmin import failed", { athleteId, code, detail: logCode });

  await transactFrom(deps.db.ref(garminStatusPath(athleteId)), known, (current: GarminStatus | null) => {
    if (!current || current.state !== "connected") return undefined;
    const next: GarminStatus = {
      ...current,
      state: kind.action === "needs-reconnect" ? nextGarminState(current.state as GarminState, "auth-failed") : current.state,
      lastFailureAt: now,
      lastFailureReason: reason,
    };
    return clean(next);
  });
  return { result: kind.action === "needs-reconnect" ? "needs-reconnect" : "failed" };
}
