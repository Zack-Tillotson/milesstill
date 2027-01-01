"use client";

import { useState } from "react";
import { Alert, Button, Group, NumberInput, Stack, Text, TextInput } from "@mantine/core";
import type { DistanceUnit } from "@milesstill/core/units";
import { isDateKey, type DateKey } from "@milesstill/shared";
import { kgFromInput, shownWeight, weightError, weightUnitOf } from "../../../model/weight";

type Props = {
  /** The weigh-ins in the window, in kilograms, by day. */
  weights: ReadonlyMap<DateKey, number>;
  /** The first day that can be logged: the window the chart reads. */
  from: DateKey;
  /** The last day that can be logged, and the day the form starts on. */
  today: DateKey;
  /** The distance unit: pounds with miles, kilograms with kilometres. */
  unit: DistanceUnit;
  /** Saves a day's weight in kilograms, or clears the day when null. Rejects when the save fails. */
  onSave: (date: DateKey, kg: number | null) => Promise<void>;
};

// Records one weigh-in on a day in the window. A day with none starts blank, not at zero: a missing weigh-in is a gap on the chart.
export function WeightLogForm({ weights, from, today, unit, onSave }: Props) {
  const label = weightUnitOf(unit);
  const [day, setDay] = useState<DateKey>(today);
  const [value, setValue] = useState<number | string>(() => (weights.has(today) ? shownWeight(weights.get(today)!, unit) : ""));
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const valid = kgFromInput(value, unit) !== null;
  const logged = weights.has(day);

  async function save(kg: number | null) {
    setSaving(true);
    setSaved(false);
    setError(null);
    try {
      await onSave(day, kg);
      if (kg === null) setValue("");
      setSaved(true);
    } catch {
      setError("Your weight was not saved. Check your connection and try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Stack
      gap="sm"
      component="form"
      aria-label="Log weight"
      onSubmit={(event) => {
        event.preventDefault();
        const kg = kgFromInput(value, unit);
        if (kg !== null) void save(kg);
      }}
    >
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
            setValue(weights.has(next) ? shownWeight(weights.get(next)!, unit) : "");
            setSaved(false);
            setError(null);
          }}
          style={{ flex: "1 1 160px", maxWidth: 220 }}
        />
        <NumberInput
          label="Weight"
          description="Optional. Leave a day blank to skip it."
          value={value}
          decimalScale={1}
          allowNegative={false}
          rightSection={label}
          disabled={saving}
          error={weightError(value, unit) ?? undefined}
          onChange={(next) => {
            setValue(next);
            setSaved(false);
          }}
          style={{ flex: "1 1 140px", maxWidth: 180 }}
        />
      </Group>

      {error ? <Alert color="error" variant="light" role="alert">{error}</Alert> : null}
      {saved ? <Text size="sm" role="status">Weight saved.</Text> : null}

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
