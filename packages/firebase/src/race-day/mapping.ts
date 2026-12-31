// Turns what the database holds into the records the race-day package uses. Pure, so it is tested without Firebase.
// A value that does not have the right shape is dropped, not shown: the rules decide what can be written, and this
// keeps one bad record from breaking the page.
import { isDateKey } from "@milesstill/shared";
import {
  RACE_COMMENT_STATUSES,
  ownerComments,
  sortCheckIns,
  type CheckIn,
  type Race,
  type RaceComment,
  type RaceCommentStatus,
} from "@milesstill/race-day";

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/** The owner's race from `race/{uid}`. Its check-ins sit under it, so they are left out here. Null when there is none. */
export function raceFromValue(raw: unknown): Race | null {
  if (!isRecord(raw)) return null;
  const { name, date, linkId, notes, units, goalDistanceMetres, goalPaceSecondsPerKm, shareFields, commentsEnabled, active, deactivatesAt, createdAt, updatedAt } = raw;
  if (
    typeof name !== "string" ||
    !isDateKey(date) ||
    typeof linkId !== "string" ||
    !isRecord(shareFields) ||
    typeof commentsEnabled !== "boolean" ||
    typeof active !== "boolean" ||
    typeof deactivatesAt !== "number" ||
    typeof createdAt !== "number"
  ) {
    return null;
  }
  return {
    name,
    date,
    linkId,
    ...(typeof notes === "string" && notes.length > 0 ? { notes } : {}),
    // A unit that is not miles or kilometers is dropped, so the race follows the viewer's own setting.
    ...(units === "mi" || units === "km" ? { units } : {}),
    ...(typeof goalDistanceMetres === "number" && goalDistanceMetres > 0 ? { goalDistanceMetres } : {}),
    ...(typeof goalPaceSecondsPerKm === "number" && goalPaceSecondsPerKm > 0 ? { goalPaceSecondsPerKm } : {}),
    shareFields: { notes: shareFields.notes === true, checkIns: shareFields.checkIns === true },
    commentsEnabled,
    active,
    deactivatesAt,
    createdAt,
    updatedAt: typeof updatedAt === "number" ? updatedAt : createdAt,
  };
}

function checkInFromValue(id: string, raw: unknown): CheckIn | null {
  if (!isRecord(raw) || typeof raw.time !== "number" || typeof raw.note !== "string") return null;
  const position = isRecord(raw.position) && typeof raw.position.lat === "number" && typeof raw.position.lng === "number"
    ? { lat: raw.position.lat, lng: raw.position.lng }
    : undefined;
  return {
    id,
    time: raw.time,
    note: raw.note,
    ...(typeof raw.place === "string" && raw.place.length > 0 ? { place: raw.place } : {}),
    ...(position ? { position } : {}),
    source: "manual",
  };
}

/** The owner's check-ins, in time order. */
export function checkInsFromValue(value: unknown): CheckIn[] {
  if (!isRecord(value)) return [];
  const checkIns = Object.entries(value).flatMap(([id, raw]) => {
    const checkIn = checkInFromValue(id, raw);
    return checkIn ? [checkIn] : [];
  });
  return sortCheckIns(checkIns);
}

function commentFromValue(id: string, raw: unknown): RaceComment | null {
  if (!isRecord(raw)) return null;
  const { authorName, text, status, createdAt } = raw;
  if (
    typeof authorName !== "string" ||
    typeof text !== "string" ||
    typeof createdAt !== "number" ||
    typeof status !== "string" ||
    !(RACE_COMMENT_STATUSES as readonly string[]).includes(status)
  ) {
    return null;
  }
  return { id, authorName, text, status: status as RaceCommentStatus, createdAt };
}

/** The owner's comments, as the owner sees them: visible and hidden, deleted ones left out, oldest first. */
export function commentsFromValue(value: unknown): RaceComment[] {
  if (!isRecord(value)) return [];
  const comments = Object.entries(value).flatMap(([id, raw]) => {
    const comment = commentFromValue(id, raw);
    return comment ? [comment] : [];
  });
  return ownerComments(comments);
}
