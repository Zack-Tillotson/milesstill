"use client";

import { Button, Group, Stack, Text, Textarea } from "@mantine/core";
import { FeelingScale } from "@milesstill/core";
import { AttachmentPicker } from "@milesstill/media";
import { NOTE_LIMITS, type NotesErrors, type NotesForm } from "../../model/notes";
import { isFeeling } from "../../model/records";

type Props = {
  /** The athlete whose photos these are. Their photos are opened on this athlete's behalf. */
  athleteId: string;
  value: NotesForm;
  onChange: (next: NotesForm) => void;
  errors?: NotesErrors;
  disabled?: boolean;
};

// The diary's part of a day's check-in: how the day felt, what happened, and any photos. It is controlled. The page that holds the
// day reads it, saves it with the drinks and the weight, and owns the one Save.
export function DiaryFields({ athleteId, value, onChange, errors = {}, disabled = false }: Props) {
  return (
    <Stack gap="md">
      <Stack gap="xs">
        <FeelingScale
          label="How did the day feel?"
          value={value.feeling}
          onChange={(feeling) => {
            if (isFeeling(feeling)) onChange({ ...value, feeling });
          }}
          error={errors.feeling}
        />
        {value.feeling !== null ? (
          <Group>
            <Button variant="subtle" size="compact-sm" onClick={() => onChange({ ...value, feeling: null })} disabled={disabled}>
              Clear feeling
            </Button>
          </Group>
        ) : null}
      </Stack>

      <Textarea
        label="Notes"
        placeholder="What was the day like? Anything to remember."
        autosize
        minRows={3}
        maxLength={NOTE_LIMITS.maxCommentLength}
        value={value.comment}
        onChange={(event) => {
          const comment = event.currentTarget.value;
          onChange({ ...value, comment });
        }}
        error={errors.comment}
        disabled={disabled}
      />

      <div>
        <Text size="sm" fw={500} mb={4}>
          Photos
        </Text>
        <AttachmentPicker athleteId={athleteId} value={value.attachments} onChange={(attachments) => onChange({ ...value, attachments })} disabled={disabled} />
        {errors.attachments ? (
          <Text size="sm" c="error" mt={4} role="alert">
            {errors.attachments}
          </Text>
        ) : null}
      </div>
    </Stack>
  );
}
