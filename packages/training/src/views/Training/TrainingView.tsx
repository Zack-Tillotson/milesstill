"use client";

import { Stack, Title } from "@mantine/core";
import { PageHeader } from "@milestill/core";
import { useSession } from "@milestill/identity";
import type { DateKey } from "@milestill/shared";
import { useAsyncValue } from "../../hooks/useData";
import { useTrainingPorts } from "../../TrainingProvider";
import { ProgressView } from "../Progress/ProgressView";
import { ThisWeekSection } from "./components/ThisWeekSection";

export type TrainingViewProps = {
  /** The athlete. Defaults to the signed-in user. */
  athleteId?: string;
  /** A read-only view: no links to log or edit a run. */
  readOnly?: boolean;
  logHref?: (workoutId: string) => string;
  editLogHref?: (logRef: string) => string;
  initialDate?: DateKey;
};

// The athlete's training on one page (FR-008, FR-010): this week's workouts as a list, then progress over the last
// twelve weeks. One route, two sections.
export function TrainingView({ athleteId: athleteIdProp, readOnly = false, logHref, editLogHref, initialDate }: TrainingViewProps) {
  const ports = useTrainingPorts();
  const session = useSession();
  const athleteId = athleteIdProp ?? session.uid;
  const plan = useAsyncValue(() => ports.plans.getActivePlan(athleteId), `plan|${athleteId}`);

  return (
    <Stack gap="xl">
      <PageHeader title="Training" description={plan.data ? plan.data.name : plan.loading ? undefined : "No plan is assigned yet."} />
      <ThisWeekSection
        athleteId={athleteId}
        readOnly={readOnly}
        logHref={logHref}
        editLogHref={editLogHref}
        initialDate={initialDate}
        hasPlan={plan.data !== null && plan.data !== undefined}
      />
      <Stack component="section" gap="md" aria-labelledby="progress-heading">
        <Title order={2} id="progress-heading" size="h2">
          Progress
        </Title>
        <ProgressView athleteId={athleteId} embedded />
      </Stack>
    </Stack>
  );
}
