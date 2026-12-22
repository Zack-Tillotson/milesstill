"use client";

import type { DateKey } from "@milesstill/shared";
import { Text } from "@mantine/core";
import { RunNotes } from "../../components/RunNotes/RunNotes";
import { useLiveValue } from "../../hooks/useData";
import { dayNotesFor, type DayNotes } from "../../model/notes";
import type { RunLog } from "../../model/records";
import { useTrainingPorts } from "../../TrainingProvider";

export type DayNotesViewProps = {
  /** The athlete whose notes these are. */
  athleteId: string;
  date: DateKey;
  /** The runs logged on the day, for the feeling and comment an older run kept on the log itself (D-111). */
  logs?: readonly RunLog[];
  /** What the section is called. Defaults to "How it felt". */
  title?: string;
};

// One day's notes as the athlete's coach reads them: how it felt, the comment and the photos. Read only. It shows nothing
// when the athlete wrote nothing, so a day without notes takes no room. The athlete edits their own notes elsewhere.
export function DayNotesView({ athleteId, date, logs = [], title }: DayNotesViewProps) {
  const ports = useTrainingPorts();
  const notes = useLiveValue<Map<DateKey, DayNotes>>(
    (onData, onError) => ports.notes.subscribe(athleteId, date, date, onData, onError),
    `day-notes|${athleteId}|${date}`,
  );

  if (notes.error) {
    return (
      <Text size="sm" c="dimmed">
        The athlete&rsquo;s notes could not be loaded.
      </Text>
    );
  }
  if (notes.loading) return null;
  return <RunNotes athleteId={athleteId} notes={dayNotesFor(date, notes.data ?? new Map<DateKey, DayNotes>(), logs)} title={title} />;
}
