// Callable contracts for Race Day (apps/functions implements them, packages/firebase calls them).
import type { DistanceUnit } from "@milesstill/core";
import type { DateKey } from "@milesstill/shared";
import type { PublicRace, RaceComment, RaceEvent } from "./model/records";

export type RaceDayCallables = {
  /** Athlete. Creates or updates an event. Creating one mints the link UUID and sets the event active. */
  saveRaceEvent: {
    input: {
      eventId?: string;
      name: string;
      date: DateKey;
      coachNotes?: string;
      /** The unit for this race. Null clears it (each viewer's own setting applies). Omitted keeps what is stored. */
      units?: DistanceUnit | null;
      /** The race distance in metres. Null clears it. Omitted keeps what is stored. */
      goalDistanceMetres?: number | null;
      /** The goal pace in seconds per kilometre. Null clears it. Omitted keeps what is stored. */
      goalPaceSecondsPerKm?: number | null;
      shareFields: { notes: boolean; checkIns: boolean };
      commentsEnabled?: boolean;
      /** False deactivates the link. Its result is the same as the one-month expiry: the link stops working. */
      active?: boolean;
    };
    output: RaceEvent;
  };
  /** Athlete, for their own event. Turns follower commenting on or off (OQ-23). */
  setCommenting: { input: { eventId: string; commentsEnabled: boolean }; output: { commentsEnabled: boolean } };
  /** Athlete, for a comment on their own event. Hidden comments are not shown to followers. */
  hideComment: {
    input: { eventId: string; commentId: string; status: "visible" | "hidden" };
    output: { status: RaceComment["status"] };
  };
  /** Public, rate limited. A follower comments on a live link with a name they enter (OQ-23). */
  postRaceComment: {
    input: { linkId: string; authorName: string; text: string };
    output: { commentId: string; createdAt: number };
  };
  /** Public. Reads the follower page by link UUID. Returns only what the athlete shared. */
  getRacePublic: { input: { linkId: string }; output: PublicRace };
};

export const raceDayCallableNames = [
  "saveRaceEvent",
  "setCommenting",
  "hideComment",
  "postRaceComment",
  "getRacePublic",
] as const satisfies readonly (keyof RaceDayCallables)[];
