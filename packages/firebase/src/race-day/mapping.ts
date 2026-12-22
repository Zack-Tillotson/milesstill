// Turns what the database holds into the records the race-day package uses. Pure, so it is tested without Firebase.
// A value that does not have the right shape is dropped, not shown: the rules decide what can be written, and this
// keeps one bad record from breaking a whole list.
import { isDateKey } from "@milesstill/shared";
import {
  RACE_COMMENT_STATUSES,
  ownerComments,
  sortCheckIns,
  sortRaceEvents,
  type CheckIn,
  type RaceComment,
  type RaceCommentStatus,
  type RaceEvent,
} from "@milesstill/race-day";

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/** One event from `raceEvents/{athleteId}/{eventId}`. Its check-ins sit under it, so they are left out here. */
export function eventFromValue(athleteId: string, eventId: string, raw: unknown): RaceEvent | null {
  if (!isRecord(raw)) return null;
  const { name, date, linkId, coachNotes, units, goalDistanceMetres, goalPaceSecondsPerKm, shareFields, commentsEnabled, active, deactivatesAt, createdAt } = raw;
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
    id: eventId,
    athleteId,
    name,
    date,
    linkId,
    ...(typeof coachNotes === "string" && coachNotes.length > 0 ? { coachNotes } : {}),
    // A unit that is not miles or kilometres is dropped, so the race follows the viewer's own setting.
    ...(units === "mi" || units === "km" ? { units } : {}),
    ...(typeof goalDistanceMetres === "number" && goalDistanceMetres > 0 ? { goalDistanceMetres } : {}),
    ...(typeof goalPaceSecondsPerKm === "number" && goalPaceSecondsPerKm > 0 ? { goalPaceSecondsPerKm } : {}),
    shareFields: { notes: shareFields.notes === true, checkIns: shareFields.checkIns === true },
    commentsEnabled,
    active,
    deactivatesAt,
    createdAt,
  };
}

/** Every event under `raceEvents/{athleteId}`, newest race first. */
export function eventsFromValue(athleteId: string, value: unknown): RaceEvent[] {
  if (!isRecord(value)) return [];
  const events = Object.entries(value).flatMap(([id, raw]) => {
    const event = eventFromValue(athleteId, id, raw);
    return event ? [event] : [];
  });
  return sortRaceEvents(events);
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

/** The check-ins under one event, in time order. */
export function checkInsFromValue(value: unknown): CheckIn[] {
  if (!isRecord(value)) return [];
  const checkIns = Object.entries(value).flatMap(([id, raw]) => {
    const checkIn = checkInFromValue(id, raw);
    return checkIn ? [checkIn] : [];
  });
  return sortCheckIns(checkIns);
}

function commentFromValue(eventId: string, id: string, raw: unknown): RaceComment | null {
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
  return { id, eventId, authorName, text, status: status as RaceCommentStatus, createdAt };
}

/** The comments on one event, as the athlete sees them: visible and hidden, deleted ones left out, oldest first. */
export function commentsFromValue(eventId: string, value: unknown): RaceComment[] {
  if (!isRecord(value)) return [];
  const comments = Object.entries(value).flatMap(([id, raw]) => {
    const comment = commentFromValue(eventId, id, raw);
    return comment ? [comment] : [];
  });
  return ownerComments(comments);
}
