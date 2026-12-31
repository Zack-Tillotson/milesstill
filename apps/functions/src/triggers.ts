// The scheduled Garmin import (FR-015, ADR-009). The wrapper is thin: it takes the event, builds the production deps,
// and calls the handler that tests can call directly.
import { onSchedule } from "firebase-functions/v2/scheduler";
import { productionDeps } from "./lib/deps";
import { importConnectedAthletes } from "./garmin/importConnected";

export const importGarminActivities = onSchedule({ schedule: "every 60 minutes", timeoutSeconds: 540 }, () =>
  importConnectedAthletes(productionDeps()).then(() => undefined),
);
