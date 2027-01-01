// Reads what the database holds into the wellbeing records, and builds what to store. The database is not trusted: a value
// that does not have the right shape is left out, so bad data shows as missing, never as a crash or a wrong figure.
import { isDateKey, type DateKey } from "@milesstill/shared";
import { attachmentsFromRecord, attachmentsToRecord } from "@milesstill/media/model";
import {
  INJURY_LIMITS,
  isDrinkCount,
  isWeightKg,
  isInjuryStatus,
  isSeverity,
  isTrend,
  isUpdateKind,
  type DrinkRecord,
  type Injury,
  type InjuryUpdate,
  type WeightRecord,
} from "@milesstill/wellbeing/model";

type Json = Record<string, unknown>;

const isObject = (value: unknown): value is Json => typeof value === "object" && value !== null && !Array.isArray(value);
const isTime = (value: unknown): value is number => typeof value === "number" && Number.isFinite(value);

/** One injury, or null when the record is not one. The athlete and the id come from where it is stored. */
export function toInjury(athleteId: string, id: string, raw: unknown): Injury | null {
  if (!isObject(raw)) return null;
  const { title, severity, status, startedOn, createdAt, updatedAt } = raw;
  if (typeof title !== "string" || title.length === 0 || title.length > INJURY_LIMITS.maxTitleLength) return null;
  if (!isSeverity(severity) || !isInjuryStatus(status)) return null;
  if (typeof startedOn !== "string" || !isDateKey(startedOn) || !isTime(createdAt) || !isTime(updatedAt)) return null;
  const injury: Injury = { id, athleteId, title, severity, status, startedOn, createdAt, updatedAt };
  if (isTrend(raw.trend)) injury.trend = raw.trend;
  if (isTime(raw.healedAt)) injury.healedAt = raw.healedAt;
  return injury;
}

export function toInjuries(athleteId: string, value: unknown): Injury[] {
  if (!isObject(value)) return [];
  return Object.entries(value).flatMap(([id, raw]) => {
    const injury = toInjury(athleteId, id, raw);
    return injury ? [injury] : [];
  });
}

/** One entry in an injury's history, or null when the record is not one. */
export function toUpdate(injuryId: string, id: string, raw: unknown): InjuryUpdate | null {
  if (!isObject(raw) || !isUpdateKind(raw.kind) || !isSeverity(raw.severity) || !isTime(raw.createdAt)) return null;
  const update: InjuryUpdate = {
    id,
    injuryId,
    kind: raw.kind,
    severity: raw.severity,
    attachments: attachmentsFromRecord(raw.attachments),
    createdAt: raw.createdAt,
  };
  if (typeof raw.note === "string" && raw.note.length > 0) update.note = raw.note;
  return update;
}

/** An injury's history, oldest first. */
export function toUpdates(injuryId: string, value: unknown): InjuryUpdate[] {
  if (!isObject(value)) return [];
  return Object.entries(value)
    .flatMap(([id, raw]) => {
      const update = toUpdate(injuryId, id, raw);
      return update ? [update] : [];
    })
    .sort((a, b) => a.createdAt - b.createdAt || a.id.localeCompare(b.id));
}

/** The record to store for a new injury. The athlete and the id are the path, so they are not stored. */
export function injuryRecord(injury: Injury): Record<string, unknown> {
  const { id: _id, athleteId: _athleteId, ...rest } = injury;
  return rest;
}

/** The record to store for an entry in the history. The injury and the id are the path. */
export function updateRecord(update: InjuryUpdate): Record<string, unknown> {
  const { id: _id, injuryId: _injuryId, attachments, ...rest } = update;
  return attachments.length > 0 ? { ...rest, attachments: attachmentsToRecord(attachments) } : rest;
}

/** The drinks logged on each day, from the records of a range of days. A day whose record holds no valid count is left out. */
export function toDrinks(value: unknown): Map<DateKey, number> {
  const byDate = new Map<DateKey, number>();
  if (!isObject(value)) return byDate;
  for (const [date, raw] of Object.entries(value)) {
    if (isDateKey(date) && isObject(raw) && isDrinkCount(raw.count)) byDate.set(date, raw.count);
  }
  return byDate;
}

/** The weigh-ins on each day, in kilograms, from the records of a range of days. A day whose record holds no valid weight is left out. */
export function toWeights(value: unknown): Map<DateKey, number> {
  const byDate = new Map<DateKey, number>();
  if (!isObject(value)) return byDate;
  for (const [date, raw] of Object.entries(value)) {
    if (isDateKey(date) && isObject(raw) && isWeightKg(raw.kg)) byDate.set(date, raw.kg);
  }
  return byDate;
}

/** The record to store for a day's weight. The athlete and the day are the path. */
export function weightRecord(kg: number, updatedAt: number): WeightRecord {
  return { kg, updatedAt };
}

/** The record to store for a day's drinks. The athlete and the day are the path. */
export function drinkRecord(count: number, updatedAt: number): DrinkRecord {
  return { count, updatedAt };
}
