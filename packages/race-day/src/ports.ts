// The data Race Day views need, as interfaces (feature guide section 2). packages/firebase implements them;
// ./memory implements them for stories and tests. Reads that change take a callback and return an unsubscribe.
import type { RaceDayCallables } from "./contracts";
import type { CheckIn, CheckInInput, PublicRace, RaceComment, RaceCommentStatus, RaceEvent } from "./model/records";

export { RaceFollowerError, type RaceFollowerErrorCode } from "./model/errors";

export type Unsubscribe = () => void;

/** The athlete's save input, as the callable takes it (eventId is absent to create). */
export type SaveRaceEventInput = RaceDayCallables["saveRaceEvent"]["input"];

/** The athlete's view of their own events, check-ins and comments. Signed in. */
export type RaceEventPort = {
  /** Every event the athlete has, newest race first. */
  subscribeEvents(athleteId: string, onChange: (events: RaceEvent[]) => void, onError?: (error: Error) => void): Unsubscribe;
  /** One event, or null when there is none for this athlete. */
  getEvent(athleteId: string, eventId: string): Promise<RaceEvent | null>;
  /** Creates or updates an event through `saveRaceEvent`. Creating mints the link. */
  save(input: SaveRaceEventInput): Promise<RaceEvent>;
  /** Turns follower commenting on or off through `setCommenting`. */
  setCommenting(eventId: string, commentsEnabled: boolean): Promise<{ commentsEnabled: boolean }>;
  /** The check-ins of one event, in time order. */
  subscribeCheckIns(
    athleteId: string,
    eventId: string,
    onChange: (checkIns: CheckIn[]) => void,
    onError?: (error: Error) => void,
  ): Unsubscribe;
  /** Writes a manual check-in directly to the database (OQ-10). */
  addCheckIn(athleteId: string, eventId: string, input: CheckInInput): Promise<CheckIn>;
  /** Follower comments on one event, including hidden ones, in the order they were written. */
  subscribeComments(eventId: string, onChange: (comments: RaceComment[]) => void, onError?: (error: Error) => void): Unsubscribe;
  /** Shows or hides a comment through `hideComment`. */
  hideComment(eventId: string, commentId: string, status: "visible" | "hidden"): Promise<{ status: RaceCommentStatus }>;
};

/** The follower's view. Public: no sign-in, only the link id. */
export type RaceFollowerPort = {
  /** The shared race, through `getRacePublic`. Throws a RaceFollowerError when the link is not live. */
  getPublic(linkId: string): Promise<PublicRace>;
  /** A named comment, through `postRaceComment`. Throws a RaceFollowerError when it does not post. */
  postComment(input: { linkId: string; authorName: string; text: string }): Promise<{ commentId: string; createdAt: number }>;
};

/** Everything the athlete's Race Day pages need. */
export type RaceDayPorts = { events: RaceEventPort; follower: RaceFollowerPort };

/** What the public follower page needs. It has no athlete ports. */
export type RaceDayPublicPorts = Pick<RaceDayPorts, "follower">;
