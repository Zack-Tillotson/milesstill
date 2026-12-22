"use client";

import { useState, type FormEvent } from "react";
import { Alert, Button, Group, Stack, Text, Textarea } from "@mantine/core";
import { AttachmentPicker } from "@milesstill/media";
import { INJURY_LIMITS, type Injury } from "../../../model/records";
import { hasErrors, validateUpdate, type InjuryErrors, type UpdateForm } from "../../../model/injury";
import type { InjuryPort } from "../../../ports";
import { SeverityPicker } from "../../../components/SeverityPicker/SeverityPicker";

type Props = {
  athleteId: string;
  injury: Injury;
  injuries: InjuryPort;
  onSaved: () => void;
};

// Add an update to an open injury: how it is now, and a note and photos if they help. Starts from the current severity, so a
// note on a day when nothing changed is one press.
export function UpdateInjuryForm({ athleteId, injury, injuries, onSaved }: Props) {
  const [form, setForm] = useState<UpdateForm>({ severity: injury.severity, note: "", attachments: [] });
  const [errors, setErrors] = useState<InjuryErrors>({});
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    const found = validateUpdate(form);
    setErrors(found);
    if (hasErrors(found) || form.severity === null) return;
    setSaving(true);
    setSaveError(null);
    try {
      await injuries.addUpdate(injury.id, { severity: form.severity, note: form.note, attachments: form.attachments });
      setForm({ severity: form.severity, note: "", attachments: [] });
      onSaved();
    } catch {
      setSaveError("The update was not saved. Check your connection and try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate aria-label="Update this injury">
      <Stack gap="md" maw={560}>
        <SeverityPicker value={form.severity} onChange={(severity) => setForm((current) => ({ ...current, severity }))} error={errors.severity} disabled={saving} />
        <Textarea
          label="What has changed?"
          description={`Up to ${INJURY_LIMITS.maxNoteLength.toLocaleString("en-GB")} characters.`}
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
        {saveError ? (
          <Alert color="error" variant="light" role="alert">
            {saveError}
          </Alert>
        ) : null}
        <Group>
          <Button type="submit" loading={saving}>
            Add update
          </Button>
        </Group>
      </Stack>
    </form>
  );
}
