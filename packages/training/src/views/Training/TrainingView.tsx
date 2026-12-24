"use client";

import { Stack, Title } from "@mantine/core";
import { PageHeader } from "@milesstill/core";
import { useSession } from "@milesstill/identity";
import type { DateKey } from "@milesstill/shared";
import { useAsyncValue } from "../../hooks/useData";
import { useTrainingPorts } from "../../TrainingProvider";
import { PlanProgressSection } from "./components/PlanProgressSection";
import { ThisWeekSection } from "./components/ThisWeekSection";

export type TrainingViewProps = {
  /** The athlete. Defaults to the signed-in user. */
  athleteId?: string;
  /** A read-only view: no links to log or edit a run. */
  readOnly?: boolean;
  logHref?: (workoutId: string) => string;
  editLogHref?: (logRef: string) => string;
  /** The link to log or edit a strength session on a day (D-123). */
  strengthHref?: (date: DateKey, sessionId?: string) => string;
  initialDate?: DateKey;
};

// The athlete's training on one page (FR-008, FR-010): progress over the whole plan at the top, then this week's
// workouts as a list.
export function TrainingView({ athleteId: athleteIdProp, readOnly = false, logHref, editLogHref, strengthHref, initialDate }: TrainingViewProps) {
  const ports = useTrainingPorts();
  const session = useSession();
  const athleteId = athleteIdProp ?? session.uid;
  const plan = useAsyncValue(() => ports.plans.getActivePlan(athleteId), `plan|${athleteId}`);

  return (
    <Stack gap="xl">
      <PageHeader title="Training" description={plan.data ? plan.data.name : plan.loading ? undefined : "No plan is assigned yet."} />
      <Stack component="section" gap="md" aria-labelledby="progress-heading">
        <Title order={2} id="progress-heading" size="h2">
          Progress
        </Title>
        <PlanProgressSection athleteId={athleteId} plan={plan.data} logHref={logHref} editLogHref={editLogHref} strengthHref={strengthHref} />
      </Stack>
      <ThisWeekSection
        athleteId={athleteId}
        readOnly={readOnly}
        logHref={logHref}
        editLogHref={editLogHref}
        strengthHref={strengthHref}
        initialDate={initialDate}
        hasPlan={plan.data !== null && plan.data !== undefined}
      />
    </Stack>
  );
}
