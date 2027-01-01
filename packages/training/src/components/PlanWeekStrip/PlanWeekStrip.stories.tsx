import { useState, type ReactNode } from "react";
import { Box } from "@mantine/core";
import type { DistanceUnit } from "@milesstill/core";
import type { DateKey } from "@milesstill/shared";
import { PlanWeekStrip } from "./PlanWeekStrip";
import { planWeekRows, type PlanWeekRow, type PlanWorkoutLike, type ProgressLog } from "../../model/planProgress";

// Four weeks from Monday 4 January 2027. Today is in week 2: week 1 is done, and week 2 is half done.
const RANGE = { from: "2027-01-04", to: "2027-02-01" } as const;
const TODAY = "2027-01-13";
const workouts: PlanWorkoutLike[] = [
  { date: "2027-01-04", type: "easy", distanceMetres: 10_000 },
  { date: "2027-01-06", type: "tempo", distanceMetres: 12_000 },
  { date: "2027-01-09", type: "long", distanceMetres: 18_000 },
  { date: "2027-01-11", type: "easy", distanceMetres: 8_000 },
  { date: "2027-01-13", type: "easy", distanceMetres: 8_000 },
  { date: "2027-01-16", type: "long", distanceMetres: 20_000 },
  { date: "2027-01-23", type: "easy", distanceMetres: 10_000 },
];
const logs: ProgressLog[] = [
  { date: "2027-01-04", distanceMetres: 10_100, feeling: 6 },
  { date: "2027-01-06", distanceMetres: 12_000, feeling: 5 },
  { date: "2027-01-09", distanceMetres: 9_000 },
  { date: "2027-01-11", distanceMetres: 8_000 },
];
const rows: PlanWeekRow[] = planWeekRows(RANGE, workouts, logs, TODAY, { includeFuture: true });

type Args = { rows: PlanWeekRow[]; selectedWeekStart?: DateKey; showActual: boolean; unit: DistanceUnit };

const meta = {
  title: "Training/Components/PlanWeekStrip",
  component: PlanWeekStrip,
  args: { rows, showActual: true, unit: "km" as DistanceUnit },
  argTypes: { rows: { control: false, table: { disable: true } } },
  decorators: [(Story: () => ReactNode) => <Box maw={390}><Story /></Box>],
};

export default meta;

// A stateful wrapper, so choosing a week moves the pressed chip, as it does on the Training page.
function NavigatorDemo({ rows: weeks, selectedWeekStart, showActual, unit }: Args) {
  const [selected, setSelected] = useState<DateKey | undefined>(selectedWeekStart);
  return <PlanWeekStrip rows={weeks} selectedWeekStart={selected} onSelect={setSelected} showActual={showActual} unit={unit} />;
}

/** Choosing a week shows it in This week. The pressed week is the one on show. */
export const Navigator = {
  args: { selectedWeekStart: "2027-01-11" as DateKey },
  render: (args: Args) => <NavigatorDemo {...args} />,
};

/** The front page's sample: the weeks, read only, with the planned counts and no choosing. */
export const ReadOnly = {
  args: { showActual: false },
};
