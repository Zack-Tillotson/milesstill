"use client";

import { useState } from "react";
import { Button, Group, Paper, Select, Stack, Text } from "@mantine/core";
import { ConfirmButton, StatusBadge, icons } from "@milesstill/core";
import { assignConfirmation, deleteDraftConfirmation, type DraftRow as Row, type RosterAthlete } from "../../../model/planList";
import { ReviewedAction } from "../../../components/ReviewedAction/ReviewedAction";

type Props = {
  row: Row;
  athletes: RosterAthlete[];
  editHref: string;
  /** Another plan is being assigned, so this row waits. */
  disabled: boolean;
  /** This plan is being assigned. */
  assigning: boolean;
  onAssign: (athleteId: string) => void;
  /** Deletes this draft. Nothing reaches an athlete (D-126). */
  onDelete: () => void;
};

// One draft: its name, dates, workouts and where it is assigned, with edit and assign. Assigning is two presses,
// and the confirmation says the athlete will see the workouts (FR-005).
export function DraftRow({ row, athletes, editHref, disabled, assigning, onAssign, onDelete }: Props) {
  const roster = athletes.some((a) => a.athleteId === row.athleteId) ? row.athleteId : null;
  const [athleteId, setAthleteId] = useState<string | null>(roster);
  const athlete = athletes.find((a) => a.athleteId === athleteId) ?? null;
  const copy = athlete ? assignConfirmation({ athleteName: athlete.displayName, planName: row.name, workoutCount: row.workoutCount }) : null;

  return (
    <Paper component="article" withBorder p="md" radius="md" aria-labelledby={`draft-${row.planId}`}>
      <Stack gap="sm">
        <Group justify="space-between" align="flex-start" wrap="wrap" gap="sm">
          <Stack gap={2} style={{ flex: "1 1 220px", minWidth: 0 }}>
            <Text component="h3" id={`draft-${row.planId}`} fw={700} m={0} style={{ fontSize: "var(--mantine-font-size-lg)" }}>
              {row.name}
            </Text>
            <Text size="sm" c="dimmed">
              {row.dates}, {row.workoutLabel.toLowerCase()}
            </Text>
          </Stack>
          <Group gap="xs">
            <Button component="a" href={editHref} variant="default" aria-label={`Edit ${row.name}`} leftSection={<icons.edit aria-hidden="true" size={16} weight="bold" />}>
              Edit
            </Button>
            <ReviewedAction
              openLabel={`Delete ${row.name}`}
              {...deleteCopy(row)}
              onConfirm={onDelete}
              disabled={disabled}
            />
          </Group>
        </Group>

        <Group gap="xs" align="center">
          <Text size="sm" fw={600}>
            {row.statusText}
          </Text>
          {row.changesNotSent ? <StatusBadge status="warning">Changes not sent</StatusBadge> : null}
        </Group>
        {row.changesNotSent ? (
          <Text size="sm">
            {row.assignedTo.join(", ")} still {row.assignedTo.length === 1 ? "sees" : "see"} the version you last assigned. Assign the plan again to send
            these changes.
          </Text>
        ) : null}

        {athletes.length === 0 ? (
          <Text size="sm" c="dimmed">
            Invite an athlete before you assign this plan.
          </Text>
        ) : (
          <Select
            label="Athlete"
            placeholder="Choose an athlete"
            data={athletes.map((a) => ({ value: a.athleteId, label: a.displayName }))}
            value={athleteId}
            onChange={setAthleteId}
            allowDeselect={false}
            disabled={disabled}
          />
        )}

        {copy ? (
          <Stack gap={4}>
            <Text size="sm" fw={600}>
              {copy.title}
            </Text>
            <Text size="sm">{copy.body}</Text>
            <Group>
              <ConfirmButton
                label="Assign plan"
                color="interactive"
                confirmLabel={copy.confirmLabel}
                onConfirm={() => athlete && onAssign(athlete.athleteId)}
                loading={assigning}
                disabled={disabled}
              />
            </Group>
          </Stack>
        ) : null}
      </Stack>
    </Paper>
  );
}

function deleteCopy(row: Row) {
  const copy = deleteDraftConfirmation({ planName: row.name, workoutCount: row.workoutCount });
  return { title: copy.title, body: copy.body, confirmLabel: copy.confirmLabel };
}
