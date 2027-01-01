"use client";

import { useState } from "react";
import { Alert, Button, Group, NumberInput, Stack, Text, TextInput } from "@mantine/core";
import { isDateKey, type DateKey } from "@milesstill/shared";
import { DRINK_LIMITS, countFromInput, drinkError } from "../../../model/drinks";

type Props = {
  /** The days that are logged, by count, within the window the chart reads. */
  counts: ReadonlyMap<DateKey, number>;
  /** The first day that can be logged. The window starts here, so a day outside it is not on the chart. */
  from: DateKey;
  /** The last day that can be logged, and the day the form starts on. */
  today: DateKey;
  /** Saves a day's count, or clears the day when null. Rejects when the save fails. */
  onSave: (date: DateKey, count: number | null) => Promise<void>;
};

// Logs how many drinks the athlete had on one day in the window. It starts on today, with what is logged for it, or 0: a day
// with nothing logged counts as no drinks, so there is nothing to enter on a day without any.
export function DrinkLogForm({ counts, from, today, onSave }: Props) {
  const [day, setDay] = useState<DateKey>(today);
  const [value, setValue] = useState<number | string>(counts.get(today) ?? 0);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const valid = countFromInput(value) !== null;
  const problem = value === "" ? null : drinkError(value);
  const logged = counts.has(day);

  async function save(count: number | null) {
    setSaving(true);
    setSaved(false);
    setError(null);
    try {
      await onSave(day, count);
      if (count === null) setValue(0);
      setSaved(true);
    } catch {
      setError("Your drinks were not saved. Check your connection and try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Stack gap="sm" component="form" aria-label="Log drinks" onSubmit={(event) => { event.preventDefault(); if (valid) void save(countFromInput(value)); }}>
      <Group align="flex-end" gap="sm" wrap="wrap">
        <TextInput
          label="Day"
          type="date"
          value={day}
          min={from}
          max={today}
          disabled={saving}
          onChange={(event) => {
            const next = event.currentTarget.value;
            if (!isDateKey(next) || next < from || next > today) return;
            setDay(next);
            setValue(counts.get(next) ?? 0);
            setSaved(false);
            setError(null);
          }}
          style={{ flex: "1 1 160px", maxWidth: 220 }}
        />
        <NumberInput
          label="Drinks"
          description={`Whole number, 0 to ${DRINK_LIMITS.maxPerDay}. A day you do not log counts as 0.`}
          value={value}
          min={0}
          max={DRINK_LIMITS.maxPerDay}
          allowDecimal={false}
          allowNegative={false}
          disabled={saving}
          error={problem ?? undefined}
          onChange={(next) => {
            setValue(next);
            setSaved(false);
          }}
          style={{ flex: "1 1 120px", maxWidth: 160 }}
        />
      </Group>

      {error ? <Alert color="error" variant="light" role="alert">{error}</Alert> : null}
      {saved ? <Text size="sm" role="status">Drinks saved.</Text> : null}

      <Group gap="sm">
        <Button type="submit" loading={saving} disabled={!valid}>
          Save
        </Button>
        {logged ? (
          <Button variant="default" onClick={() => void save(null)} disabled={saving}>
            Clear this day
          </Button>
        ) : null}
      </Group>
    </Stack>
  );
}
