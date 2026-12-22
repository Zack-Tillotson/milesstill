"use client";

import { useState } from "react";
import Link from "next/link";
import { Button, Group, Paper, Stack, Text, Title } from "@mantine/core";
import { EmptyState, icons, PageHeader } from "@milesstill/core";
import { useSession } from "@milesstill/identity";
import { CommentThreadView } from "@milesstill/messaging";
import { ImportedRunView, LogRunView, formatLongDate, parseLogRef, type RunLog } from "@milesstill/training";

export type LogEntryViewProps = {
  /** The planned run to log (`?w=`). Undefined logs a run from nothing. */
  workoutId?: string;
  /** The raw `?l=` value, `<date>_<logId>`, for an existing or imported run. Undefined when the link has none. */
  logRef?: string;
  /** The athlete's name, for the comments they write on an imported run. */
  viewerName: string;
};

// C-02. The athlete's log page (PRD FR-009, FR-016, FR-017). `?w=` logs a planned run (or a run from nothing),
// `?l=` opens a run that exists, with its comments. The forms are the training domain's; the comments are messaging's.
export function LogEntryView({ workoutId, logRef, viewerName }: LogEntryViewProps) {
  if (logRef !== undefined) return <ExistingRun logRef={logRef} viewerName={viewerName} />;
  return <NewRun key={workoutId ?? "new"} workoutId={workoutId} />;
}

function ExistingRun({ logRef, viewerName }: { logRef: string; viewerName: string }) {
  const { uid } = useSession();
  const ref = parseLogRef(logRef);
  if (!ref) {
    return (
      <EmptyState
        icon={<icons.log size={40} weight="duotone" />}
        title="This run link is not valid"
        description="Open the run from your week or your runs list."
      />
    );
  }
  return (
    <Stack gap="xl">
      <ImportedRunView logId={ref.logId} date={ref.date} />
      <Stack gap="xs" maw={560}>
        <Title order={2} size="h4">Comments</Title>
        <CommentThreadView athleteId={uid} logId={ref.logId} viewerName={viewerName} />
      </Stack>
    </Stack>
  );
}

// Keyed by the planned run, so moving to another run or to a new one starts a fresh form.
function NewRun({ workoutId }: { workoutId?: string }) {
  const [saved, setSaved] = useState<RunLog | null>(null);
  if (saved) return <Saved log={saved} />;
  return <LogRunView workoutId={workoutId} backHref="/app/" onSaved={setSaved} />;
}

// What the athlete sees once a run is saved: where to go next. The form is not shown again, so a second tap
// cannot log the same run twice.
function Saved({ log }: { log: RunLog }) {
  return (
    <Stack gap="lg">
      <PageHeader title="Run saved" />
      <Paper withBorder p="lg" radius="md" maw={560}>
        <Stack gap="md">
          <Group gap="sm" wrap="nowrap">
            <icons.success aria-hidden="true" size={24} weight="duotone" color="var(--mantine-color-success-text)" />
            <Text>Your run on {formatLongDate(log.date)} is logged.</Text>
          </Group>
          <Group gap="sm">
            <Button component={Link} href="/app/">Back to this week</Button>
            <Button component={Link} href="/app/log/" variant="default">Log another run</Button>
          </Group>
        </Stack>
      </Paper>
    </Stack>
  );
}
