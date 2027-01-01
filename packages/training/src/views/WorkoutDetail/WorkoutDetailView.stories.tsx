import type { ReactNode } from "react";
import { Box } from "@mantine/core";
import { addDays, dateKeyOf } from "@milesstill/shared";
import { WorkoutDetailView } from "./WorkoutDetailView";
import { TrainingStory } from "../../memory/StoryProviders";
import { createMemoryTrainingPorts } from "../../memory/memoryTraining";
import { demoIds } from "../../memory/demo";
import type { PlannedWorkout, RunLog } from "../../model/records";
import type { TrainingPorts } from "../../ports";

const today = dateKeyOf(new Date());
const yesterday = addDays(today, -1);
// The sample workouts' names. Named here, not inline, so the sample data is not read as a story title.
const EASY_NAME = "Easy run";
const REST_NAME = "Rest";

const workout = (id: string, date: string, overrides: Partial<PlannedWorkout> = {}): PlannedWorkout => ({
  id,
  athleteId: demoIds.athlete,
  date: date as PlannedWorkout["date"],
  title: EASY_NAME,
  type: "easy",
  distanceMetres: 10_000,
  durationSeconds: 3600,
  zone: 2,
  notes: "Keep it conversational. Finish with four relaxed strides.",
  ...overrides,
});
const run = (id: string, date: string, overrides: Partial<RunLog> = {}): RunLog => ({
  id,
  athleteId: demoIds.athlete,
  date: date as RunLog["date"],
  source: "manual",
  distanceMetres: 10_200,
  durationSeconds: 3540,
  zone: 2,
  createdAt: 1,
  updatedAt: 1,
  ...overrides,
});

const ports = createMemoryTrainingPorts({
  owner: demoIds.athlete,
  workouts: [
    workout("on-plan", yesterday),
    workout("zone", addDays(today, -2)),
    workout("cut", addDays(today, -3)),
    workout("due", today),
    workout("rest", addDays(today, 1), { title: REST_NAME, type: "rest", distanceMetres: undefined, durationSeconds: undefined, zone: undefined }),
  ],
  logs: [
    run("r1", yesterday),
    run("r2", addDays(today, -2), { zone: 3 }),
    run("r3", addDays(today, -3), { distanceMetres: 4_100, durationSeconds: 1500 }),
  ],
  diary: [{ athleteId: demoIds.athlete, date: addDays(today, -3), entry: { feeling: 3, comment: "Calf tightened at 4 km. I stopped." } }],
});

type Args = { ports: TrainingPorts; workoutId: string };

export default {
  title: "Training/Views/WorkoutDetail",
  component: WorkoutDetailView,
  args: { ports, workoutId: "on-plan" },
  argTypes: { ports: { control: false, table: { disable: true } } },
  decorators: [(Story: () => ReactNode) => <Box maw={390}><Story /></Box>],
  render: ({ ports: storyPorts, workoutId }: Args) => (
    <TrainingStory ports={storyPorts} uid={demoIds.athlete}>
      <WorkoutDetailView
        workoutId={workoutId}
        logHref={(id) => `/app/log/?w=${encodeURIComponent(id)}`}
        editLogHref={(ref) => `/app/log/?l=${encodeURIComponent(ref)}`}
        strengthHref={(date) => `/app/strength/?d=${date}`}
      />
    </TrainingStory>
  ),
};

/** A run within 10% of its plan: on plan. */
export const OnPlan = {};

/** On plan, but in a higher zone than planned. A soft note, and the verdict is unchanged. */
export const ZoneDiffers = { args: { workoutId: "zone" } };

/** A run stopped well short: cut short, with a way to say what happened. */
export const CutShort = { args: { workoutId: "cut" } };

/** A run that is due and not logged: add it by hand if Garmin did not record it. */
export const NotLoggedYet = { args: { workoutId: "due" } };

/** A rest day has no run. */
export const RestDay = { args: { workoutId: "rest" } };

/** The workout is not in the plan any more. */
export const NotFound = { args: { workoutId: "missing" } };
