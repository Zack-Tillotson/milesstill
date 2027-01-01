"use client";

import { NumberInput } from "@mantine/core";
import { DRINK_LIMITS } from "../../model/drinks";

type Props = {
  /** The count as typed: a number, or "" while the field is blank. Blank means no drinks were logged for the day. */
  value: number | string;
  onChange: (value: number | string) => void;
  error?: string;
  disabled?: boolean;
};

// The drinks for one day, as a whole number. It sits in the check-in row with the weight, so both fields take the same height.
export function DrinkField({ value, onChange, error, disabled = false }: Props) {
  return (
    <NumberInput
      label="Drinks"
      placeholder="None"
      value={value}
      min={0}
      max={DRINK_LIMITS.maxPerDay}
      allowDecimal={false}
      allowNegative={false}
      disabled={disabled}
      error={error}
      onChange={onChange}
      w={120}
    />
  );
}
