"use client";

import { useState, type FormEvent } from "react";
import { Button, Group, Stack, TextInput, Title } from "@mantine/core";
import { ErrorState } from "@milesstill/core";
import { newCheckInDraft, validateCheckInDraft, type CheckInDraft, type CheckInErrors } from "../../../model/checkInForm";
import { useRaceDayPorts } from "../../../RaceDayProvider";

type Props = { athleteId: string; eventId: string };

// A manual check-in: the time (now unless changed), what is happening, and optional position text.
export function CheckInForm({ athleteId, eventId }: Props) {
  const { events } = useRaceDayPorts();
  const [draft, setDraft] = useState<CheckInDraft>(() => newCheckInDraft(Date.now()));
  const [errors, setErrors] = useState<CheckInErrors>({});
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);

  const set = <K extends keyof CheckInDraft>(key: K, value: string) => setDraft((d) => ({ ...d, [key]: value }));

  async function submit(submitEvent: FormEvent) {
    submitEvent.preventDefault();
    const check = validateCheckInDraft(draft, Date.now());
    if (!check.ok) {
      setErrors(check.errors);
      return;
    }
    setErrors({});
    setSaving(true);
    setFailed(false);
    try {
      await events.addCheckIn(athleteId, eventId, check.value);
      setDraft(newCheckInDraft(Date.now()));
    } catch {
      setFailed(true);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate>
      <Stack gap="sm">
        <Title order={3} size="h4">
          Add a check-in
        </Title>
        <TextInput
          type="datetime-local"
          label="Time"
          description="Set to now. Change it if the check-in happened earlier."
          value={draft.time}
          onChange={(e) => set("time", e.currentTarget.value)}
          error={errors.time}
        />
        <TextInput
          label="What is happening"
          placeholder="10 km, on pace"
          value={draft.note}
          onChange={(e) => set("note", e.currentTarget.value)}
          error={errors.note}
          required
        />
        <TextInput
          label="Position (optional)"
          placeholder="Mile 18"
          value={draft.place}
          onChange={(e) => set("place", e.currentTarget.value)}
          error={errors.place}
        />
        {failed ? <ErrorState title="The check-in did not save" message="Try again. Nothing was added." /> : null}
        <Group justify="flex-end">
          <Button type="submit" variant="light" loading={saving}>
            Add check-in
          </Button>
        </Group>
      </Stack>
    </form>
  );
}
