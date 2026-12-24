"use client";

import { useState, type FormEvent } from "react";
import { Alert, Anchor, Button, Group, NumberInput, Stack, Text, TextInput } from "@mantine/core";
import { ConfirmButton, DurationField, ErrorState, HeartRateZonePicker, LoadingState, PageHeader } from "@milesstill/core";
import { useSession } from "@milesstill/identity";
import { dateKeyOf, isDateKey, type DateKey } from "@milesstill/shared";
import { useLiveValue } from "../../hooks/useData";
import { useTrainingPorts } from "../../TrainingProvider";
import type { HeartRateZone, StrengthSession } from "../../model/records";
import { STRENGTH_LIMITS, validateStrengthInput, type StrengthErrors } from "../../model/strength";

export type StrengthLogViewProps = {
  /** The day to log the session on. Defaults to today. */
  date?: DateKey;
  /** A session to edit. Without it the form logs a new one. */
  sessionId?: string;
  /** Where "back" goes, and where the athlete lands after saving. */
  backHref: string;
};

type Form = {
  date: string;
  name: string;
  durationSeconds: number | null;
  zone: HeartRateZone | null;
  totalSets: number | null;
  totalReps: number | null;
};

const blank = (date: DateKey): Form => ({ date, name: "", durationSeconds: null, zone: null, totalSets: null, totalReps: null });
const formOf = (session: StrengthSession): Form => ({
  date: session.date,
  name: session.name ?? "",
  durationSeconds: session.durationSeconds,
  zone: session.zone ?? null,
  totalSets: session.totalSets ?? null,
  totalReps: session.totalReps ?? null,
});

// Log a strength session by hand, or edit one the athlete logged (D-123, FR-025). A session needs a time. Everything else is
// optional, and there is no distance. A session that came from Garmin is changed in Garmin, so it cannot be edited here.
export function StrengthLogView({ date, sessionId, backHref }: StrengthLogViewProps) {
  const ports = useTrainingPorts();
  const { uid } = useSession();
  const [today] = useState<DateKey>(() => dateKeyOf(new Date()));
  const day = date ?? today;

  // To edit, read the session on its day. A new session needs no read.
  const existing = useLiveValue<StrengthSession[]>(
    (onData, onError) => (sessionId ? ports.strength.subscribe(uid, day, day, onData, onError) : () => undefined),
    sessionId ? `strength-edit|${uid}|${day}` : null,
  );
  const current = sessionId ? (existing.data ?? []).find((s) => s.id === sessionId) : undefined;

  if (sessionId && existing.loading) return <LoadingState label="Loading the session" />;
  if (sessionId && existing.error) return <ErrorState message="The session could not be loaded." onRetry={existing.retry} />;
  if (sessionId && !current) {
    return (
      <Stack gap="md">
        <PageHeader title="Strength session" back={<Anchor href={backHref}>Back</Anchor>} />
        <Text>That session was not found. It may have been removed.</Text>
      </Stack>
    );
  }
  if (current && current.source !== "manual") {
    return (
      <Stack gap="md">
        <PageHeader title={current.name ?? "Strength session"} back={<Anchor href={backHref}>Back</Anchor>} />
        <Text>This session came from Garmin, so it is changed in Garmin, not here.</Text>
      </Stack>
    );
  }
  return <StrengthForm key={current?.id ?? "new"} athleteId={uid} initial={current ? formOf(current) : blank(day)} current={current} backHref={backHref} />;
}

