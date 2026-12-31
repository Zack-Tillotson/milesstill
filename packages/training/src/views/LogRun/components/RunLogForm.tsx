"use client";

import { useState, type FormEvent } from "react";
import { Alert, Anchor, Button, Group, Stack, TextInput } from "@mantine/core";
import { ErrorState, PageHeader, formatDistance, formatDuration, icons } from "@milesstill/core";
import type { DateKey } from "@milesstill/shared";
import { RunLogFields, type RunLogForm as Values } from "../../../components/RunLogFields/RunLogFields";
import { WORKOUT_TYPE_LABELS } from "../../../model/labels";
import { hasErrors, validateRunLog, type LogErrors } from "../../../model/logValidation";
import type { CreateLogInput } from "../../../model/runLog";
import type { PlannedWorkout, RunLog } from "../../../model/records";
import type { DiaryPort, LogPort } from "../../../ports";
import { notesFromForm } from "../../../model/notes";
import { formatLongDate } from "../../../model/week";
import { useUnits } from "@milesstill/identity";

type Props = {
  athleteId: string;
  logs: LogPort;
  /** Where the feeling and comment go: the day's diary entry, apart from the run. */
  diary: DiaryPort;
  /** Today, so the date field and validation agree with the page. */
  today: DateKey;
  workout: PlannedWorkout | null;
  /** A workout id was given but no such workout exists. The run can still be logged without it. */
  workoutMissing: boolean;
  backHref?: string;
  onSaved?: (log: RunLog) => void;
};

// The log form itself. It is mounted once per workout, so a new workout starts with fresh values.
export function RunLogForm({ athleteId, logs, diary, today, workout, workoutMissing, backHref, onSaved }: Props) {
  const { units } = useUnits();
  const [date, setDate] = useState<DateKey>(workout?.date ?? today);
  const [values, setValues] = useState<Values>({
    distanceMetres: workout?.distanceMetres ?? null,
    durationSeconds: workout?.durationSeconds ?? null,
    zone: workout?.zone ?? null,
    feeling: null,
    comment: "",
  });
  const [errors, setErrors] = useState<LogErrors>({});
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [notesError, setNotesError] = useState<string | null>(null);
  const [saved, setSaved] = useState<RunLog | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    const formErrors = validateRunLog({ date, ...values }, today);
    setErrors(formErrors);
    if (hasErrors(formErrors)) return;

    const input: CreateLogInput = {
      athleteId,
      date,
      distanceMetres: values.distanceMetres ?? 0,
      durationSeconds: values.durationSeconds ?? 0,
    };
    if (workout) {
      input.plannedWorkoutId = workout.id;
      input.matchedBy = "athlete";
    }
    if (values.zone !== null) input.zone = values.zone;

    setSaving(true);
    setSaveError(null);
    setNotesError(null);
    let log: RunLog;
    try {
      log = await logs.createLog(input);
    } catch {
      setSaveError("The run was not saved. Check your connection and try again.");
      setSaving(false);
      return;
    }
    // The run exists from here, so the form is done: a second try would log the same run again. How it felt and the comment
    // are the day's notes, kept apart from the run, and a failure to save them is its own message.
    setSaved(log);
    onSaved?.(log);
    // Nothing typed leaves any earlier notes alone.
    const dayNotes = notesFromForm({ feeling: values.feeling, comment: values.comment, attachments: [] });
    if (dayNotes) {
      try {
        await diary.save(athleteId, date, dayNotes);
      } catch {
        setNotesError("Your run is saved, but how it felt was not. Add it from the run on your Training page.");
      }
    }
    setSaving(false);
  }

  return (
    <Stack gap="lg">
      <PageHeader
        title="Log a run"
        description="Distance and time are enough to save. The rest is optional."
        back={backHref ? <Anchor href={backHref} size="sm">Back to this week</Anchor> : undefined}
      />

      {workout ? (
        <Alert variant="light" color="gray" icon={<icons.plannedRun aria-hidden="true" size={20} weight="duotone" />} title={workout.title}>
          {WORKOUT_TYPE_LABELS[workout.type]} on {formatLongDate(workout.date)}.
          {workout.distanceMetres !== undefined ? ` Planned ${formatDistance(workout.distanceMetres, units)}` : ""}
          {workout.durationSeconds !== undefined ? ` in about ${formatDuration(workout.durationSeconds)}` : ""}.
        </Alert>
      ) : null}
      {workoutMissing ? (
        <Alert variant="light" color="warning" title="Planned run not found">
          That planned run is no longer in your plan. You can still log the run on its own.
        </Alert>
      ) : null}

      {saved ? (
        <Alert role="status" variant="light" color="success" icon={<icons.success color="currentColor" aria-hidden="true" size={20} weight="duotone" />} title="Run saved">
          Your run on {formatLongDate(saved.date)} is logged.
        </Alert>
      ) : null}

      {notesError ? (
        <Alert role="alert" variant="light" color="warning" title="Notes not saved">
          {notesError}
        </Alert>
      ) : null}

      <form onSubmit={submit} noValidate>
        <Stack gap="lg" maw={560}>
          <TextInput
            label="Date"
            type="date"
            required
            value={date}
            max={today}
            onChange={(event) => setDate(event.currentTarget.value)}
            error={errors.date}
          />
          <RunLogFields value={values} onChange={setValues} errors={errors} disabled={saving || saved !== null} unit={units} />

          {saveError ? <ErrorState message={saveError} /> : null}

          <Group>
            {/* Once saved, the form is done: a second tap would log the same run again. */}
            <Button type="submit" size="lg" loading={saving} disabled={saving || saved !== null}>
              Save run
            </Button>
          </Group>
        </Stack>
      </form>
    </Stack>
  );
}

