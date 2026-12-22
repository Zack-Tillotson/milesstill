"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Button, Group, Radio, Stack, Switch, Text, Textarea, TextInput, Title } from "@mantine/core";
import { DistanceField, DurationField, ErrorState, unitLabel, type DistanceUnit } from "@milesstill/core";
import { useUnits } from "@milesstill/identity";
import { draftFromEvent, newEventDraft, validateEventDraft, type EventDraft, type EventErrors } from "../../../model/eventForm";
import { paceForUnit, paceToSecondsPerKm } from "../../../model/goals";
import type { RaceEvent } from "../../../model/records";
import { useRaceDayPorts } from "../../../RaceDayProvider";

type Props = {
  /** Null for a new race. */
  event: RaceEvent | null;
  onSaved: (event: RaceEvent, created: boolean) => void;
};

// The race details and sharing switches, saved through saveRaceEvent (the function mints the link on create).
export function EventForm({ event, onSaved }: Props) {
  const { events } = useRaceDayPorts();
  // The race shows in its own unit when the athlete chose one, and in their own setting when not (D-120).
  const { units: viewerUnits } = useUnits();
  const [draft, setDraft] = useState<EventDraft>(() => (event ? draftFromEvent(event) : newEventDraft()));
  const [errors, setErrors] = useState<EventErrors>({});
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [failed, setFailed] = useState(false);

  // Turning comments off from the moderation switch also changes this switch. Follow the saved value.
  const commentsFromServer = event?.commentsEnabled;
  useEffect(() => {
    if (commentsFromServer !== undefined) setDraft((d) => ({ ...d, commentsEnabled: commentsFromServer }));
  }, [commentsFromServer]);

  const unit: DistanceUnit = draft.units ?? viewerUnits;
  // The goal pace is stored per kilometer; the field shows it per the unit the race is in.
  const goalPaceInUnit = draft.goalPaceSecondsPerKm === null ? null : paceForUnit(draft.goalPaceSecondsPerKm, unit);

  const set = <K extends keyof EventDraft>(key: K, value: EventDraft[K]) => {
    setDraft((d) => ({ ...d, [key]: value }));
    setSaved(false);
  };

  async function submit(submitEvent: FormEvent) {
    submitEvent.preventDefault();
    const check = validateEventDraft(draft);
    if (!check.ok) {
      setErrors(check.errors);
      return;
    }
    setErrors({});
    setSaving(true);
    setSaved(false);
    setFailed(false);
    try {
      const result = await events.save(event ? { eventId: event.id, ...check.value } : check.value);
      setDraft(draftFromEvent(result));
      setSaved(true);
      onSaved(result, event === null);
    } catch {
      setFailed(true);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate>
      <Stack gap="md">
        <Title order={2} size="h3">
          Race details
        </Title>
        <TextInput
          label="Race name"
          value={draft.name}
          onChange={(e) => set("name", e.currentTarget.value)}
          error={errors.name}
          required
          maxLength={120}
        />
        <TextInput
          type="date"
          label="Race date"
          value={draft.date}
          onChange={(e) => set("date", e.currentTarget.value)}
          error={errors.date}
          required
        />
        <Textarea
          label="Coach notes"
          description="Written by your coach. Followers see these only if you share them below."
          value={draft.coachNotes}
          onChange={(e) => set("coachNotes", e.currentTarget.value)}
          error={errors.coachNotes}
          autosize
          minRows={3}
        />

        <Title order={2} size="h3" mt="sm">
          Distances
        </Title>
        <Radio.Group
          label="Show this race in"
          description="Everyone who views the race sees this unit, followers included. Mine uses your own setting."
          value={draft.units ?? "mine"}
          onChange={(value) => set("units", value === "mi" || value === "km" ? value : null)}
        >
          <Group mt="xs" gap="lg">
            <Radio value="mine" label={`Mine (${unitLabel(viewerUnits)})`} />
            <Radio value="mi" label="Miles" />
            <Radio value="km" label="Kilometers" />
          </Group>
        </Radio.Group>
        <DistanceField
          label="Race distance (optional)"
          unit={unit}
          value={draft.goalDistanceMetres}
          onChange={(meters) => set("goalDistanceMetres", meters)}
          error={errors.goalDistance}
        />
        <DurationField
          label="Goal pace (optional)"
          value={goalPaceInUnit}
          onChange={(seconds) => set("goalPaceSecondsPerKm", seconds === null ? null : paceToSecondsPerKm(seconds, unit))}
          error={errors.goalPace}
          description={`Minutes and seconds per ${unit === "mi" ? "mile" : "kilometer"}, for example 8:22`}
        />

        <Title order={2} size="h3" mt="sm">
          Sharing with followers
        </Title>
        <Switch
          label="Share coach notes"
          description="Followers see the coach notes above."
          checked={draft.shareNotes}
          onChange={(e) => set("shareNotes", e.currentTarget.checked)}
        />
        <Switch
          label="Share check-ins"
          description="Followers see the check-ins you post."
          checked={draft.shareCheckIns}
          onChange={(e) => set("shareCheckIns", e.currentTarget.checked)}
        />
        <Switch
          label="Followers can comment"
          description="Comments are named. You can hide any comment."
          checked={draft.commentsEnabled}
          onChange={(e) => set("commentsEnabled", e.currentTarget.checked)}
        />
        <Switch
          label="Link is on"
          description="Turn it off to stop followers opening the page. It stays off until you turn it on again."
          checked={draft.active}
          onChange={(e) => set("active", e.currentTarget.checked)}
        />

        {failed ? (
          <ErrorState title="The race did not save" message="Check your connection and try again. Nothing was changed." />
        ) : null}
        <Group justify="flex-end" gap="md">
          {saved ? (
            <Text role="status" c="dimmed">
              Saved
            </Text>
          ) : null}
          <Button type="submit" loading={saving}>
            {event ? "Save changes" : "Create race"}
          </Button>
        </Group>
      </Stack>
    </form>
  );
}
