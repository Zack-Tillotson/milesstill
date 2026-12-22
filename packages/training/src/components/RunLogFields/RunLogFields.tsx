"use client";

import { Button, Group, Stack, Text, Textarea } from "@mantine/core";
import { DistanceField, DurationField, FeelingScale, HeartRateZonePicker, Num, unitLabel, type DistanceUnit } from "@milesstill/core";
import { isFeeling, type Feeling, type HeartRateZone } from "../../model/records";
import { formatPace } from "../../model/pace";
import type { LogErrors } from "../../model/logValidation";

/** The values a run log form holds. Empty optional fields are null or "". */
export type RunLogForm = {
  distanceMetres: number | null;
  durationSeconds: number | null;
  zone: HeartRateZone | null;
  feeling: Feeling | null;
  comment: string;
};

type Props = {
  value: RunLogForm;
  onChange: (next: RunLogForm) => void;
  errors?: LogErrors;
  disabled?: boolean;
  /** Show the feeling and comment. Left out when they are kept elsewhere, as notes on the day (see RunNotes). Default true. */
  withNotes?: boolean;
  /** The unit the distance is typed in, and the pace is worked out per. */
  unit: DistanceUnit;
};

// The fields every run log has: distance, time, zone, feeling and a comment. The pace is worked out from the
// first two and shown under them. Zone and feeling are optional.
export function RunLogFields({ value, onChange, errors = {}, disabled, withNotes = true, unit }: Props) {
  const pace = formatPace(value.distanceMetres ?? 0, value.durationSeconds ?? 0, unit);

  return (
    <Stack gap="md">
      <DistanceField
        label="Distance"
        required
        value={value.distanceMetres}
        onChange={(distanceMetres) => onChange({ ...value, distanceMetres })}
        error={errors.distanceMetres}
        description={unitLabel(unit)}
        unit={unit}
      />
      <DurationField
        label="Time"
        required
        value={value.durationSeconds}
        onChange={(durationSeconds) => onChange({ ...value, durationSeconds })}
        error={errors.durationSeconds}
        description="Hours, minutes and seconds, for example 47:10"
      />
      <Text size="sm" aria-live="polite">
        Pace{" "}
        <Num fw={700}>{pace ?? "not yet"}</Num>
      </Text>
      <HeartRateZonePicker
        label="Heart-rate zone (optional)"
        value={value.zone}
        onChange={(zone) => onChange({ ...value, zone })}
        error={errors.zone}
      />
      {withNotes ? (
        <>
        <Stack gap="xs">
          <FeelingScale
            label="How did it feel? (optional)"
            value={value.feeling}
            onChange={(feeling) => {
              if (isFeeling(feeling)) onChange({ ...value, feeling });
            }}
            error={errors.feeling}
          />
          {value.feeling !== null ? (
            <Group>
              <Button variant="subtle" size="xs" onClick={() => onChange({ ...value, feeling: null })} disabled={disabled}>
                Clear feeling
              </Button>
            </Group>
          ) : null}
        </Stack>
        <Textarea
          label="Comment (optional)"
          rows={3}
          autosize
          value={value.comment}
          onChange={(event) => onChange({ ...value, comment: event.currentTarget.value })}
          error={errors.comment}
          disabled={disabled}
        />
        </>
      ) : null}
    </Stack>
  );
}
