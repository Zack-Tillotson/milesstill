"use client";

import { useId, useState } from "react";
import { Button, Group, Paper, Stack, Text, TextInput, Title } from "@mantine/core";
import { ErrorState, Num, StatusBadge } from "@milesstill/core";
import { formatShortDate } from "../../../model/format";
import { applicationStatusLabel, applicationStatusTone } from "../../../model/labels";
import type { CoachApplication, ApplicationDecision } from "../../../model/records";
import { NOTE_MAX, validateNote } from "../../../model/validation";

type Props = {
  application: CoachApplication;
  /** Records the decision. Throws if the server refuses it. */
  onDecide: (decision: ApplicationDecision, note: string) => Promise<void>;
};

// One application in the admin's review list. Approve and reject are offered only while it is pending.
export function ApplicationCard({ application, onDecide }: Props) {
  const titleId = useId();
  const noteId = useId();
  const [note, setNote] = useState("");
  const [noteProblem, setNoteProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState<ApplicationDecision | null>(null);
  const [failed, setFailed] = useState(false);

  const pending = application.status === "pending";

  async function decide(decision: ApplicationDecision) {
    const problem = validateNote(note);
    setNoteProblem(problem);
    if (problem) return;
    setBusy(decision);
    setFailed(false);
    try {
      await onDecide(decision, note.trim());
      setNote("");
    } catch {
      setFailed(true);
    } finally {
      setBusy(null);
    }
  }

  return (
    <Paper component="article" withBorder p="lg" radius="md" aria-labelledby={titleId}>
      <Stack gap="sm">
        <Group justify="space-between" align="flex-start" wrap="wrap" gap="xs">
          <Stack gap={2} style={{ minWidth: 0 }}>
            <Title order={2} size="h4" id={titleId}>{application.displayName || application.uid}</Title>
            <Text size="sm" c="dimmed" style={{ overflowWrap: "anywhere" }}>{application.email}</Text>
          </Stack>
          <StatusBadge status={applicationStatusTone(application.status)}>
            {applicationStatusLabel(application.status)}
          </StatusBadge>
        </Group>

        <Text size="sm" c="dimmed">
          Applied <Num>{formatShortDate(application.createdAt)}</Num>
        </Text>
        <Text style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{application.reason}</Text>

        {pending ? (
          <Stack gap="sm">
            <TextInput
              id={noteId}
              label="Note (optional)"
              description={`Kept with the decision. Up to ${NOTE_MAX} characters.`}
              value={note}
              onChange={(event) => setNote(event.currentTarget.value)}
              error={noteProblem}
              disabled={busy !== null}
            />
            <Group gap="sm">
              <Button color="success" loading={busy === "approved"} disabled={busy !== null} onClick={() => void decide("approved")}>
                Approve
              </Button>
              <Button
                variant="outline"
                color="error"
                loading={busy === "rejected"}
                disabled={busy !== null}
                onClick={() => void decide("rejected")}
              >
                Reject
              </Button>
            </Group>
          </Stack>
        ) : (
          <Text size="sm" c="dimmed">
            {application.decidedAt !== undefined ? `Decided ${formatShortDate(application.decidedAt)}.` : "Decided."}
            {application.note ? ` Note: ${application.note}` : ""}
          </Text>
        )}

        {failed ? <ErrorState message="This decision could not be saved. Try again." /> : null}
      </Stack>
    </Paper>
  );
}
