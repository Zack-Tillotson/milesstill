"use client";

import { useState } from "react";
import { Alert, Group, Stack, Table, Text } from "@mantine/core";
import { ConfirmButton, EmptyState, ErrorState, LoadingState, Num, PageHeader, formatDistance, formatDuration, icons } from "@milesstill/core";
import { useSession, useUnits } from "@milesstill/identity";
import { dateKeyOf, type DateKey } from "@milesstill/shared";
import { LogSourceBadge } from "../../components/LogSourceBadge/LogSourceBadge";
import { RunNotes } from "../../components/RunNotes/RunNotes";
import { useAsyncValue, useLiveValue } from "../../hooks/useData";
import { zoneLabel } from "../../model/labels";
import type { PlannedWorkout, RunLog } from "../../model/records";
import { dayNotesFor, type DayNotes } from "../../model/notes";
import { isEdited, resetPatch, type LogPatch } from "../../model/runLog";
import { formatLongDate } from "../../model/week";
import { useTrainingPorts } from "../../TrainingProvider";
import { ImportedRunForm } from "./components/ImportedRunForm";

export type ImportedRunViewProps = {
  /** The log's id, from the `l` parameter (see model/logRef.ts). */
  logId: string;
  /** The log's date, the other half of `l`. Logs are stored by date. */
  date: DateKey;
  /** The athlete. Defaults to the signed-in user. */
  athleteId?: string;
  onSaved?: (log: RunLog) => void;
};

// An existing run, manual or imported (FR-016, FR-017). For an import, the values as imported sit beside the
// values the athlete has now, and "Reset to import" puts them back. The original is never lost.
export function ImportedRunView({ logId, date, athleteId: athleteIdProp, onSaved }: ImportedRunViewProps) {
  const { units } = useUnits();
  const ports = useTrainingPorts();
  const session = useSession();
  const athleteId = athleteIdProp ?? session.uid;
  const [today] = useState(() => dateKeyOf(new Date()));

  const fetched = useAsyncValue(() => ports.logs.getLog(athleteId, date, logId), `log|${athleteId}|${date}|${logId}`);
  const dayWorkouts = useLiveValue<PlannedWorkout[]>(
    (onData, onError) => ports.plans.subscribeWorkouts(athleteId, date, date, onData, onError),
    `day|${athleteId}|${date}`,
  );

  const dayNotes = useLiveValue<Map<DateKey, DayNotes>>(
    (onData, onError) => ports.notes.subscribe(athleteId, date, date, onData, onError),
    `notes|${athleteId}|${date}`,
  );

  // The log as last saved here. Until the athlete saves, the fetched log is the current one.
  const [saved, setSaved] = useState<RunLog | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  if (fetched.loading || dayWorkouts.loading || dayNotes.loading) return <LoadingState label="Loading this run" />;
  if (fetched.error || dayWorkouts.error || dayNotes.error) {
    return (
      <ErrorState
        message="This run could not be loaded. Check your connection and try again."
        onRetry={() => {
          fetched.retry();
          dayWorkouts.retry();
          dayNotes.retry();
        }}
      />
    );
  }

  const log = saved?.id === logId && saved.date === date ? saved : fetched.data;
  if (!log) {
    return (
      <EmptyState
        icon={<icons.log size={40} weight="duotone" />}
        title="This run was not found"
        description="It may have been deleted, or the link may be out of date."
      />
    );
  }

  // Declared after the check above, so `log` is known to be set inside it.
  const persist = async (patch: LogPatch) => {
    setSaving(true);
    setSaveError(null);
    setMessage(null);
    try {
      const next = await ports.logs.updateLog(athleteId, log.date, log.id, patch);
      setSaved(next);
      setMessage("Changes saved.");
      onSaved?.(next);
    } catch {
      setSaveError("The changes were not saved. Check your connection and try again.");
    } finally {
      setSaving(false);
    }
  };

  const imported = log.original;
  const edited = isEdited(log);
  const reset = resetPatch(log);

  return (
    <Stack gap="lg">
      <PageHeader
        title={log.source === "garmin" ? "Imported run" : "Your run"}
        description={
          <Group gap="sm" component="span">
            <span>{formatLongDate(log.date)}</span>
            <LogSourceBadge source={log.source} edited={edited} />
          </Group>
        }
      />

      {imported ? (
        <Stack gap="xs">
          <Text fw={600}>Imported values and your values</Text>
          <Table striped withTableBorder withColumnBorders maw={560} aria-describedby="comparison-note">
            <Table.Thead>
              <Table.Tr>
                <Table.Th scope="col">Value</Table.Th>
                <Table.Th scope="col">Imported</Table.Th>
                <Table.Th scope="col">Now</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              <Table.Tr>
                <Table.Th scope="row">Distance</Table.Th>
                <Table.Td><Num>{formatDistance(imported.distanceMetres, units)}</Num></Table.Td>
                <Table.Td><Num>{formatDistance(log.distanceMetres, units)}</Num></Table.Td>
              </Table.Tr>
              <Table.Tr>
                <Table.Th scope="row">Time</Table.Th>
                <Table.Td><Num>{formatDuration(imported.durationSeconds)}</Num></Table.Td>
                <Table.Td><Num>{formatDuration(log.durationSeconds)}</Num></Table.Td>
              </Table.Tr>
              <Table.Tr>
                <Table.Th scope="row">Zone</Table.Th>
                <Table.Td>{imported.zone ? zoneLabel(imported.zone) : "None"}</Table.Td>
                <Table.Td>{log.zone ? zoneLabel(log.zone) : "None"}</Table.Td>
              </Table.Tr>
            </Table.Tbody>
          </Table>
          <Text id="comparison-note" size="sm" c="dimmed">
            The imported values are kept, so a correction can be undone.
          </Text>
          {reset ? (
            <Group>
              <ConfirmButton
                label="Reset to import"
                confirmLabel="Confirm reset"
                color="warning"
                variant="light"
                disabled={saving || !edited}
                onConfirm={() => void persist(reset)}
              />
            </Group>
          ) : null}
        </Stack>
      ) : null}

      <RunNotes
        athleteId={athleteId}
        notes={dayNotesFor(log.date, dayNotes.data ?? new Map<DateKey, DayNotes>(), [log])}
        onSave={(value) => ports.notes.save(athleteId, log.date, value)}
      />

      {message ? <Alert role="status" variant="light" color="success" title={message} /> : null}
      {saveError ? <ErrorState message={saveError} /> : null}

      <ImportedRunForm
        key={`${log.id}|${log.updatedAt}`}
        log={log}
        dayWorkouts={dayWorkouts.data ?? []}
        today={today}
        saving={saving}
        onSave={(patch) => void persist(patch)}
      />
    </Stack>
  );
}
