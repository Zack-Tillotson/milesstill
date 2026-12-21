// The Cloud Functions for Miles Still (HLD section 8, ADR-013). Each export is one callable named in a
// domain contract. The bodies are stubs until their implementations land; access and input checks run first.
export { submitApplication, decideApplication, setRoles, setStatus } from "./callables/identity";
export { createInvitation, revokeInvitation, getInvitationPreview, acceptInvitation } from "./callables/coaching";
export { savePlan, assignPlan } from "./callables/training";
export { connectGarmin, disconnectGarmin } from "./callables/garmin";
export { saveRaceEvent, setCommenting, hideComment, postRaceComment, getRacePublic } from "./callables/raceDay";
