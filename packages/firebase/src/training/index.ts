// The training ports over Firebase (HLD section 9). Reads and manual writes go to the database under the rules;
// drafts and assignment go through the callables (HLD section 8).
import type { TrainingPorts } from "@milesstill/training";
import { callTraining } from "../callables";
import type { DataDeps } from "../data";
import { buildTrainingPorts } from "./adapter";
import { realtimeStore } from "./store";

export function createTrainingPorts(deps: DataDeps): TrainingPorts {
  return buildTrainingPorts({
    store: realtimeStore(deps.db),
    savePlan: (input) => callTraining(deps.app, "savePlan", input),
    assignPlan: (input) => callTraining(deps.app, "assignPlan", input),
    removePlan: (input) => callTraining(deps.app, "removePlan", input),
    deleteDraft: (input) => callTraining(deps.app, "deleteDraft", input),
  });
}
