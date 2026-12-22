// Draft data for the editor's stories that show an invalid plan. Kept out of the story file, which holds the stories.
import { addDays } from "@milesstill/shared";
import type { PlanDraft } from "../../model/records";

/** A copy of a draft with a blank name and one workout dated two weeks after the plan ends, so both fail validation. */
export function invalidDraftFor(draft: PlanDraft): PlanDraft {
  return {
    plan: { ...draft.plan, id: "draft-invalid", name: " " },
    workouts: {
      late: {
        id: "late",
        planId: "draft-invalid",
        athleteId: draft.plan.athleteId,
        date: addDays(draft.plan.endDate, 14),
        title: "Long run",
        type: "long",
        distanceMetres: 16000,
      },
    },
  };
}
