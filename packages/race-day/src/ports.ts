// The data Race Day views need, as interfaces (feature guide section 2). packages/firebase implements them;
// ./memory implements them for stories and tests. Reads that change take a callback and return an unsubscribe.
import type { RaceDayCallables } from "./contracts";
import type { CheckIn, CheckInInput, PublicRace, Race, RaceComment, RaceCommentStatus } from "./model/records";

export { RaceFollowerError, type RaceFollowerErrorCode } from "./model/errors";

export type Unsubscribe = () => void;

/** The owner's save input, as the callable takes it. */
export type SaveRaceEventInput = RaceDayCallables["saveRaceEvent"]["input"];

/** The owner's view of their one race, its check-ins and its comments. Signed in. */
export type RacePort = {
  /** The owner's race, or null when none is saved yet. */
  get(athleteId: string): Promise<Race | null>;
  /**
   * Creates or updates the race through `saveRaceEvent`. Creating mints the link. Saving also sets the plan's end to the
   * race date, when there is a plan.
   */
  save(input: SaveRaceEventInput): Promise<Race>;
  /** Turns follower commenting on or off through `setCommenting`. */
  setCommenting(commentsEnabled: boolean): Promise<{ commentsEnabled: boolean }>;
  /** The race's check-ins, in time order. */
  subscribeCheckIns(athleteId: string, onChange: (checkIns: CheckIn[]) => void, onError?: (error: Error) => void): Unsubscribe;
  /** Writes a manual check-in directly to the database (OQ-10). */
  addCheckIn(athleteId: string, input: CheckInInput): Promise<CheckIn>;
  /** Follower comments, including hidden ones, in the order they were written. */
  subscribeComments(athleteId: string, onChange: (comments: RaceComment[]) => void, onError?: (error: Error) => void): Unsubscribe;
  /** Shows or hides a comment through `hideComment`. */
  hideComment(commentId: string, status: "visible" | "hidden"): Promise<{ status: RaceCommentStatus }>;
};

/** The follower's view. Public: no sign-in, only the link id. */
export type RaceFollowerPort = {
  /** The shared race, through `getRacePublic`. Throws a RaceFollowerError when the link is not live. */
  getPublic(linkId: string): Promise<PublicRace>;
  /** A named comment, through `postRaceComment`. Throws a RaceFollowerError when it does not post. */
  postComment(input: { linkId: string; authorName: string; text: string }): Promise<{ commentId: string; createdAt: number }>;
};

/** Everything the owner's Race Day page needs. */
export type RaceDayPorts = { race: RacePort; follower: RaceFollowerPort };

/** What the public follower page needs. It has no owner ports. */
export type RaceDayPublicPorts = Pick<RaceDayPorts, "follower">;
