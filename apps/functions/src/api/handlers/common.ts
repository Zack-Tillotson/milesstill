// Helpers every handler shares: dates and ranges from the query, the active-relationship check, and reading a day-keyed list.
import { addDays, isDateKey, type DateKey } from "@milesstill/shared";
import { relationshipPath } from "@milesstill/firebase/paths";
import type { Deps } from "../../lib/deps";
import { utcDateKey } from "../../summary/clientSummary";
import { ApiError } from "../errors";

/** The longest range one request may read. A wider read is several requests. */
export const MAX_RANGE_DAYS = 92;

export function dateOf(value: string | undefined, name: string): DateKey {
  if (!isDateKey(value)) throw new ApiError(400, "invalid-argument", `${name} must be a calendar date (YYYY-MM-DD).`);
  return value;
}

export function rangeOf(query: Record<string, string | undefined>): { from: DateKey; to: DateKey } {
  const from = dateOf(query.from, "from");
  const to = dateOf(query.to, "to");
  if (to < from) throw new ApiError(400, "invalid-argument", "to must not be before from.");
  const days = (Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000 + 1;
  if (days > MAX_RANGE_DAYS) throw new ApiError(400, "invalid-argument", `A range may cover at most ${MAX_RANGE_DAYS} days.`);
  return { from, to };
}

/**
 * Today for checks that refuse a future date. The server's day is UTC, and a runner can be up to a day ahead of it, so the
 * check allows one day more than UTC today (a run logged today in the runner's own day is never refused).
 */
export function latestAllowedDay(deps: Deps): DateKey {
  return addDays(utcDateKey(deps.now()), 1);
}

/** A coach may read and write for an athlete only while their relationship is active. */
export async function requireActiveRelationship(deps: Deps, coachId: string, athleteId: string): Promise<void> {
  const status = (await deps.db.ref(`${relationshipPath(coachId, athleteId)}/status`).get()).val();
  if (status !== "active") throw new ApiError(403, "no-active-relationship", "You do not coach this athlete.");
}

type Dated<T> = Record<string, Record<string, T> | null> | null;

/** A list stored as date, then id, flattened and in date order. Each item carries its date and id. */
export async function readDated<T extends object>(
  deps: Deps,
  path: string,
  range: { from: DateKey; to: DateKey },
): Promise<Array<T & { date: DateKey; id: string }>> {
  const byDate = (await deps.db.ref(path).orderByKey().startAt(range.from).endAt(range.to).get()).val() as Dated<T>;
  const out: Array<T & { date: DateKey; id: string }> = [];
  for (const date of Object.keys(byDate ?? {}).sort()) {
    const day = byDate?.[date];
    if (!isDateKey(date) || !day) continue;
    for (const id of Object.keys(day).sort()) out.push({ ...(day[id] as T), date, id });
  }
  return out;
}

/** A body that must be a JSON object. */
export function objectBody(body: unknown): Record<string, unknown> {
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    throw new ApiError(400, "invalid-argument", "The request body must be a JSON object.");
  }
  return body as Record<string, unknown>;
}
