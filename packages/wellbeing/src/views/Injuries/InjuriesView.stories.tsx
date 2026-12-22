import type { ReactNode } from "react";
import { Box } from "@mantine/core";
import { InjuriesView, type InjuriesViewProps } from "./InjuriesView";
import { WellbeingStory } from "../../memory/StoryProviders";
import { createMemoryWellbeingPorts } from "../../memory/createMemoryWellbeingPorts";
import { buildDemoWellbeing, demoIds } from "../../memory/demo";
import type { WellbeingPorts } from "../../ports";

type Args = InjuriesViewProps & { ports: WellbeingPorts };

const demo = createMemoryWellbeingPorts(buildDemoWellbeing());
const empty = createMemoryWellbeingPorts({});
const never = createMemoryWellbeingPorts({}, { reads: "never" });
const failing = createMemoryWellbeingPorts({}, { reads: "fail" });

export default {
  title: "Wellbeing/Views/Injuries",
  component: InjuriesView,
  args: { ports: demo, onSelect: () => undefined },
  argTypes: { ports: { control: false, table: { disable: true } } },
  decorators: [(Story: () => ReactNode) => <Box maw={390}><Story /></Box>],
  render: ({ ports, ...args }: Args) => (
    <WellbeingStory ports={ports} uid={demoIds.athlete}>
      <InjuriesView {...args} />
    </WellbeingStory>
  ),
};

/** An open calf injury that got worse and is now better, and a knee that healed. */
export const Default = {};

/** The athlete has nothing to report. */
export const NoInjuries = { args: { ports: empty } };

/** A coach's view: the same list, with nothing to report or change. */
export const ReadOnlyForCoach = {
  args: { readOnly: true, athleteId: demoIds.athlete },
  render: ({ ports, ...args }: Args) => (
    <WellbeingStory ports={ports} uid="coach-sam" roles={["coach"]}>
      <InjuriesView {...args} />
    </WellbeingStory>
  ),
};

export const Loading = { args: { ports: never } };

export const ErrorState = { args: { ports: failing } };
