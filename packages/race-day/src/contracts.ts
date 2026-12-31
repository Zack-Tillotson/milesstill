// Callable contracts for Race Day (apps/functions implements them, packages/firebase calls them).
import type { DistanceUnit } from "@milesstill/core";
import type { DateKey } from "@milesstill/shared";
import type { PublicRace, Race, RaceComment } from "./model/records";

export type RaceDayCallables = {
  /**
   * Owner. Saves the owner's one race: creates it, or updates it. Creating mints the link UUID and sets the link active.
   * The plan's end date becomes the race date when the owner has a plan (ADR-027).
   */
  saveRaceEvent: {
    input: {
      name: string;
      date: DateKey;
      notes?: string;
      /** The unit for this race. Null clears it (each viewer's own setting applies). Omitted keeps what is stored. */
      units?: DistanceUnit | null;
      /** The race distance in meters. Null clears it. Omitted keeps what is stored. */
      goalDistanceMetres?: number | null;
      /** The goal pace in seconds per kilometer. Null clears it. Omitted keeps what is stored. */
      goalPaceSecondsPerKm?: number | null;
      /** What the followers see. Each choice left out keeps the stored one; a new race shares neither. */
      shareFields?: { notes?: boolean; checkIns?: boolean };
      commentsEnabled?: boolean;
      /** False deactivates the link. Its result is the same as the one-month expiry: the link stops working. */
      active?: boolean;
    };
    output: Race;
  };
  /** Owner. Turns follower commenting on or off (OQ-23). */
  setCommenting: { input: { commentsEnabled: boolean }; output: { commentsEnabled: boolean } };
  /** Owner. Hidden comments are not shown to followers. */
  hideComment: {
    input: { commentId: string; status: "visible" | "hidden" };
    output: { status: RaceComment["status"] };
  };
  /** Public, rate limited. A follower comments on a live link with a name they enter (OQ-23). */
  postRaceComment: {
    input: { linkId: string; authorName: string; text: string };
    output: { commentId: string; createdAt: number };
  };
  /** Public. Reads the follower page by link UUID. Returns only what the owner shared. */
  getRacePublic: { input: { linkId: string }; output: PublicRace };
};

export const raceDayCallableNames = [
  "saveRaceEvent",
  "setCommenting",
  "hideComment",
  "postRaceComment",
  "getRacePublic",
] as const satisfies readonly (keyof RaceDayCallables)[];
