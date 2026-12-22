import type { ReactNode } from "react";
import { Box } from "@mantine/core";
import { InjuryDetailView, type InjuryDetailViewProps } from "./InjuryDetailView";
import { WellbeingStory } from "../../memory/StoryProviders";
import { createMemoryWellbeingPorts } from "../../memory/createMemoryWellbeingPorts";
import { buildDemoWellbeing, demoIds } from "../../memory/demo";
import type { WellbeingPorts } from "../../ports";

type Args = InjuryDetailViewProps & { ports: WellbeingPorts };

const demo = createMemoryWellbeingPorts(buildDemoWellbeing());
const never = createMemoryWellbeingPorts({}, { reads: "never" });
const failing = createMemoryWellbeingPorts({}, { reads: "fail" });

export default {
  title: "Wellbeing/Views/InjuryDetail",
  component: InjuryDetailView,
  args: { ports: demo, injuryId: demoIds.calf, onBack: () => undefined },
  argTypes: { ports: { control: false, table: { disable: true } } },
  decorators: [(Story: () => ReactNode) => <Box maw={390}><Story /></Box>],
  render: ({ ports, ...args }: Args) => (
    <WellbeingStory ports={ports} uid={demoIds.athlete}>
      <InjuryDetailView {...args} />
    </WellbeingStory>
  ),
};

/** An open injury: the athlete adds an update, or marks it healed. Its history shows how it moved. */
export const Open = {};

/** A healed injury: its history is read only. */
export const Healed = { args: { injuryId: demoIds.knee } };

/** A coach's view of an open injury: the history, with nothing to change. */
export const ReadOnlyForCoach = {
  args: { readOnly: true, athleteId: demoIds.athlete },
  render: ({ ports, ...args }: Args) => (
    <WellbeingStory ports={ports} uid="coach-sam" roles={["coach"]}>
      <InjuryDetailView {...args} />
    </WellbeingStory>
  ),
};

export const NotFound = { args: { injuryId: "nope" } };

export const Loading = { args: { ports: never } };

export const ErrorState = { args: { ports: failing } };
