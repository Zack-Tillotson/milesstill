// Public API of @milestill/race-day. Nothing is built yet. See README.md for what this package owns.
export {
  MAX_AUTHOR_NAME_LENGTH,
  MAX_RACE_COMMENT_LENGTH,
  RACE_COMMENT_STATUSES,
  canPostRaceComment,
  isRaceLinkLive,
  isValidRaceComment,
  projectPublicRace,
  raceDeactivationAt,
  type CheckIn,
  type PublicRace,
  type PublicRaceCheckIn,
  type PublicRaceComment,
  type RaceComment,
  type RaceCommentStatus,
  type RaceEvent,
  type RaceLink,
} from "./model/records";
export { raceDayCallableNames, type RaceDayCallables } from "./contracts";
