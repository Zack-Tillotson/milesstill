// Public API of @milesstill/garmin. See README.md for what this package owns.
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
export { KEY_EXPIRY_WARNING_DAYS, formatDay, formatWhen, keyExpiry, parseGarminStatus, stateOf, type KeyExpiry } from "./model/connection";
export { garminCallableNames, type GarminCallables } from "./contracts";
export type { GarminConnectionPort, GarminPorts, GarminStatusPort } from "./ports";
export { GarminProvider, useGarminPorts } from "./GarminProvider";
export { createMemoryGarminPorts, demoGarmin, DEMO_NOW, DEMO_ATHLETE_ID, type GarminMemorySeed } from "./memory";
export { GarminView } from "./views/Garmin/GarminView";
export { GarminStatusView } from "./views/GarminStatus/GarminStatusView";
export {
  createGarminClient,
  GARMIN_BASE_URL,
  GarminAuthError,
  GarminError,
  GarminHttpError,
  GarminNetworkError,
  GarminRateLimitError,
  isRetryable,
  withRetry,
  type ActivitySearchQuery,
  type GarminClient,
  type GarminToken,
  type RetryOptions,
} from "./client";
export type * from "./client/types";
export {
  createGarminActivitySource,
  matchByDay,
  planImport,
  toImportedActivity,
  type GarminActivitySource,
  type GarminImportedActivity,
  type ImportPlan,
  type PlanImportInput,
  type PlannedImport,
  type RunLogInput,
} from "./source";
