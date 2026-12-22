"use client";

import { useState } from "react";
import { Button, Checkbox, Group, Modal, NumberInput, Select, Stack, Text, TextInput, Textarea } from "@mantine/core";
import { ConfirmButton, DistanceField, DurationField, HeartRateZonePicker } from "@milesstill/core";
import { WORKOUT_TYPE_LABELS } from "../../../model/labels";
import { formatDayMonth, weekdayIndex } from "../../../model/week";
import type { DateRange } from "../../../model/records";
import { WORKOUT_TYPES, isWorkoutType, type HeartRateZone } from "../../../model/records";
import { needsDistanceOrTime, validateWorkout, type EditorWorkout } from "../../../model/planForm";
import type { WorkoutInput } from "../../../model/planEditor";
import { MAX_REPEAT_WEEKS, WEEKDAY_NAMES, checkRepeat } from "../../../model/repeat";
import { isDateKey } from "@milesstill/shared";
import { useUnits } from "@milesstill/identity";

type Props = {
  heading: string;
  /** The workout as it starts. A workout with a key is an edit; without one it is an addition. */
  initial: WorkoutInput;
  /** The plan's dates, or null when they are not valid. */
  range: DateRange | null;
  /** Adding a workout can repeat it on other days and weeks. Editing one workout cannot. */
  repeatable?: boolean;
  onClose: () => void;
  /** One workout for an edit; one per date for an addition with repeats. */
  onSave: (workouts: WorkoutInput[]) => void;
  /** Given for an existing workout, so it can be removed. */
  onRemove?: () => void;
};

const TYPE_OPTIONS = WORKOUT_TYPES.map((type) => ({ value: type, label: WORKOUT_TYPE_LABELS[type] }));

// The form for one workout. It checks the fields when Save is pressed, and shows the messages next to them.
export function WorkoutDialog({ heading, initial, range, repeatable = false, onClose, onSave, onRemove }: Props) {
  const { units } = useUnits();
  const [form, setForm] = useState<WorkoutInput>(initial);
  const [submitted, setSubmitted] = useState(false);
  const [repeatDays, setRepeatDays] = useState<number[]>(() => (isDateKey(initial.date) ? [weekdayIndex(initial.date)] : []));
  const [repeatWeeks, setRepeatWeeks] = useState(1);
  const errors = validateWorkout(form, range);
  const repeat = repeatable ? checkRepeat(form.date, repeatDays, repeatWeeks, range) : null;
  const hasErrors = Object.values(errors).some((m) => typeof m === "string") || Boolean(repeat?.error);
  const show = (message: string | undefined) => (submitted ? message : undefined);
  const optionalDistance = needsDistanceOrTime(form.type)
    ? "Otherwise add a distance or a time."
    : "Optional for rest and cross training.";

  function set<K extends keyof WorkoutInput>(field: K, value: WorkoutInput[K]) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  function save() {
    setSubmitted(true);
    if (hasErrors) return;
    const clean = { ...form, title: form.title.trim(), notes: form.notes.trim() };
    if (!repeat) {
      onSave([clean]);
      return;
    }
    onSave(repeat.dates.map((date) => ({ ...clean, date })));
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
          unit={units}
          value={form.distanceMetres}
          onChange={(metres) => set("distanceMetres", metres)}
          error={show(errors.distanceMetres)}
          description={optionalDistance}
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

        {repeatable ? (
          <Stack gap="xs" aria-label="Repeat this workout">
            <Text fw={600} size="sm">Repeat</Text>
            <Checkbox.Group
              label="On these days"
              description="Each checked day gets this workout, in every week chosen below."
              value={repeatDays.map(String)}
              onChange={(values) => setRepeatDays(values.map(Number).sort((a, b) => a - b))}
            >
              <Group gap="sm" mt={4}>
                {WEEKDAY_NAMES.map((name, index) => (
                  <Checkbox key={name} value={String(index)} label={name} />
                ))}
              </Group>
            </Checkbox.Group>
            <NumberInput
              label="For how many weeks"
              description={`This week and the ones after it, up to ${MAX_REPEAT_WEEKS}.`}
              min={1}
              max={MAX_REPEAT_WEEKS}
              allowDecimal={false}
              value={repeatWeeks}
              onChange={(value) => setRepeatWeeks(Number(value) || 1)}
            />
            {repeat && !repeat.error && repeat.dates.length > 1 ? (
              <Text size="sm" c="dimmed">This adds {repeat.dates.length} workouts.</Text>
            ) : null}
            {repeat?.error && submitted ? (
              <Text size="sm" c="error">{repeat.error}</Text>
            ) : null}
          </Stack>
        ) : null}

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
            <Button onClick={save}>{repeat && repeat.dates.length > 1 ? `Save ${repeat.dates.length} workouts` : "Save workout"}</Button>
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

export type { EditorWorkout };
