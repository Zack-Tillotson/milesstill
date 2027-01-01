"use client";

import { useState } from "react";
import { Stack } from "@mantine/core";
import { PageHeader } from "@milesstill/core";
import { useSession } from "@milesstill/identity";
import { dateKeyOf, type DateKey } from "@milesstill/shared";
import { RaceCountdown, type RaceSummary } from "../../components/RaceCountdown/RaceCountdown";
import { useAsyncValue } from "../../hooks/useData";
import { useTrainingPorts } from "../../TrainingProvider";
import { PlanProgressSection } from "./components/PlanProgressSection";
import { ThisWeekSection } from "./components/ThisWeekSection";

export type TrainingViewProps = {
  logHref?: (workoutId: string) => string;
  editLogHref?: (logRef: string) => string;
  /** The link to log or edit a strength session on a day (D-123). */
  strengthHref?: (date: DateKey, sessionId?: string) => string;
  initialDate?: DateKey;
  /** The owner's race, from the Race Day data the app reads. It shows the countdown when there is one. */
  race?: RaceSummary | null;
};

// The owner's training on one page (FR-008, FR-010). The week comes first, because it is what the owner opens the page
// for: today and what is coming up. The plan's progress follows it. The plan's description is on the Plan page, not here.
export function TrainingView({ logHref, editLogHref, strengthHref, initialDate, race }: TrainingViewProps) {
  const ports = useTrainingPorts();
  const session = useSession();
  const athleteId = session.uid;
  const plan = useAsyncValue(() => ports.plans.getPlan(athleteId), `plan|${athleteId}`);
  const [today] = useState<DateKey>(() => dateKeyOf(new Date()));

  return (
    <Stack gap="xl">
      <PageHeader title="Training" />
      {race ? <RaceCountdown race={race} today={today} /> : null}
      <ThisWeekSection
        logHref={logHref}
        editLogHref={editLogHref}
        strengthHref={strengthHref}
        initialDate={initialDate}
        hasPlan={plan.data !== null && plan.data !== undefined}
      />
      <Stack component="section" gap="md" aria-label="Progress against the plan">
        <PlanProgressSection athleteId={athleteId} plan={plan.data} logHref={logHref} editLogHref={editLogHref} strengthHref={strengthHref} />
      </Stack>
    </Stack>
  );
}
