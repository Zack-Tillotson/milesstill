"use client";

import { Radio, Stack } from "@mantine/core";
import { SEVERITIES, SEVERITY_HINTS, SEVERITY_LABELS, type Severity } from "../../model/records";

type Props = {
  /** The chosen step, or null before the athlete chooses. */
  value: Severity | null;
  onChange: (value: Severity) => void;
  label?: string;
  error?: string;
  disabled?: boolean;
};

// How an injury is now, in three steps, each with a line on what it means. A radio group: Tab reaches it, arrow keys move.
export function SeverityPicker({ value, onChange, label = "How is it now?", error, disabled }: Props) {
  return (
    <Radio.Group value={value ?? ""} onChange={(next) => onChange(next as Severity)} label={label} error={error}>
      <Stack gap="xs" mt="xs">
        {SEVERITIES.map((severity) => (
          <Radio key={severity} value={severity} label={SEVERITY_LABELS[severity]} description={SEVERITY_HINTS[severity]} disabled={disabled} />
        ))}
      </Stack>
    </Radio.Group>
  );
}
