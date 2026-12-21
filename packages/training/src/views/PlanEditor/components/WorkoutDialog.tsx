"use client";

import { useState } from "react";
import { Button, Group, Modal, Select, Stack, Text, TextInput, Textarea } from "@mantine/core";
import { ConfirmButton, DistanceField, DurationField, HeartRateZonePicker } from "@milestill/core";
import { WORKOUT_TYPE_LABELS } from "../../../model/labels";
import { formatDayMonth } from "../../../model/week";
import type { DateRange } from "../../../model/records";
import { WORKOUT_TYPES, isWorkoutType, type HeartRateZone } from "../../../model/records";
import { validateWorkout, type EditorWorkout } from "../../../model/planForm";
import type { WorkoutInput } from "../../../model/planEditor";

type Props = {
  heading: string;
  /** The workout as it starts. A workout with a key is an edit; without one it is an addition. */
  initial: WorkoutInput;
  /** The plan's dates, or null when they are not valid. */
  range: DateRange | null;
  onClose: () => void;
  onSave: (workout: WorkoutInput) => void;
  /** Given for an existing workout, so it can be removed. */
  onRemove?: () => void;
};

const TYPE_OPTIONS = WORKOUT_TYPES.map((type) => ({ value: type, label: WORKOUT_TYPE_LABELS[type] }));

// The form for one workout. It checks the fields when Save is pressed, and shows the messages next to them.
export function WorkoutDialog({ heading, initial, range, onClose, onSave, onRemove }: Props) {
  const [form, setForm] = useState<WorkoutInput>(initial);
  const [submitted, setSubmitted] = useState(false);
  const errors = validateWorkout(form, range);
  const hasErrors = Object.values(errors).some((m) => typeof m === "string");
  const show = (message: string | undefined) => (submitted ? message : undefined);

  function set<K extends keyof WorkoutInput>(field: K, value: WorkoutInput[K]) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  function save() {
    setSubmitted(true);
    if (hasErrors) return;
    onSave({ ...form, title: form.title.trim(), notes: form.notes.trim() });
  }

  return (
    <Modal opened onClose={onClose} title={heading} size="md" centered>
      <Stack gap="md">
        <TextInput
          label="Title"
          required
          value={form.title}
          onChange={(event) => set("title", event.currentTarget.value)}
          error={show(errors.title)}
        />
        <Select
          label="Type"
          data={TYPE_OPTIONS}
          value={form.type}
          onChange={(value) => {
            if (isWorkoutType(value)) set("type", value);
          }}
          allowDeselect={false}
          error={show(errors.type)}
        />
        <TextInput
          type="date"
          label="Date"
          description={range ? `Between ${formatDayMonth(range.from)} ${range.from.slice(0, 4)} and ${formatDayMonth(range.to)} ${range.to.slice(0, 4)}` : "Set the plan's dates first."}
          required
          value={form.date}
          min={range?.from}
          max={range?.to}
          onChange={(event) => set("date", event.currentTarget.value)}
          error={show(errors.date)}
        />
        <DistanceField
          label="Distance"
          value={form.distanceMetres}
          onChange={(metres) => set("distanceMetres", metres)}
          error={show(errors.distanceMetres)}
          description="Optional for a rest day. Otherwise add a distance or a time."
        />
        <DurationField
          label="Time"
          value={form.durationSeconds}
          onChange={(seconds) => set("durationSeconds", seconds)}
          error={show(errors.durationSeconds)}
        />
        <Stack gap="xs">
          <HeartRateZonePicker
            value={form.zone}
            onChange={(zone: HeartRateZone) => set("zone", zone)}
            error={show(errors.zone)}
          />
          {form.zone !== null ? (
            <Group>
              <Button variant="subtle" size="xs" onClick={() => set("zone", null)}>
                Clear the zone
              </Button>
            </Group>
          ) : null}
        </Stack>
        <Textarea
          label="Notes for the athlete"
          description="Optional. Shown under the workout."
          autosize
          minRows={2}
          value={form.notes}
          onChange={(event) => set("notes", event.currentTarget.value)}
          error={show(errors.notes)}
        />

        {submitted && hasErrors ? (
          <Text size="sm" c="error" role="alert">
            Fix the fields marked above before you save the workout.
          </Text>
        ) : null}

        <Group justify="space-between" wrap="wrap" gap="sm">
          {onRemove ? (
            <ConfirmButton label="Remove workout" confirmLabel="Yes, remove it" onConfirm={onRemove} variant="outline" />
          ) : (
            <span />
          )}
          <Group gap="sm">
            <Button variant="default" onClick={onClose}>
              Cancel
            </Button>
            <Button onClick={save}>Save workout</Button>
          </Group>
        </Group>
      </Stack>
    </Modal>
  );
}

/** The fields of a new workout on a day. The title starts empty, so the coach names it. */
export function newWorkoutInput(date: string): WorkoutInput {
  return { date, title: "", type: "easy", distanceMetres: null, durationSeconds: null, zone: null, notes: "" };
}

/** The fields of a stored workout in the editor, for the dialog. */
export function workoutInputOf(workout: EditorWorkout): WorkoutInput {
  return { ...workout };
}
