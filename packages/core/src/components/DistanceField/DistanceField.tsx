"use client";

import { NumberInput, Text } from "@mantine/core";
import { distanceInputValue, unitToMetres } from "../../utils/distance";
import type { DistanceUnit } from "../../utils/format";

type Props = {
  label: string;
  /** Metres, the stored unit. */
  value: number | null;
  /** Called with metres. Null when the field is empty. */
  onChange: (metres: number | null) => void;
  /** The unit the athlete reads and types in. Defaults to km. */
  unit?: DistanceUnit;
  error?: string;
  required?: boolean;
  description?: string;
};

// A distance input. The value stored is metres, whatever unit the athlete types in.
export function DistanceField({ label, value, onChange, unit = "km", error, required, description }: Props) {
  return (
    <NumberInput
      label={label}
      // The unit is shown as a suffix, so the label carries it for screen readers too.
      aria-label={`${label} (${unit})`}
      description={description}
      error={error}
      required={required}
      value={distanceInputValue(value, unit) ?? ""}
      onChange={(next) => {
        if (next === "") onChange(null);
        else if (typeof next === "number") onChange(unitToMetres(next, unit));
      }}
      min={0}
      allowNegative={false}
      decimalScale={2}
      hideControls
      rightSection={
        <Text component="span" size="sm" c="dimmed" aria-hidden="true">
          {unit}
        </Text>
      }
      rightSectionWidth={44}
      rightSectionPointerEvents="none"
      inputMode="decimal"
    />
  );
}
