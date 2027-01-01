"use client";

import { useState } from "react";
import { Text } from "@mantine/core";
import { dateKeyOf, isDateKey, type DateKey } from "@milesstill/shared";
import { PlanProgressChart } from "../../../components/PlanProgressChart/PlanProgressChart";
import { planRangeFor } from "../../../model/planGrid";
import type { EditorWorkout } from "../../../model/planForm";
import { progressSeries, type PlanWorkoutLike } from "../../../model/planProgress";
import { useUnits } from "@milesstill/identity";

type Props = {
  startDate: string;
  endDate: string;
  workouts: EditorWorkout[];
};

// The plan as the owner sees it while writing it: the planned distance over the plan. It follows the editor's values, so it
// changes as the owner edits, and the change is saved with the plan. The weeks themselves are below it, each with its totals.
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

  return <PlanProgressChart series={series} showActual={false} unit={units} label="Planned distance over the plan" />;
}
