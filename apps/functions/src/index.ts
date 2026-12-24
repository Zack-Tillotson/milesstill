// The Cloud Functions for Miles Still (HLD section 8, ADR-013). Each export is one callable named in a
// domain contract. Each runs its access check, then its input check, then its work (see lib/callable.ts).
export { submitApplication, decideApplication, setRoles, setStatus } from "./callables/identity";
export { createInvitation, revokeInvitation, getInvitationPreview, acceptInvitation, endRelationship } from "./callables/coaching";
export { savePlan, assignPlan } from "./callables/training";
export { connectGarmin, disconnectGarmin } from "./callables/garmin";
export { getAttachmentUrls } from "./callables/media";
export { saveRaceEvent, setCommenting, hideComment, postRaceComment, getRacePublic } from "./callables/raceDay";
// Database triggers that keep the coach dashboard summaries current (FR-006), write in-app notifications (OQ-07),
// and the scheduled Garmin import (FR-015, ADR-009). See triggers.ts.
export {
  importGarminActivities,
  notifyOnComment,
  notifyOnInjuryUpdate,
  notifyOnMessage,
  notifyOnNote,
  refreshSummaryOnComment,
  refreshSummaryOnInjury,
  refreshSummaryOnStrength,
  refreshSummaryOnLog,
  refreshSummaryOnMessage,
  refreshSummaryOnRelationship,
  refreshSummaryOnWorkout,
} from "./triggers";
