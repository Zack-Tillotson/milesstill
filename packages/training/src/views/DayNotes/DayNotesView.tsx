"use client";

import type { DateKey } from "@milesstill/shared";
import { Text } from "@mantine/core";
import { RunNotes } from "../../components/RunNotes/RunNotes";
import { useLiveValue } from "../../hooks/useData";
import { dayNotesFor, type DayNotes } from "../../model/notes";
import type { RunLog } from "../../model/records";
import { useTrainingPorts } from "../../TrainingProvider";

export type DayNotesViewProps = {
  /** The athlete whose diary this is. */
  athleteId: string;
  date: DateKey;
  /** The runs logged on the day, for the feeling and comment an older run kept on the log itself (D-111). */
  logs?: readonly RunLog[];
  /** What the section is called. Defaults to "How it felt". */
  title?: string;
};

// One day's diary entry, shown beside the day's run and editable in place, so a day is written from the plan as well as from
// the diary. It shows nothing new when nothing was written, and an entry the run kept on its log shows as it did.
export function DayNotesView({ athleteId, date, logs = [], title }: DayNotesViewProps) {
  const ports = useTrainingPorts();
  const entries = useLiveValue<Map<DateKey, DayNotes>>(
    (onData, onError) => ports.diary.subscribe(athleteId, date, date, onData, onError),
    `day-notes|${athleteId}|${date}`,
  );

  if (entries.error) {
    return (
      <Text size="sm" c="dimmed">
        Your notes could not be loaded.
      </Text>
    );
  }
  if (entries.loading) return null;
  return (
    <RunNotes
      athleteId={athleteId}
      notes={dayNotesFor(date, entries.data ?? new Map<DateKey, DayNotes>(), logs)}
      title={title}
      onSave={(value) => ports.diary.save(athleteId, date, value)}
    />
  );
}
