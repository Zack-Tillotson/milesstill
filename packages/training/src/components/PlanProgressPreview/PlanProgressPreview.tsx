"use client";

import { Stack, Text } from "@mantine/core";
import type { DistanceUnit } from "@milesstill/core";
import type { DateKey } from "@milesstill/shared";
import { LONG_PLAN_POSITIONS, longPlanSeed } from "../../memory/longPlan";
import { feelingByDate } from "../../model/notes";
import { planWeekRows, progressSeries, type PlanWeekRow } from "../../model/planProgress";
import { WORKOUT_TYPE_LABELS } from "../../model/labels";
import { formatDayMonth, weekDays } from "../../model/week";
import { PlanProgressChart } from "../PlanProgressChart/PlanProgressChart";
import { PlanWeekCalendar } from "../PlanWeekCalendar/PlanWeekCalendar";

/** The day the sample is "taken" on, fixed so the preview reads the same on every visit and in every build. */
const SAMPLE_TODAY: DateKey = "2027-03-10";
const SAMPLE_NAME = "Marathon build, 26 weeks";
const WEEKS_SHOWN = 3;

function buildSample() {
  const seed = longPlanSeed(LONG_PLAN_POSITIONS.middle, SAMPLE_TODAY, 0);
  const plan = seed.plan!;
  const workouts = seed.workouts ?? [];
  const logs = seed.logs ?? [];
  const range = { from: plan.startDate, to: plan.endDate };
  return {
    workouts,
    series: progressSeries(range, workouts, logs, SAMPLE_TODAY),
    rows: planWeekRows(range, workouts, logs, SAMPLE_TODAY, { feelingByDate: feelingByDate(new Map(), logs) }).slice(0, WEEKS_SHOWN),
  };
}

let cached: ReturnType<typeof buildSample> | undefined;
const sample = () => (cached ??= buildSample());

// A fixed sample of the athlete's Training page: the plan's progress graph and the latest weeks. It is for pages that
// show what the product looks like, such as the front page. Nothing is read from the database, and the data is
// invented, so say so next to it. The data is in meters, so it reads in whichever unit the page asks for.
export function PlanProgressPreview({ unit }: { unit: DistanceUnit }) {
  const { workouts, series, rows } = sample();

  const renderWeek = (row: PlanWeekRow) => {
    const days = weekDays(row.weekStart);
    const week = workouts.filter((w) => days.includes(w.date) && w.type !== "rest");
    return (
      <Stack gap={4} pt="sm" component="ul" style={{ listStyle: "none", padding: 0, margin: 0 }}>
        {week.map((w) => (
          <li key={w.id}>
            <Text size="sm">
              {formatDayMonth(w.date)}: {WORKOUT_TYPE_LABELS[w.type]}, {w.title}
            </Text>
          </li>
        ))}
      </Stack>
    );
  };

  return (
    <Stack gap="lg">
      <PlanProgressChart series={series} showActual unit={unit} label={`Sample plan, ${SAMPLE_NAME}: planned and completed distance by week`} />
      <PlanWeekCalendar rows={rows} showActual unit={unit} renderWeek={renderWeek} />
    </Stack>
  );
}
