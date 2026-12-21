// The errors a follower sees from the public page. The Firebase adapter maps the function's error codes to these.

export type RaceFollowerErrorCode = "not-found" | "rate-limited" | "comments-off" | "invalid" | "unavailable";

/** The link is not live (off, or past its end date), or the race does not exist. Both look the same to a follower. */
export class RaceFollowerError extends Error {
  readonly code: RaceFollowerErrorCode;

  constructor(code: RaceFollowerErrorCode, message: string = code) {
    super(message);
    this.name = "RaceFollowerError";
    this.code = code;
  }
}
