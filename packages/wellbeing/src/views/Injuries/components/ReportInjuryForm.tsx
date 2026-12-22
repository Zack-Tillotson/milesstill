"use client";

import { useState, type FormEvent } from "react";
import { Alert, Button, Group, Stack, Text, TextInput, Textarea } from "@mantine/core";
import { AttachmentPicker } from "@milesstill/media";
import { dateKeyOf, type DateKey } from "@milesstill/shared";
import { INJURY_LIMITS } from "../../../model/records";
import { hasErrors, validateReport, type InjuryErrors, type ReportForm } from "../../../model/injury";
import type { Injury } from "../../../model/records";
import type { InjuryPort } from "../../../ports";
import { SeverityPicker } from "../../../components/SeverityPicker/SeverityPicker";

type Props = {
  athleteId: string;
  injuries: InjuryPort;
  onReported: (injury: Injury) => void;
  onCancel: () => void;
};

// Report a new injury (FR-021): what it is, how it is now, when it started, and a note and photos if they help. The coach
// sees it as soon as it is saved.
export function ReportInjuryForm({ athleteId, injuries, onReported, onCancel }: Props) {
  const [today] = useState<DateKey>(() => dateKeyOf(new Date()));
  const [form, setForm] = useState<ReportForm>({ title: "", severity: null, startedOn: today, note: "", attachments: [] });
  const [errors, setErrors] = useState<InjuryErrors>({});
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    const found = validateReport(form, today);
    setErrors(found);
    if (hasErrors(found) || form.severity === null) return;
    setSaving(true);
    setSaveError(null);
    try {
      const injury = await injuries.report({
        title: form.title,
        severity: form.severity,
        startedOn: form.startedOn as DateKey,
        note: form.note,
        attachments: form.attachments,
      });
      onReported(injury);
    } catch {
      setSaveError("The injury was not saved. Check your connection and try again.");
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate aria-label="Report an injury">
      <Stack gap="md" maw={560}>
        <TextInput
          label="What is it?"
          description="For example, left calf or right knee."
          required
          value={form.title}
          maxLength={INJURY_LIMITS.maxTitleLength + 20}
          onChange={(event) => {
            const title = event.currentTarget.value;
            setForm((current) => ({ ...current, title }));
          }}
          error={errors.title}
          disabled={saving}
        />
        <SeverityPicker value={form.severity} onChange={(severity) => setForm((current) => ({ ...current, severity }))} error={errors.severity} disabled={saving} />
        <TextInput
          label="When did it start?"
          type="date"
          required
          value={form.startedOn}
          max={today}
          onChange={(event) => {
            const startedOn = event.currentTarget.value;
            setForm((current) => ({ ...current, startedOn }));
          }}
          error={errors.startedOn}
          disabled={saving}
          maw={220}
        />
        <Textarea
          label="Anything to add?"
          description={`How it started, what makes it worse. Up to ${INJURY_LIMITS.maxNoteLength.toLocaleString("en-GB")} characters.`}
          autosize
          minRows={2}
          value={form.note}
          onChange={(event) => {
            const note = event.currentTarget.value;
            setForm((current) => ({ ...current, note }));
          }}
          error={errors.note}
          disabled={saving}
        />
        <div>
          <Text size="sm" fw={500} mb={4}>
            Photos
          </Text>
          <AttachmentPicker athleteId={athleteId} value={form.attachments} onChange={(attachments) => setForm((current) => ({ ...current, attachments }))} disabled={saving} />
          {errors.attachments ? (
            <Text size="sm" c="error" mt={4} role="alert">
              {errors.attachments}
            </Text>
          ) : null}
        </div>
        <Text size="sm" c="dimmed">
          Your coach can see injuries and photos.
        </Text>
        {saveError ? (
          <Alert color="error" variant="light" role="alert">
            {saveError}
          </Alert>
        ) : null}
        <Group gap="sm">
          <Button type="submit" loading={saving}>
            Report injury
          </Button>
          <Button variant="default" onClick={onCancel} disabled={saving}>
            Cancel
          </Button>
        </Group>
      </Stack>
    </form>
  );
}
