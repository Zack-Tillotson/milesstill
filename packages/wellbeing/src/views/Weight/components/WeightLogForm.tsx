"use client";

import { useState } from "react";
import { Alert, Button, Group, NumberInput, Stack, Text, TextInput } from "@mantine/core";
import { isDateKey, type DateKey } from "@milesstill/shared";
import { kgFromPoundsOunces, poundsAndOunces, weightError } from "../../../model/weight";

type Props = {
  /** The weigh-ins in the window, in kilograms, by day. */
  weights: ReadonlyMap<DateKey, number>;
  /** The first day that can be logged: the window the chart reads. */
  from: DateKey;
  /** The last day that can be logged, and the day the form starts on. */
  today: DateKey;
  /** Saves a day's weight in kilograms, or clears the day when null. Rejects when the save fails. */
  onSave: (date: DateKey, kg: number | null) => Promise<void>;
};

type Fields = { pounds: number | string; ounces: number | string };

/** The fields for a day: its weigh-in as pounds and ounces, or blank when it has none. A day with none is a gap, not 0. */
function fieldsFor(weights: ReadonlyMap<DateKey, number>, day: DateKey): Fields {
  const kg = weights.get(day);
  if (kg === undefined) return { pounds: "", ounces: "" };
  const { pounds, ounces } = poundsAndOunces(kg);
  return { pounds, ounces };
}

// Records one weigh-in on a day in the window, in pounds and ounces. A day with none starts blank, not at zero: a missing weigh-in
// is a gap on the chart. Blank ounces count as 0.
export function WeightLogForm({ weights, from, today, onSave }: Props) {
  const [day, setDay] = useState<DateKey>(today);
  const [fields, setFields] = useState<Fields>(() => fieldsFor(weights, today));
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const valid = kgFromPoundsOunces(fields.pounds, fields.ounces) !== null;
  const problem = weightError(fields.pounds, fields.ounces);
  const logged = weights.has(day);

  async function save(kg: number | null) {
    setSaving(true);
    setSaved(false);
    setError(null);
    try {
      await onSave(day, kg);
      if (kg === null) setFields({ pounds: "", ounces: "" });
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
        const kg = kgFromPoundsOunces(fields.pounds, fields.ounces);
        if (kg !== null) void save(kg);
      }}
    >
      <Group align="flex-start" gap="sm" wrap="wrap">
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
            setFields(fieldsFor(weights, next));
            setSaved(false);
            setError(null);
          }}
          style={{ flex: "1 1 160px", maxWidth: 220 }}
        />
        <NumberInput
          label="Pounds"
          description="Optional. Leave a day blank to skip it."
          value={fields.pounds}
          allowDecimal={false}
          allowNegative={false}
          rightSection="lb"
          disabled={saving}
          onChange={(pounds) => {
            setFields((current) => ({ ...current, pounds }));
            setSaved(false);
          }}
          style={{ flex: "1 1 130px", maxWidth: 170 }}
        />
        <NumberInput
          label="Ounces"
          description="0 to 15."
          value={fields.ounces}
          min={0}
          max={15}
          allowDecimal={false}
          allowNegative={false}
          rightSection="oz"
          disabled={saving}
          onChange={(ounces) => {
            setFields((current) => ({ ...current, ounces }));
            setSaved(false);
          }}
          style={{ flex: "1 1 110px", maxWidth: 140 }}
        />
      </Group>

      {problem ? <Text size="sm" c="error" role="alert">{problem}</Text> : null}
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
