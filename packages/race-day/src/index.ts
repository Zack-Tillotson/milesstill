// Public API of @milesstill/race-day. Views take their data through RaceDayProvider; see README.md.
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
  type CheckInInput,
  type PublicRace,
  type PublicRaceCheckIn,
  type PublicRaceComment,
  type Race,
  type RaceComment,
  type RaceCommentStatus,
  type RaceLink,
} from "./model/records";
export { raceDayCallableNames, type RaceDayCallables } from "./contracts";
export { RaceFollowerError, type RaceFollowerErrorCode } from "./model/errors";
export { deactivationStatement, linkStatusOf, type LinkStatus } from "./model/deactivation";
export { formatDateKey, formatLocalDateTime, formatWeekdayDateKey } from "./model/dates";
export { FOLLOWER_REFRESH_MS, RACE_NO_LONGER_AVAILABLE, followerErrorMessage, validateCommentDraft } from "./model/followerForm";
export { newCheckInDraft, parseCheckInTime, validateCheckInDraft } from "./model/checkInForm";
export { MAX_RACE_NAME_LENGTH, draftFromRace, newRaceDraft, validateRaceDraft, type RaceDraft } from "./model/raceForm";
export { ownerComments, sortCheckIns } from "./model/ordering";
export type { RaceDayPorts, RaceDayPublicPorts, RaceFollowerPort, RacePort, SaveRaceEventInput, Unsubscribe } from "./ports";
export { RaceDayProvider, useRaceDayPorts, useRaceFollowerPort } from "./RaceDayProvider";
export { useRace, type RaceState } from "./hooks/useRace";
export { createMemoryRaceDayPorts, demoRace, demoRaceDay, type RaceDaySeed } from "./memory";
export { RaceEditorView, type RaceEditorViewProps } from "./views/RaceEditor/RaceEditorView";
export { RaceFollowerView } from "./views/RaceFollower/RaceFollowerView";