function StrengthForm({ athleteId, initial, current, backHref }: { athleteId: string; initial: Form; current?: StrengthSession; backHref: string }) {
  const ports = useTrainingPorts();
  const [form, setForm] = useState<Form>(initial);
  const [errors, setErrors] = useState<StrengthErrors>({});
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);
  const [saved, setSaved] = useState(false);
  const set = <K extends keyof Form>(key: K, value: Form[K]) => {
    setForm((f) => ({ ...f, [key]: value }));
    setSaved(false);
  };

  async function submit(event: FormEvent) {
    event.preventDefault();
    const dateOk = isDateKey(form.date);
    const check = validateStrengthInput({
      date: form.date,
      durationSeconds: form.durationSeconds,
      name: form.name,
      zone: form.zone,
      totalSets: form.totalSets,
      totalReps: form.totalReps,
    });
    const next: StrengthErrors = check.ok ? {} : { ...check.errors };
    if (!dateOk) next.date = "Enter the day of the session.";
    setErrors(next);
    if (Object.keys(next).length > 0 || form.durationSeconds === null) return;

    setSaving(true);
    setFailed(false);
    try {
      if (current) {
        await ports.strength.update(athleteId, current.date, current.id, {
          date: form.date,
          durationSeconds: form.durationSeconds,
          name: form.name.trim() || null,
          zone: form.zone,
          totalSets: form.totalSets,
          totalReps: form.totalReps,
        });
      } else {
        await ports.strength.create({
          athleteId,
          date: form.date,
          durationSeconds: form.durationSeconds,
          name: form.name,
          zone: form.zone,
          totalSets: form.totalSets,
          totalReps: form.totalReps,
        });
        setForm(blank(form.date));
      }
      setSaved(true);
    } catch {
      setFailed(true);
    } finally {
      setSaving(false);
    }
  }

  async function remove() {
    if (!current) return;
    setSaving(true);
    setFailed(false);
    try {
      await ports.strength.delete(athleteId, current.date, current.id);
      window.location.assign(backHref);
    } catch {
      setFailed(true);
      setSaving(false);
    }
  }

  return (
    <Stack gap="lg">
      <PageHeader
        title={current ? "Edit strength session" : "Add a strength session"}
        description="A session needs a time. Sets, reps and a zone are optional, and there is no distance."
        back={<Anchor href={backHref}>Back</Anchor>}
      />
      <form onSubmit={submit} noValidate>
        <Stack gap="md" maw={480}>
          <TextInput type="date" label="Day" required value={form.date} onChange={(e) => set("date", e.currentTarget.value)} error={errors.date} />
          <DurationField
            label="Time"
            required
            value={form.durationSeconds}
            onChange={(durationSeconds) => set("durationSeconds", durationSeconds)}
            error={errors.durationSeconds}
            description="Hours, minutes and seconds, for example 45:00"
          />
          <TextInput
            label="Name (optional)"
            description="For example Legs, or Upper body"
            value={form.name}
            onChange={(e) => set("name", e.currentTarget.value)}
            error={errors.name}
            maxLength={STRENGTH_LIMITS.nameMax}
          />
          <HeartRateZonePicker label="Heart-rate zone (optional)" value={form.zone} onChange={(zone) => set("zone", zone)} error={errors.zone} />
          <Group grow align="flex-start">
            <NumberInput
              label="Sets (optional)"
              min={0}
              max={STRENGTH_LIMITS.setsMax}
              allowDecimal={false}
              hideControls
              value={form.totalSets ?? ""}
              onChange={(value) => set("totalSets", typeof value === "number" ? value : null)}
              error={errors.totalSets}
            />
            <NumberInput
              label="Reps (optional)"
              min={0}
              max={STRENGTH_LIMITS.repsMax}
              allowDecimal={false}
              hideControls
              value={form.totalReps ?? ""}
              onChange={(value) => set("totalReps", typeof value === "number" ? value : null)}
              error={errors.totalReps}
            />
          </Group>

          {failed ? <ErrorState title="The session did not save" message="Check your connection and try again. Nothing was changed." /> : null}
          {saved ? (
            <Alert role="status" color="success" variant="light">
              {current ? "Saved." : "Logged."}{" "}
              <Anchor href={backHref}>Back to your training</Anchor>
            </Alert>
          ) : null}
          <Group justify="space-between">
            <Button type="submit" loading={saving}>
              {current ? "Save changes" : "Log session"}
            </Button>
            {current ? <ConfirmButton label="Remove session" confirmLabel="Remove it" onConfirm={remove} loading={saving} /> : null}
          </Group>
        </Stack>
      </form>
    </Stack>
  );
}
