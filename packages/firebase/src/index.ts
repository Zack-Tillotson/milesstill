export { readFirebaseConfig, type FirebaseConfig, type FirebaseEnv } from "./config";
export { getFirebaseApp } from "./app";
export {
  describeSignInError,
  ensureProfileForUser,
  getFirebaseAuth,
  signInWithGoogle,
  signOutUser,
  subscribeToAuth,
} from "./auth";
export {
  ensureUserProfile,
  profileFromUser,
  userProfilePath,
  type AuthUserInfo,
  type ProfileStore,
  type UserProfile,
} from "./profile";
export { userRolesPath } from "./roles";
export { subscribeToRoles } from "./rolesSubscription";
export { subscribeToStatus } from "./statusSubscription";
export { dataDeps, callFunction, type DataDeps } from "./data";
export { createRaceDayPorts, createRaceDayPublicPorts } from "./race-day";
export * from "./paths";
export { callContract, callCoaching, callGarmin, callIdentity, callMedia, callRaceDay, callTraining } from "./callables";
export { createIdentityPorts } from "./identity";
export { createCoachingPorts, createCoachingPublicPorts } from "./coaching";
export { createMessagingPorts } from "./messaging";
export { createMediaPorts, mediaPortsOver, storageBackend, type MediaBackend } from "./media";
export { createWellbeingPorts, wellbeingPortsOver } from "./wellbeing";
export { createGarminPorts } from "./garmin";
export { createTrainingPorts } from "./training";
