"use client";

import { useState } from "react";
import { Stack } from "@mantine/core";
import { PageHeader } from "@milesstill/core";
import { useSession } from "@milesstill/identity";
import { dateKeyOf, type DateKey } from "@milesstill/shared";
import { RaceCountdown, type RaceSummary } from "../../components/RaceCountdown/RaceCountdown";
import { useAsyncValue } from "../../hooks/useData";
import { weekStartOf } from "../../model/week";
import { useTrainingPorts } from "../../TrainingProvider";
import { PlanProgressSection } from "./components/PlanProgressSection";
import { ThisWeekSection } from "./components/ThisWeekSection";

export type TrainingViewProps = {
  /** Opens a workout in full (`/app/workout/`). */
  detailHref?: (workoutId: string) => string;
  /** The link to log or edit a strength session on a day (D-123). */
  strengthHref?: (date: DateKey, sessionId?: string) => string;
  initialDate?: DateKey;
  /** The owner's race, from the Race Day data the app reads. It shows the countdown when there is one. */
  race?: RaceSummary | null;
};

// The owner's training on one page (FR-008, FR-010). The week comes first, because it is what the owner opens the page
// for: today and what is coming up. The plan's progress follows it. The plan's description is on the Plan page, not here.
export function TrainingView({ detailHref, strengthHref, initialDate, race }: TrainingViewProps) {
  const ports = useTrainingPorts();
  const session = useSession();
  const athleteId = session.uid;
  const plan = useAsyncValue(() => ports.plans.getPlan(athleteId), `plan|${athleteId}`);
  const [today] = useState<DateKey>(() => dateKeyOf(new Date()));
  // The week on show. This week and the plan's week strip both move it, so they are one navigation.
  const [anchor, setAnchor] = useState<DateKey>(initialDate ?? today);

  return (
    <Stack gap="xl">
      <PageHeader title="Training" />
      {race ? <RaceCountdown race={race} today={today} /> : null}
      <ThisWeekSection
        detailHref={detailHref}
        strengthHref={strengthHref}
        anchor={anchor}
        onAnchorChange={setAnchor}
        hasPlan={plan.data !== null && plan.data !== undefined}
      />
      <Stack component="section" gap="md" aria-label="Progress against the plan">
        <PlanProgressSection athleteId={athleteId} plan={plan.data} selectedWeekStart={weekStartOf(anchor)} onSelectWeek={(week) => setAnchor(week)} />
      </Stack>
    </Stack>
  );
}
