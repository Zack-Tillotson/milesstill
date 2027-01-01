import type { ReactNode } from "react";
import { Box } from "@mantine/core";
import { WeightView, type WeightViewProps } from "./WeightView";
import { WellbeingStory } from "../../memory/StoryProviders";
import { createMemoryWellbeingPorts } from "../../memory/createMemoryWellbeingPorts";
import { buildDemoWellbeing, demoIds } from "../../memory/demo";
import type { WellbeingPorts } from "../../ports";

type Args = WeightViewProps & { ports: WellbeingPorts };

const demo = createMemoryWellbeingPorts(buildDemoWellbeing());
const empty = createMemoryWellbeingPorts({});
const never = createMemoryWellbeingPorts({}, { reads: "never" });
const failing = createMemoryWellbeingPorts({}, { reads: "fail" });
const failingSave = createMemoryWellbeingPorts(buildDemoWellbeing(), { writes: "fail" });

export default {
  title: "Wellbeing/Views/Weight",
  component: WeightView,
  args: { ports: demo },
  argTypes: { ports: { control: false, table: { disable: true } } },
  decorators: [(Story: () => ReactNode) => <Box maw={390}><Story /></Box>],
  render: ({ ports, ...args }: Args) => (
    <WellbeingStory ports={ports} uid={demoIds.athlete}>
      <WeightView {...args} />
    </WellbeingStory>
  ),
};

/** Twelve weeks of weigh-ins with some days skipped. The line runs across a skipped day, and the chart shows the latest and the change. */
export const Default = {};

/** Nothing is recorded yet. The form is there, and the chart says so instead of drawing an empty frame. */
export const NothingRecorded = { args: { ports: empty } };

/** A shorter window, as on a small screen. */
export const FourWeeks = { args: { weeks: 4 } };

/** Saving fails, so the message shows under the form. Enter a weight and press Save to see it. */
export const SaveFails = { args: { ports: failingSave } };

export const Loading = { args: { ports: never } };

export const ErrorState = { args: { ports: failing } };
