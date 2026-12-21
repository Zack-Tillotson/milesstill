// Race Day records (HLD sections 9.1, 9.2, 10.6; ADR-010). The follower page is the only unauthenticated
// surface. Followers reach it through a function with the link UUID, never by reading the database.
import type { DateKey } from "@milestill/shared";

/** `raceEvents/{athleteId}/{eventId}`. Written by the athlete. The check-ins are a child path (below). */
export type RaceEvent = {
  id: string;
  athleteId: string;
  name: string;
  date: DateKey;
  coachNotes?: string;
  /** The UUID v4 the athlete shares offline. `raceLinks/{linkId}` maps it back to the event (functions only). */
  linkId: string;
  /** What followers may see beyond the event name and date (the athlete chooses, FR-011). */
  shareFields: { notes: boolean; checkIns: boolean };
  commentsEnabled: boolean;
  active: boolean;
  /** When the link stops working: one month after the event (OQ-09). Epoch milliseconds. */
  deactivatesAt: number;
  createdAt: number;
};

/** `raceEvents/{athleteId}/{eventId}/checkIns/{checkInId}`. Manual check-ins only (OQ-10). */
export type CheckIn = {
  id: string;
  /** Epoch milliseconds. */
  time: number;
  note: string;
  /** Where the athlete is, in their own words, for example "Mile 18". Optional. */
  place?: string;
  position?: { lat: number; lng: number };
  source: "manual";
};

/** What the athlete types for a check-in. The database adds the id and the source. */
export type CheckInInput = Pick<CheckIn, "time" | "note" | "place">;

export const RACE_COMMENT_STATUSES = ["visible", "hidden", "deleted"] as const;
export type RaceCommentStatus = (typeof RACE_COMMENT_STATUSES)[number];

/** `raceComments/{eventId}/{commentId}`. Named, not anonymous (OQ-23). */
export type RaceComment = {
  id: string;
  eventId: string;
  authorName: string;
  text: string;
  status: RaceCommentStatus;
  createdAt: number;
};

/** `raceLinks/{uuid}`. Functions only. */
export type RaceLink = { athleteId: string; eventId: string };

/** What a follower sees. Built only by `projectPublicRace`, so no other field can leak. */
export type PublicRaceCheckIn = Pick<CheckIn, "id" | "time" | "note" | "place"> & { position?: CheckIn["position"] };
export type PublicRaceComment = Pick<RaceComment, "id" | "authorName" | "text" | "createdAt">;
export type PublicRace = {
  name: string;
  date: DateKey;
  coachNotes?: string;
  commentsEnabled: boolean;
  checkIns: PublicRaceCheckIn[];
  comments: PublicRaceComment[];
};

export const MAX_RACE_COMMENT_LENGTH = 1000;
export const MAX_AUTHOR_NAME_LENGTH = 60;

/**
 * The public view of a race event: only the fields the athlete chose to share, only visible comments.
 * Athlete id, link id, and the deactivation time are never included.
 */
export function projectPublicRace(event: RaceEvent, checkIns: readonly CheckIn[], comments: readonly RaceComment[]): PublicRace {
  return {
    name: event.name,
    date: event.date,
    ...(event.shareFields.notes && event.coachNotes ? { coachNotes: event.coachNotes } : {}),
    commentsEnabled: event.commentsEnabled,
    checkIns: event.shareFields.checkIns
      ? checkIns.map((c) => ({
          id: c.id,
          time: c.time,
          note: c.note,
          ...(c.place ? { place: c.place } : {}),
          ...(c.position ? { position: c.position } : {}),
        }))
      : [],
    comments: comments
      .filter((c) => c.status === "visible")
      .map((c) => ({ id: c.id, authorName: c.authorName, text: c.text, createdAt: c.createdAt })),
  };
}

/** The same calendar date one month later, with the day clamped to the end of a shorter month. */
function addOneMonth(key: DateKey): { year: number; month: number; day: number } {
  const [year, month1, day] = key.split("-").map(Number);
  const month = month1; // 0-based index of the next month
  const lastDay = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  return { year, month, day: Math.min(day, lastDay) };
}

/**
 * When the link deactivates: the start of the day after the same calendar date one month later, in UTC,
 * so the link works through that whole day. An event on 2027-01-31 deactivates at the start of 2027-03-01.
 */
export function raceDeactivationAt(eventDate: DateKey): number {
  const { year, month, day } = addOneMonth(eventDate);
  return Date.UTC(year, month, day + 1);
}

/** The link works while the athlete has not deactivated it and the deactivation time has not passed. */
export function isRaceLinkLive(event: Pick<RaceEvent, "active" | "deactivatesAt">, now: number): boolean {
  return event.active && now < event.deactivatesAt;
}

/** Followers may comment only while the link is live and the athlete has not turned commenting off. */
export function canPostRaceComment(event: Pick<RaceEvent, "active" | "deactivatesAt" | "commentsEnabled">, now: number): boolean {
  return event.commentsEnabled && isRaceLinkLive(event, now);
}

/** A follower's name and comment must each have text, within their length limits. */
export function isValidRaceComment(authorName: unknown, text: unknown): boolean {
  if (typeof text !== "string" || typeof authorName !== "string") return false;
  const name = authorName.trim();
  const body = text.trim();
  return name.length >= 1 && name.length <= MAX_AUTHOR_NAME_LENGTH && body.length >= 1 && body.length <= MAX_RACE_COMMENT_LENGTH;
}
