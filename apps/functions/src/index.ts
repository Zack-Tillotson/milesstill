// The Cloud Functions for Miles Still (HLD section 8, ADR-013). Each export is one callable named in a
// domain contract. Each runs its access check, then its input check, then its work (see lib/callable.ts).
export { createAgentKey, listAgentKeys, revokeAgentKey } from "./callables/agentKeys";
export { savePlan, assignPlan, removePlan, deleteDraft } from "./callables/training";
export { connectGarmin, disconnectGarmin } from "./callables/garmin";
export { getAttachmentUrls } from "./callables/media";
// The HTTP API for agents (D-124, ADR-025). Hosting forwards /api/** to it.
export { api } from "./api/http";
export { saveRaceEvent, setCommenting, hideComment, postRaceComment, getRacePublic } from "./callables/raceDay";
// The scheduled Garmin import (FR-015, ADR-009). See triggers.ts.
export { importGarminActivities } from "./triggers";
