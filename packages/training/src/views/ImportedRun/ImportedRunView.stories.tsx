import type { ReactNode } from "react";
import { Box } from "@mantine/core";
import { ImportedRunView, type ImportedRunViewProps } from "./ImportedRunView";
import { TrainingStory } from "../../memory/StoryProviders";
import { createMemoryTrainingPorts, type TrainingSeed } from "../../memory/memoryTraining";
import { demoIds, demoTraining } from "../../memory/demo";
import type { TrainingPorts } from "../../ports";
import type { RunLog } from "../../model/records";

type Args = ImportedRunViewProps & { ports: TrainingPorts };

const demo = createMemoryTrainingPorts(demoTraining);
const imported = demoTraining.logs.find((log) => log.source === "garmin") as RunLog;
const manual = demoTraining.logs.find((log) => log.source === "manual") as RunLog;

// The same import, with the athlete's changes undone: current values equal the imported ones.
const untouched: TrainingSeed = {
  ...demoTraining,
  logs: demoTraining.logs.map((log) =>
    log.id === imported.id && log.original
      ? { ...log, distanceMetres: log.original.distanceMetres, durationSeconds: log.original.durationSeconds, comment: undefined }
      : log,
  ),
};

const never: TrainingPorts = { ...demo, logs: { ...demo.logs, getLog: () => new Promise(() => undefined) } };
const failing: TrainingPorts = { ...demo, logs: { ...demo.logs, getLog: async () => Promise.reject(new Error("Offline")) } };

const meta = {
  title: "Training/Views/ImportedRun",
  component: ImportedRunView,
  args: {
    ports: demo,
    logId: imported.id,
    date: imported.date,
    onSaved: () => undefined,
  },
  argTypes: { ports: { control: false, table: { disable: true } }, onSaved: { control: false } },
  decorators: [
    (Story: () => ReactNode) => (
      <Box maw={390}>
        <Story />
      </Box>
    ),
  ],
  render: ({ ports, ...args }: Args) => (
    <TrainingStory ports={ports} uid={demoIds.athlete}>
      <ImportedRunView {...args} />
    </TrainingStory>
  ),
};

export default meta;

/** A Garmin import the athlete has corrected: the imported and current values differ, and reset is offered. */
export const ImportedWithEdits = {};

/** A Garmin import that has not been changed: the values match and reset is not needed. */
export const ImportedUnedited = {
  args: { ports: createMemoryTrainingPorts(untouched) },
};

/** A run the athlete logged by hand: no import values to compare. */
export const ManualRun = {
  args: { logId: manual.id, date: manual.date },
};

export const NotFound = {
  args: { logId: "missing-log", date: imported.date },
};

export const Loading = {
  args: { ports: never },
};

export const ErrorState = {
  args: { ports: failing },
};
