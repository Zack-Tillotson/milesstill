"use client";

import { useState, type FormEvent } from "react";
import { Button, Select, Stack, Text } from "@mantine/core";
import type { DateKey } from "@milesstill/shared";
import { formatDistance } from "@milesstill/core";
import { RunLogFields, type RunLogForm as Values } from "../../../components/RunLogFields/RunLogFields";
import { WORKOUT_TYPE_LABELS } from "../../../model/labels";
import { hasErrors, validateRunLog, type LogErrors } from "../../../model/logValidation";
import type { LogPatch } from "../../../model/runLog";
import type { PlannedWorkout, RunLog } from "../../../model/records";
import { formatLongDate } from "../../../model/week";
import { useUnits } from "@milesstill/identity";

type Props = {
  log: RunLog;
  /** The planned runs on the log's day, for re-matching (FR-016). */
  dayWorkouts: PlannedWorkout[];
  today: DateKey;
  saving: boolean;
  onSave: (patch: LogPatch) => void;
};

// The editable values of a run, and the match to a planned run. It is mounted again after each save, so the
// fields always show what was stored.
export function ImportedRunForm({ log, dayWorkouts, today, saving, onSave }: Props) {
  const { units } = useUnits();
  const [values, setValues] = useState<Values>({
    distanceMetres: log.distanceMetres,
    durationSeconds: log.durationSeconds,
    zone: log.zone ?? null,
    feeling: log.feeling ?? null,
    comment: log.comment ?? "",
  });
  const [match, setMatch] = useState<string>(log.plannedWorkoutId ?? "");
  const [errors, setErrors] = useState<LogErrors>({});

  const runs = dayWorkouts.filter((workout) => workout.type !== "rest");

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formErrors = validateRunLog({ date: log.date, ...values }, today);
    setErrors(formErrors);
    if (hasErrors(formErrors)) return;

    const patch: LogPatch = {
      distanceMetres: values.distanceMetres ?? log.distanceMetres,
      durationSeconds: values.durationSeconds ?? log.durationSeconds,
      zone: values.zone,
    };
    // The athlete's match always wins over the date rule, so changing it is recorded as the athlete's choice.
    if ((match || undefined) !== (log.plannedWorkoutId || undefined)) {
      patch.plannedWorkoutId = match || null;
      patch.matchedBy = "athlete";
    }
    onSave(patch);
  }

  return (
    <form onSubmit={submit} noValidate>
      <Stack gap="lg" maw={560}>
        <RunLogFields value={values} onChange={setValues} errors={errors} disabled={saving} withNotes={false} unit={units} />

        {runs.length > 0 ? (
          <Select
            label="Planned run"
            description="Match this run to a planned run on the same day, or leave it unplanned."
            data={[
              { value: "", label: "Not matched to a planned run" },
              ...runs.map((workout) => ({
                value: workout.id,
                label: `${workout.title} (${WORKOUT_TYPE_LABELS[workout.type]}${
                  workout.distanceMetres !== undefined ? `, ${formatDistance(workout.distanceMetres, units)}` : ""
                })`,
              })),
            ]}
            value={match}
            onChange={(value) => setMatch(value ?? "")}
            allowDeselect={false}
            disabled={saving}
          />
        ) : (
          <Text size="sm" c="dimmed">
            No run was planned for {formatLongDate(log.date)}, so this run is unplanned.
          </Text>
        )}

        <Button type="submit" size="lg" loading={saving} disabled={saving} w="fit-content">
          Save changes
        </Button>
      </Stack>
    </form>
  );
}
