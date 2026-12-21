// Public API of @milestill/garmin. Nothing is built yet. See README.md for what this package owns.
export {
  FAILURE_REASON_MAX_LENGTH,
  GARMIN_STATES,
  canImport,
  nextGarminState,
  safeFailureReason,
  type GarminEvent,
  type GarminState,
  type GarminStatus,
} from "./model/records";
export { garminCallableNames, type GarminCallables } from "./contracts";
