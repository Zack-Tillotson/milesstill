"use client";

import { useState } from "react";
import { Stack, Text, Title } from "@mantine/core";
import { dateKeyOf, isDateKey, type DateKey } from "@milesstill/shared";
import { PlanProgressChart } from "../../../components/PlanProgressChart/PlanProgressChart";
import { PlanWeekCalendar } from "../../../components/PlanWeekCalendar/PlanWeekCalendar";
import { WORKOUT_TYPE_LABELS } from "../../../model/labels";
import { planRangeFor } from "../../../model/planGrid";
import type { EditorWorkout } from "../../../model/planForm";
import { planWeekRows, progressSeries, type PlanWeekRow, type PlanWorkoutLike } from "../../../model/planProgress";
import { weekDays } from "../../../model/week";
import { useUnits } from "@milesstill/identity";
import { dayLabel, workoutFigures } from "./workoutText";

type Props = {
  startDate: string;
  endDate: string;
  workouts: EditorWorkout[];
};

// The plan as the owner sees it while writing it: the planned distance over the plan, and the weeks with what is planned
// in each. The same two views as the progress on Training, without completed runs. It follows the editor's values, so it
// changes as the owner edits, and the change is saved with the plan.
export function PlanOverview({ startDate, endDate, workouts }: Props) {
  const { units } = useUnits();
  const [today] = useState<DateKey>(() => dateKeyOf(new Date()));
  const range = planRangeFor(startDate, endDate);

  if (!range) {
    return <Text c="dimmed">Set the plan's dates to see how it adds up.</Text>;
  }

  const planned: PlanWorkoutLike[] = workouts
    .filter((w) => isDateKey(w.date))
    .map((w) => ({ date: w.date, type: w.type, distanceMetres: w.distanceMetres }));
  const series = progressSeries(range, planned, [], today);
  const rows = planWeekRows(range, planned, [], today, { includeFuture: true });

  const renderWeek = (row: PlanWeekRow) => {
    const days = weekDays(row.weekStart);
    const weekWorkouts = workouts
      .filter((w) => days.includes(w.date))
      .sort((a, b) => a.date.localeCompare(b.date) || a.title.localeCompare(b.title));
    if (weekWorkouts.length === 0) return <Text c="dimmed">Nothing is planned for this week.</Text>;
    return (
      <Stack component="ul" gap={4} aria-label="Workouts this week" style={{ listStyle: "none", padding: 0, margin: 0 }}>
        {weekWorkouts.map((workout) => {
          const figures = workoutFigures(workout, units);
          return (
            <Text component="li" key={workout.key} size="sm">
              {dayLabel(workout.date)}, {workout.title.trim() || "Untitled workout"} ({WORKOUT_TYPE_LABELS[workout.type]})
              {figures.length > 0 ? `: ${figures.join(", ")}` : ""}
            </Text>
          );
        })}
      </Stack>
    );
  };

  return (
    <Stack gap="lg">
      <PlanProgressChart series={series} showActual={false} unit={units} label="Planned distance over the plan" />
      <Stack gap="sm">
        <Title order={3} size="h4" m={0}>
          By week
        </Title>
        <PlanWeekCalendar rows={rows} showActual={false} unit={units} renderWeek={renderWeek} />
      </Stack>
    </Stack>
  );
}
