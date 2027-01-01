import type { ReactNode } from "react";
import { Box } from "@mantine/core";
import { DrinksView, type DrinksViewProps } from "./DrinksView";
import { WellbeingStory } from "../../memory/StoryProviders";
import { createMemoryWellbeingPorts } from "../../memory/createMemoryWellbeingPorts";
import { buildDemoWellbeing, demoIds } from "../../memory/demo";
import type { WellbeingPorts } from "../../ports";

type Args = DrinksViewProps & { ports: WellbeingPorts };

const demo = createMemoryWellbeingPorts(buildDemoWellbeing());
const empty = createMemoryWellbeingPorts({});
const never = createMemoryWellbeingPorts({}, { reads: "never" });
const failing = createMemoryWellbeingPorts({}, { reads: "fail" });
const failingSave = createMemoryWellbeingPorts(buildDemoWellbeing(), { writes: "fail" });

export default {
  title: "Wellbeing/Views/Drinks",
  component: DrinksView,
  args: { ports: demo },
  argTypes: { ports: { control: false, table: { disable: true } } },
  decorators: [(Story: () => ReactNode) => <Box maw={390}><Story /></Box>],
  render: ({ ports, ...args }: Args) => (
    <WellbeingStory ports={ports} uid={demoIds.athlete}>
      <DrinksView {...args} />
    </WellbeingStory>
  ),
};

/** Twelve weeks of drinks, with most days logged. Today is on the form, and the chart is the last twelve weeks. */
export const Default = {};

/** Nothing is logged yet. The form is there, and the chart says so instead of showing empty bars. */
export const NothingLogged = { args: { ports: empty } };

/** A shorter window, as on a small screen. */
export const FourWeeks = { args: { weeks: 4 } };

/** Saving fails, so the message shows under the form. Press Save to see it. */
export const SaveFails = { args: { ports: failingSave } };

export const Loading = { args: { ports: never } };

export const ErrorState = { args: { ports: failing } };
