import { PlanWeekCalendar } from "./PlanWeekCalendar";
import { planWeekRows } from "../../model/planProgress";
import { Text } from "@mantine/core";

// Local story types: the training package has no Storybook dependency. Dates are fixed so the story is the same each day.
export default {
  title: "Training/Components/PlanWeekCalendar",
  component: PlanWeekCalendar,
};

const RANGE = { from: "2027-01-04", to: "2027-03-28" };
const week = (n: number) => new Date(Date.UTC(2027, 0, 4 + n * 7)).toISOString().slice(0, 10);
const workouts = Array.from({ length: 12 }, (_, n) => [
  { date: week(n), type: "easy" as const, distanceMetres: 8_000 },
  { date: new Date(Date.UTC(2027, 0, 6 + n * 7)).toISOString().slice(0, 10), type: "tempo" as const, distanceMetres: 10_000 },
  { date: new Date(Date.UTC(2027, 0, 9 + n * 7)).toISOString().slice(0, 10), type: "long" as const, distanceMetres: 14_000 + n * 1_000 },
]).flat();
const logs = workouts.slice(0, 16).map((w, i) => ({ date: w.date, distanceMetres: w.distanceMetres - 500, feeling: 4 + (i % 5) }));
const renderWeek = () => <Text size="sm">The week's workouts are listed here.</Text>;

export const Athlete = {
  args: { unit: "mi", rows: planWeekRows(RANGE, workouts, logs, "2027-02-10"), showActual: true, renderWeek },
};

export const PlannedOnly = {
  args: { unit: "mi", rows: planWeekRows(RANGE, workouts, [], "2027-02-10", { includeFuture: true }), showActual: false, renderWeek },
};

export const NoWeeksYet = {
  args: { unit: "mi", rows: [], showActual: true, renderWeek },
};
