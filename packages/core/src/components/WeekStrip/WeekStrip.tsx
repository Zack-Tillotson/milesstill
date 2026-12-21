"use client";

import { Box, Text, UnstyledButton } from "@mantine/core";
import { icons } from "../../icons";
import { Num } from "../Num/Num";

type Status = "planned" | "done" | "missed" | "rest" | "today";

export type WeekDay = {
  /** ISO date key, for example "2026-12-20". */
  date: string;
  /** Short weekday name, for example "Sun". */
  label: string;
  status?: Status;
};

type Props = {
  days: WeekDay[];
  /** The ISO date of the selected day. */
  selected?: string;
  /** When given, each day is a button. Without it the strip is static. */
  onSelect?: (date: string) => void;
  ariaLabel?: string;
};

// Each status has a word and an icon as well as a colour (a colour alone is not enough).
// "colour" is the status colour, or dimmed for quiet states, or undefined to keep the text colour.
const statusMeta: Record<Status, { text: string; icon: typeof icons.done; colour?: string }> = {
  planned: { text: "Planned", icon: icons.plannedRun, colour: "dimmed" },
  done: { text: "Done", icon: icons.success, colour: "success" },
  missed: { text: "Missed", icon: icons.missedRun, colour: "error" },
  rest: { text: "Rest", icon: icons.more, colour: "dimmed" },
  today: { text: "Today", icon: icons.week },
};

function dayOfMonth(date: string): string {
  return /-(\d{2})$/.exec(date)?.[1] ?? "";
}

// A row of days for the week, with each day's status. A day is a button when onSelect is given.
export function WeekStrip({ days, selected, onSelect, ariaLabel = "Week" }: Props) {
  return (
    <Box
      role="group"
      aria-label={ariaLabel}
      style={{ display: "grid", gridTemplateColumns: `repeat(${days.length}, minmax(0, 1fr))`, gap: 4 }}
    >
      {days.map((day) => {
        const isSelected = day.date === selected;
        const status = day.status ? statusMeta[day.status] : undefined;
        const StatusIcon = status?.icon;
        const content = (
          <>
            <Text component="span" display="block" size="xs" fw={600} ta="center">
              {day.label}
            </Text>
            <Num display="block" fw={700} size="md" ta="center">
              {dayOfMonth(day.date)}
            </Num>
            {status && StatusIcon ? (
              <Box component="span" display="flex" c={status.colour} style={{ justifyContent: "center", alignItems: "center", gap: 2 }}>
                <StatusIcon aria-hidden="true" size={14} weight="duotone" color="currentColor" />
                <Text component="span" fz={11} lh={1.2}>
                  {status.text}
                </Text>
              </Box>
            ) : null}
          </>
        );
        const cellStyle = {
          border: `${isSelected ? 2 : 1}px solid ${
            isSelected ? "var(--mantine-color-interactive-filled)" : "var(--mantine-color-default-border)"
          }`,
          borderRadius: "var(--mantine-radius-md)",
          padding: "6px 2px",
          minWidth: 0,
          color: "inherit",
        } as const;

        if (!onSelect) {
          return (
            <Box key={day.date} aria-current={isSelected ? "date" : undefined} style={cellStyle}>
              {content}
            </Box>
          );
        }
        return (
          <UnstyledButton
            key={day.date}
            aria-current={isSelected ? "date" : undefined}
            onClick={() => onSelect(day.date)}
            style={cellStyle}
          >
            {content}
          </UnstyledButton>
        );
      })}
    </Box>
  );
}
