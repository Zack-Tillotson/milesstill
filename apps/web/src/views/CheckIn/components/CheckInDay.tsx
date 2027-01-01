"use client";

import { useEffect, useState } from "react";
import { Alert, Button, Group, Paper, Stack, Text, Title } from "@mantine/core";
import { useSession } from "@milesstill/identity";
import type { DateKey } from "@milesstill/shared";
import { DiaryFields, formatLongDate, useTrainingPorts, type DayNotes } from "@milesstill/training";
import { DrinkField, WeightField, drinkWindowStart, useWellbeingPorts } from "@milesstill/wellbeing";
import { changesFor, checkInErrors, draftFrom, hasCheckInErrors, type CheckInDraft, type CheckInErrors } from "../draft";
import { useSubscription } from "../useSubscription";

type Props = {
  /** The day this is. The parent keys the form by it, so another day starts a fresh form. */
  day: DateKey;
  today: DateKey;
};

type Saved = { kind: "saved" } | { kind: "failed"; sections: string[] } | null;

const SECTION_NAMES = ["the diary entry", "the drinks", "the weight"] as const;

/** Drinks and weight are kept for the last twelve weeks. A diary entry can be made on any day. */
const TREND_WEEKS = 12;

// One day's check-in (FR-020, FR-028, FR-029): how the day felt, the notes and photos, the drinks and the weight, and one Save for
// all of them. Each part is saved on its own, so a failure names the part that did not save and the rest are kept.
export function CheckInDay({ day, today }: Props) {
  const session = useSession();
  const athleteId = session.uid;
  const training = useTrainingPorts();
  const wellbeing = useWellbeingPorts();
  // A day older than the trend window keeps its diary entry, but its drinks and weight are read only.
  const inTrendWindow = day >= drinkWindowStart(today, TREND_WEEKS);

  const diary = useSubscription<Map<DateKey, DayNotes>>(
    (onData, onError) => training.diary.subscribe(athleteId, day, day, onData, onError),
    `check-in-diary|${athleteId}|${day}`,
  );
  const drinks = useSubscription<Map<DateKey, number>>(
    (onData, onError) => wellbeing.drinks.subscribe(athleteId, day, day, onData, onError),
    `check-in-drinks|${athleteId}|${day}`,
  );
  const weight = useSubscription<Map<DateKey, number>>(
    (onData, onError) => wellbeing.weight.subscribe(athleteId, day, day, onData, onError),
    `check-in-weight|${athleteId}|${day}`,
  );

  const [draft, setDraft] = useState<CheckInDraft | null>(null);
  const [errors, setErrors] = useState<CheckInErrors>({ notes: {} });
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState<Saved>(null);

  const loadError = diary.error ?? drinks.error ?? weight.error;
  const ready = diary.data !== undefined && drinks.data !== undefined && weight.data !== undefined;

  // The form starts from the stored day once all of it has arrived, and is then the athlete's: later changes to the stored
  // values, from another device, do not overwrite what is being typed.
  useEffect(() => {
    if (ready && draft === null) {
      setDraft(
        draftFrom({
          notes: diary.data?.get(day),
          drinks: drinks.data?.get(day),
          kg: weight.data?.get(day),
        }),
      );
    }
  }, [ready, draft, day, diary.data, drinks.data, weight.data]);

  if (loadError) {
    return (
      <Alert color="error" variant="light" role="alert">
        This day could not be loaded. Check your connection and try again.
      </Alert>
    );
  }
  if (!draft) {
    return <Text c="dimmed">Loading this day.</Text>;
  }

  const isToday = day === today;
  const heading = isToday ? `Today, ${formatLongDate(day)}` : formatLongDate(day);

  function update(next: CheckInDraft) {
    setDraft(next);
    setSaved(null);
  }

  async function save() {
    if (!draft || saving) return;
    const checked = checkInErrors(draft);
    // Outside the trend window the drinks and weight are not written, so they are not checked either.
    const found = inTrendWindow ? checked : { ...checked, drinks: undefined, weight: undefined };
    setErrors(found);
    if (hasCheckInErrors(found)) return;
    const changes = changesFor(draft);
    setSaving(true);
    setSaved(null);
    const results = await Promise.allSettled([
      training.diary.save(athleteId, day, changes.notes),
      inTrendWindow ? wellbeing.drinks.save(day, changes.drinks) : Promise.resolve(),
      inTrendWindow ? wellbeing.weight.save(day, changes.kg) : Promise.resolve(),
    ]);
    const failed = SECTION_NAMES.filter((_, index) => results[index].status === "rejected");
    setSaving(false);
    setSaved(failed.length === 0 ? { kind: "saved" } : { kind: "failed", sections: failed });
  }

  return (
    <Paper component="section" withBorder p="md" radius="md" aria-labelledby="check-in-day-heading">
      <Stack gap="lg">
        <Title order={2} size="h3" id="check-in-day-heading">
          {heading}
        </Title>

        <DiaryFields
          athleteId={athleteId}
          value={draft.notes}
          onChange={(notes) => update({ ...draft, notes })}
          errors={errors.notes}
          disabled={saving}
        />

        <Stack gap="xs">
          <Text fw={600} size="sm">
            Drinks and weight
          </Text>
          <Group align="flex-start" gap="md" wrap="wrap">
            <DrinkField
              value={draft.drinks}
              onChange={(value) => update({ ...draft, drinks: String(value) })}
              error={errors.drinks}
              disabled={saving || !inTrendWindow}
            />
            <WeightField
              pounds={draft.pounds}
              ounces={draft.ounces}
              onPoundsChange={(value) => update({ ...draft, pounds: String(value) })}
              onOuncesChange={(value) => update({ ...draft, ounces: String(value) })}
              error={errors.weight}
              disabled={saving || !inTrendWindow}
            />
          </Group>
          {!inTrendWindow ? (
            <Text size="sm" c="dimmed">
              {`Drinks and weight are kept for the last ${TREND_WEEKS} weeks, so they cannot be changed for this day.`}
            </Text>
          ) : null}
        </Stack>

        {saved?.kind === "failed" ? (
          <Alert color="error" variant="light" role="alert">
            {`Not saved: ${saved.sections.join(", ")}. Check your connection and try again. The rest of the day was saved.`}
          </Alert>
        ) : null}

        <Group justify="space-between" align="center" wrap="wrap" gap="sm">
          <Text size="sm" c="dimmed" role="status">
            {saved?.kind === "saved" ? "Saved." : ""}
          </Text>
          <Button onClick={() => void save()} loading={saving}>
            Save the day
          </Button>
        </Group>
      </Stack>
    </Paper>
  );
}
