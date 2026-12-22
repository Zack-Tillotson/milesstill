"use client";

import { useState } from "react";
import { Alert, Button, Group, Stack, Text, Textarea } from "@mantine/core";
import { FeelingScale, Num } from "@milesstill/core";
import { AttachmentGallery, AttachmentPicker } from "@milesstill/media";
import { NOTE_LIMITS, hasNotes, notesFormOf, notesFromForm, validateNotes, type DayNotes, type NotesForm } from "../../model/notes";
import { isFeeling } from "../../model/records";

type Props = {
  /** The athlete whose notes these are. Their photos are opened on this athlete's behalf, so the reader is checked against it. */
  athleteId: string;
  /** What is saved for the day. Empty when there are no notes yet. */
  notes: DayNotes;
  /** Saves the notes, or clears them when given null. Missing for a coach's read-only view. */
  onSave?: (notes: DayNotes | null) => Promise<void>;
  /** The run has not been imported or logged yet. The notes are still kept, and join the run when it arrives. */
  runPending?: boolean;
  /** What the section is called. A day's run: "How it felt". A day with no run, on the Check-in page, says what it is. */
  title?: string;
  /** What is shown when there is nothing yet. */
  emptyText?: string;
};

// How a day felt, in the athlete's own words: a feeling from 1 to 10, a comment and photos. It is a separate piece from the
// run's figures (distance, time, zone), because those come from Garmin or the log, and these are the athlete's. They can
// be written before the run is imported, and the import never changes them. The coach reads them too.
export function RunNotes({ athleteId, notes, onSave, runPending = false, title = "How it felt", emptyText = "Add how it felt and any comments." }: Props) {
  const noted = hasNotes(notes);
  const lower = title.toLowerCase();
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState<NotesForm>(() => notesFormOf(notes));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [justSaved, setJustSaved] = useState(false);
  const errors = validateNotes(form);
  const invalid = errors.feeling !== undefined || errors.comment !== undefined || errors.attachments !== undefined;

  const summary = noted ? (
    <Stack gap={4}>
      {notes.feeling !== undefined ? (
        <Text size="sm">
          Felt <Num fw={700}>{notes.feeling}</Num> of 10
        </Text>
      ) : null}
      {notes.comment ? <Text size="sm" style={{ whiteSpace: "pre-wrap" }}>{notes.comment}</Text> : null}
      {notes.attachments && notes.attachments.length > 0 ? <AttachmentGallery athleteId={athleteId} attachments={notes.attachments} /> : null}
    </Stack>
  ) : null;

  // A coach sees what the athlete wrote, and nothing to change.
  if (!onSave) {
    if (!noted) return null;
    return (
      <Stack gap={4} component="section" aria-label={title}>
        <Text fw={600}>{title}</Text>
        {summary}
      </Stack>
    );
  }

  async function save() {
    if (!onSave || invalid) return;
    setSaving(true);
    setError(null);
    try {
      await onSave(notesFromForm(form));
      setEditing(false);
      setJustSaved(true);
    } catch {
      setError("Your notes were not saved. Check your connection and try again.");
    } finally {
      setSaving(false);
    }
  }

  function open() {
    setForm(notesFormOf(notes));
    setJustSaved(false);
    setError(null);
    setEditing(true);
  }

  return (
    <Stack gap="xs" component="section" aria-label={title}>
      <Group justify="space-between" wrap="nowrap" align="center">
        <Text fw={600}>{title}</Text>
        {!editing ? (
          <Button variant="subtle" size="xs" onClick={open} aria-label={noted ? `Edit ${lower}` : `Add ${lower}`}>
            {noted ? "Edit" : "Add"}
          </Button>
        ) : null}
      </Group>

      {!editing ? (
        <>
          {summary ?? <Text size="sm" c="dimmed">{emptyText}</Text>}
          {runPending ? (
            <Text size="sm" c="dimmed">
              The run is not imported yet. Your notes are kept, and show with the run when it arrives.
            </Text>
          ) : null}
          {justSaved ? <Text size="sm" role="status">Notes saved.</Text> : null}
        </>
      ) : (
        <Stack gap="sm">
          <FeelingScale
            label="How did it feel?"
            value={form.feeling}
            onChange={(feeling) => {
              if (isFeeling(feeling)) setForm((current) => ({ ...current, feeling }));
            }}
            error={errors.feeling}
          />
          {form.feeling !== null ? (
            <Group>
              <Button variant="subtle" size="xs" onClick={() => setForm((current) => ({ ...current, feeling: null }))} disabled={saving}>
                Clear feeling
              </Button>
            </Group>
          ) : null}
          <Textarea
            label="Comments"
            description={`Up to ${NOTE_LIMITS.maxCommentLength.toLocaleString("en-GB")} characters.`}
            autosize
            minRows={2}
            value={form.comment}
            // Read the value now: the updater runs later, when the event's target has been cleared.
            onChange={(event) => {
              const comment = event.currentTarget.value;
              setForm((current) => ({ ...current, comment }));
            }}
            error={errors.comment}
            disabled={saving}
          />
          <div>
            <Text size="sm" fw={500} mb={4}>
              Photos
            </Text>
            <AttachmentPicker
              athleteId={athleteId}
              value={form.attachments}
              onChange={(attachments) => setForm((current) => ({ ...current, attachments }))}
              disabled={saving}
            />
            {errors.attachments ? (
              <Text size="sm" c="error" mt={4} role="alert">
                {errors.attachments}
              </Text>
            ) : null}
            <Text size="xs" c="dimmed" mt={4}>
              Your coach can see your notes and photos.
            </Text>
          </div>
          {error ? <Alert color="error" variant="light" role="alert">{error}</Alert> : null}
          <Group gap="sm">
            <Button onClick={() => void save()} loading={saving} disabled={invalid}>
              Save notes
            </Button>
            <Button variant="default" onClick={() => setEditing(false)} disabled={saving}>
              Cancel
            </Button>
          </Group>
        </Stack>
      )}
    </Stack>
  );
}
