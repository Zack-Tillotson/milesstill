// Race Day records (HLD sections 9.1, 9.2, 10.6; ADR-010, ADR-027). The owner has one race, and its date is the end of
// the plan. The follower page is the only unauthenticated surface. Followers reach it through a function with the link
// UUID, never by reading the database.
import type { DistanceUnit } from "@milesstill/core";
import type { DateKey } from "@milesstill/shared";

/** `race/{uid}`. The owner's one race. Written by the saveRaceEvent callable only. Check-ins are a child path (below). */
export type Race = {
  name: string;
  date: DateKey;
  /** Notes the owner writes. Followers see them only when the owner shares them. */
  notes?: string;
  /**
   * The unit this race is shown in, for everyone who views it (D-120). Absent: each viewer sees their own setting,
   * and a follower with no account sees miles.
   */
  units?: DistanceUnit;
  /** The race distance, in meters. Optional. */
  goalDistanceMetres?: number;
  /** The goal pace, in seconds per kilometer. It shows per mile when the race is in miles. Optional. */
  goalPaceSecondsPerKm?: number;
  /** The UUID v4 the owner shares offline. `raceLinks/{linkId}` maps it back to the owner (functions only). */
  linkId: string;
  /** What followers may see beyond the race name and date (the owner chooses, FR-011). */
  shareFields: { notes: boolean; checkIns: boolean };
  commentsEnabled: boolean;
  active: boolean;
  /** When the link stops working: one month after the race (OQ-09). Epoch milliseconds. */
  deactivatesAt: number;
  createdAt: number;
  updatedAt: number;
};

/** `race/{uid}/checkIns/{checkInId}`. Manual check-ins only (OQ-10). */
export type CheckIn = {
  id: string;
  /** Epoch milliseconds. */
  time: number;
  note: string;
  /** Where the owner is, in their own words, for example "Mile 18". Optional. */
  place?: string;
  position?: { lat: number; lng: number };
  source: "manual";
};

/** What the owner types for a check-in. The database adds the id and the source. */
export type CheckInInput = Pick<CheckIn, "time" | "note" | "place">;

export const RACE_COMMENT_STATUSES = ["visible", "hidden", "deleted"] as const;
export type RaceCommentStatus = (typeof RACE_COMMENT_STATUSES)[number];

/** `raceComments/{uid}/{commentId}`. Named, not anonymous (OQ-23). Functions write them; the owner reads them. */
export type RaceComment = {
  id: string;
  authorName: string;
  text: string;
  status: RaceCommentStatus;
  createdAt: number;
};

/** `raceLinks/{uuid}`. Functions only. It names the owner whose race the link shows. */
export type RaceLink = { athleteId: string };

/** What a follower sees. Built only by `projectPublicRace`, so no other field can leak. */
export type PublicRaceCheckIn = Pick<CheckIn, "id" | "time" | "note" | "place"> & { position?: CheckIn["position"] };
export type PublicRaceComment = Pick<RaceComment, "id" | "authorName" | "text" | "createdAt">;
export type PublicRace = {
  name: string;
  date: DateKey;
  notes?: string;
  /** The race's own unit, when the owner chose one. Followers see it whatever their own setting. */
  units?: DistanceUnit;
  /** The race distance. The goal pace is not public: it stays with the owner. */
  goalDistanceMetres?: number;
  commentsEnabled: boolean;
  checkIns: PublicRaceCheckIn[];
  comments: PublicRaceComment[];
};

/** The settings a save may change. Omitted keeps the stored value, null clears it (D-120). */
export type RaceSettingsInput = {
  units?: DistanceUnit | null;
  goalDistanceMetres?: number | null;
  goalPaceSecondsPerKm?: number | null;
};

/** The unit and goals a race holds. */
export type RaceSettings = Pick<Race, "units" | "goalDistanceMetres" | "goalPaceSecondsPerKm">;

/** The unit and goals of a race after a save. A field that comes back undefined is removed. */
export function mergeRaceSettings(stored: RaceSettings | undefined, input: RaceSettingsInput): RaceSettings {
  return {
    units: input.units === undefined ? stored?.units : (input.units ?? undefined),
    goalDistanceMetres: input.goalDistanceMetres === undefined ? stored?.goalDistanceMetres : (input.goalDistanceMetres ?? undefined),
    goalPaceSecondsPerKm: input.goalPaceSecondsPerKm === undefined ? stored?.goalPaceSecondsPerKm : (input.goalPaceSecondsPerKm ?? undefined),
  };
}

export const MAX_RACE_COMMENT_LENGTH = 1000;
export const MAX_AUTHOR_NAME_LENGTH = 60;

/**
 * The public view of the race: only the fields the owner chose to share, only visible comments.
 * The owner's id, the link id, and the deactivation time are never included.
 */
export function projectPublicRace(race: Race, checkIns: readonly CheckIn[], comments: readonly RaceComment[]): PublicRace {
  return {
    name: race.name,
    date: race.date,
    ...(race.shareFields.notes && race.notes ? { notes: race.notes } : {}),
    ...(race.units ? { units: race.units } : {}),
    ...(race.goalDistanceMetres !== undefined ? { goalDistanceMetres: race.goalDistanceMetres } : {}),
    commentsEnabled: race.commentsEnabled,
    checkIns: race.shareFields.checkIns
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
 * so the link works through that whole day. A race on 2027-01-31 deactivates at the start of 2027-03-01.
 */
export function raceDeactivationAt(raceDate: DateKey): number {
  const { year, month, day } = addOneMonth(raceDate);
  return Date.UTC(year, month, day + 1);
}

/** The link works while the owner has not deactivated it and the deactivation time has not passed. */
export function isRaceLinkLive(race: Pick<Race, "active" | "deactivatesAt">, now: number): boolean {
  return race.active && now < race.deactivatesAt;
}

/** Followers may comment only while the link is live and the owner has not turned commenting off. */
export function canPostRaceComment(race: Pick<Race, "active" | "deactivatesAt" | "commentsEnabled">, now: number): boolean {
  return race.commentsEnabled && isRaceLinkLive(race, now);
}

/** A follower's name and comment must each have text, within their length limits. */
export function isValidRaceComment(authorName: unknown, text: unknown): boolean {
  if (typeof text !== "string" || typeof authorName !== "string") return false;
  const name = authorName.trim();
  const body = text.trim();
  return name.length >= 1 && name.length <= MAX_AUTHOR_NAME_LENGTH && body.length >= 1 && body.length <= MAX_RACE_COMMENT_LENGTH;
}
