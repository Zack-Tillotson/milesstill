"use client";

import { useState } from "react";
import { Stack } from "@mantine/core";
import { ErrorState, LoadingState } from "@milesstill/core";
import { useSession } from "@milesstill/identity";
import { dateKeyOf } from "@milesstill/shared";
import { useAsyncValue } from "../../hooks/useData";
import { useTrainingPorts } from "../../TrainingProvider";
import type { RunLog } from "../../model/records";
import { RunLogForm } from "./components/RunLogForm";

export type LogRunViewProps = {
  /** The planned workout this run is for (`?w=`). The form starts from it, and the run is linked to it. */
  workoutId?: string;
  /** The athlete. Defaults to the signed-in user. */
  athleteId?: string;
  /** Where "Back to this week" goes. */
  backHref?: string;
  onSaved?: (log: RunLog) => void;
};

// Logs a standard run in under a minute (NFR-001). Date, distance and time, with the rest optional.
export function LogRunView({ workoutId, athleteId: athleteIdProp, backHref, onSaved }: LogRunViewProps) {
  const ports = useTrainingPorts();
  const session = useSession();
  const athleteId = athleteIdProp ?? session.uid;
  const [today] = useState(() => dateKeyOf(new Date()));

  const workout = useAsyncValue(
    () => (workoutId ? ports.plans.getWorkout(athleteId, workoutId) : Promise.resolve(null)),
    workoutId ? `workout|${athleteId}|${workoutId}` : null,
  );

  if (workoutId && workout.loading) return <LoadingState label="Loading the planned run" />;
  if (workoutId && workout.error) {
    return <ErrorState message="The planned run could not be loaded. Try again, or log the run without it." onRetry={workout.retry} />;
  }

  return (
    <Stack gap="lg">
      <RunLogForm
        key={workout.data?.id ?? "new"}
        athleteId={athleteId}
        logs={ports.logs}
        notes={ports.notes}
        today={today}
        workout={workout.data}
        workoutMissing={Boolean(workoutId) && workout.data === null}
        backHref={backHref}
        onSaved={onSaved}
      />
    </Stack>
  );
}
