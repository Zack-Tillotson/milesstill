"use client";

import { Group, Input, NumberInput } from "@mantine/core";

type Props = {
  /** Pounds and ounces as typed. Blank pounds means no weigh-in for the day: a gap, not a zero. */
  pounds: number | string;
  ounces: number | string;
  onPoundsChange: (value: number | string) => void;
  onOuncesChange: (value: number | string) => void;
  error?: string;
  disabled?: boolean;
};

// The weigh-in for one day, in pounds and ounces. The two fields share one label, so they read as one measurement.
export function WeightField({ pounds, ounces, onPoundsChange, onOuncesChange, error, disabled = false }: Props) {
  return (
    <Input.Wrapper label="Weight" error={error}>
      <Group gap="xs" wrap="nowrap" mt={4}>
        <NumberInput
          aria-label="Pounds"
          placeholder="None"
          value={pounds}
          allowDecimal={false}
          allowNegative={false}
          rightSection="lb"
          rightSectionWidth={36}
          disabled={disabled}
          onChange={onPoundsChange}
          w={130}
        />
        <NumberInput
          aria-label="Ounces"
          placeholder="0"
          value={ounces}
          min={0}
          max={15}
          allowDecimal={false}
          allowNegative={false}
          rightSection="oz"
          rightSectionWidth={36}
          disabled={disabled}
          onChange={onOuncesChange}
          w={110}
        />
      </Group>
    </Input.Wrapper>
  );
}
