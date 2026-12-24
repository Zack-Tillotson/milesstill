// Garmin activity to the app's activity shape (meters, seconds, the local calendar date, heart-rate zones).
import { dominantZone, type HeartRateZone, type ImportedActivity, type ImportedStrengthSession } from "@milesstill/training/model";
import { isDateKey, type DateKey } from "@milesstill/shared";
import type { SummarizedActivityDTO } from "../client/types";

/** An imported activity with the dominant heart-rate zone already picked (FR-015). */
export type GarminImportedActivity = ImportedActivity & { zone?: HeartRateZone };

/**
 * The activity type keys this app treats as running. Garmin's parent type is "running". "trail_running" is a
 * subtype of it, named in the spec. Other subtypes are not included until a fixture or a user shows them.
 */
export const RUNNING_TYPE_KEYS = ["running", "trail_running"] as const;

export function isRunningActivity(activity: SummarizedActivityDTO): boolean {
  const key = activity.activityType?.typeKey;
  return typeof key === "string" && (RUNNING_TYPE_KEYS as readonly string[]).includes(key);
}

/**
 * The activity type keys this app treats as strength sessions (D-123). Garmin's parent type is "fitness_equipment". The
 * child key for a strength session is "strength_training", which is not confirmed on a live account yet (OQ-28), so the
 * parent key is kept too. Each session stores the key it came from.
 */
export const STRENGTH_TYPE_KEYS = ["strength_training", "fitness_equipment"] as const;

export function isStrengthActivity(activity: SummarizedActivityDTO): boolean {
  const key = activity.activityType?.typeKey;
  return typeof key === "string" && (STRENGTH_TYPE_KEYS as readonly string[]).includes(key);
}

/** A whole, non-negative count, or undefined. Garmin sends these as numbers, sometimes absent. */
function countOf(value: number | undefined): number | undefined {
  return typeof value === "number" && Number.isFinite(value) && value >= 0 ? Math.round(value) : undefined;
}

/**
 * Convert one strength session. Null when it cannot be placed on a day or in time, or has no duration (a session needs a
 * time). Distance is not read: a session has none (D-123).
 */
export function toStrengthSession(activity: SummarizedActivityDTO): ImportedStrengthSession | null {
  if (activity.activityId === undefined || activity.activityId === null) return null;
  const date = localDateOf(activity.startTimeLocal);
  const startTime = startTimeOf(activity);
  const durationSeconds = finiteOrZero(activity.duration);
  if (!date || startTime === null || durationSeconds < 1) return null;

  const zone = dominantZone(zoneSecondsOf(activity));
  const session: ImportedStrengthSession = {
    externalId: String(activity.activityId),
    startTime,
    date,
    durationSeconds,
  };
  if (typeof activity.activityName === "string" && activity.activityName.trim()) session.name = activity.activityName.trim();
  if (zone) session.zone = zone;
  const averageHeartRate = countOf(activity.averageHR);
  if (averageHeartRate !== undefined) session.averageHeartRate = averageHeartRate;
  const maxHeartRate = countOf(activity.maxHR);
  if (maxHeartRate !== undefined) session.maxHeartRate = maxHeartRate;
  const calories = countOf(activity.calories);
  if (calories !== undefined) session.calories = calories;
  const totalSets = countOf(activity.totalSets);
  if (totalSets !== undefined) session.totalSets = totalSets;
  const totalReps = countOf(activity.totalReps);
  if (totalReps !== undefined) session.totalReps = totalReps;
  const typeKey = activity.activityType?.typeKey;
  if (typeof typeKey === "string") session.activityTypeKey = typeKey;
  return session;
}

/** The local calendar date from "yyyy-MM-dd HH:mm:ss" (or ISO with "T"). Null when it is not a real date. */
export function localDateOf(startTimeLocal: string | undefined): DateKey | null {
  if (typeof startTimeLocal !== "string") return null;
  const day = startTimeLocal.slice(0, 10);
  return isDateKey(day) ? day : null;
}

/** Epoch milliseconds. Prefers Garmin's beginTimestamp, else reads startTimeGMT as UTC. Null when neither reads. */
export function startTimeOf(activity: SummarizedActivityDTO): number | null {
  if (typeof activity.beginTimestamp === "number" && Number.isFinite(activity.beginTimestamp)) return activity.beginTimestamp;
  if (typeof activity.startTimeGMT !== "string") return null;
  const parsed = Date.parse(`${activity.startTimeGMT.trim().replace(" ", "T")}Z`);
  return Number.isFinite(parsed) ? parsed : null;
}

/** Five values, zone 1 first, when Garmin sent all five. Otherwise undefined (no intensity for this run). */
export function zoneSecondsOf(activity: SummarizedActivityDTO): [number, number, number, number, number] | undefined {
  const values = [
    activity.hrTimeInZone_1,
    activity.hrTimeInZone_2,
    activity.hrTimeInZone_3,
    activity.hrTimeInZone_4,
    activity.hrTimeInZone_5,
  ];
  if (!values.every((value): value is number => typeof value === "number" && Number.isFinite(value) && value >= 0)) return undefined;
  return values as [number, number, number, number, number];
}

/**
 * Convert one search result. Returns null for an activity that cannot be placed on a calendar day or in time,
 * so the caller can skip it. Missing distance or duration count as zero, because a run without them is still a run.
 */
export function toImportedActivity(activity: SummarizedActivityDTO): GarminImportedActivity | null {
  if (activity.activityId === undefined || activity.activityId === null) return null;
  const date = localDateOf(activity.startTimeLocal);
  const startTime = startTimeOf(activity);
  if (!date || startTime === null) return null;

  const zoneSeconds = zoneSecondsOf(activity);
  const zone = dominantZone(zoneSeconds);
  return {
    externalId: String(activity.activityId),
    startTime,
    date,
    ...(typeof activity.activityName === "string" && activity.activityName.trim() ? { name: activity.activityName.trim() } : {}),
    distanceMetres: finiteOrZero(activity.distance),
    durationSeconds: finiteOrZero(activity.duration),
    ...(zoneSeconds ? { zoneSeconds } : {}),
    ...(zone ? { zone } : {}),
  };
}

function finiteOrZero(value: number | undefined): number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : 0;
}
