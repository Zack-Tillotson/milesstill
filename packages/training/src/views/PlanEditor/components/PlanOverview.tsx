"use client";

import { useState } from "react";
import { Stack, Text, Title } from "@mantine/core";
import { dateKeyOf, isDateKey, type DateKey } from "@milesstill/shared";
import { PlanProgressChart } from "../../../components/PlanProgressChart/PlanProgressChart";
import { PlanWeekCalendar } from "../../../components/PlanWeekCalendar/PlanWeekCalendar";
import { planRangeFor } from "../../../model/planGrid";
import type { EditorWorkout } from "../../../model/planForm";
import { planWeekRows, progressSeries, type PlanWeekRow, type PlanWorkoutLike } from "../../../model/planProgress";
import { weekDays } from "../../../model/week";
import { AthletePreview } from "./AthletePreview";
import { useUnits } from "@milesstill/identity";

type Props = {
  startDate: string;
  endDate: string;
  workouts: EditorWorkout[];
};

// The plan as a coach sees it while writing it: the planned distance over the plan, and the weeks with what is planned
// in each. The same two views as the athlete's progress, without completed runs. It follows the editor's values, so it
// changes as the coach edits; the athlete sees the change once the plan is assigned again.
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
    const weekWorkouts = workouts.filter((w) => days.includes(w.date));
    if (weekWorkouts.length === 0) return <Text c="dimmed">Nothing is planned for this week.</Text>;
    return <AthletePreview workouts={weekWorkouts} />;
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
