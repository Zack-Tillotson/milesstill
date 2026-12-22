import type { StoryMeta, StoryObj } from "../../memory/storyTypes";
import { PortsFrame } from "../../memory/PortsFrame";
import { demoCoaching, demoIds } from "../../memory";
import { CoachProfileEditorView } from "./CoachProfileEditorView";

const meta: StoryMeta<typeof CoachProfileEditorView> = {
  title: "Coaching/Views/CoachProfileEditor",
  component: CoachProfileEditorView,
  args: {
    coachId: demoIds.coachId,
    profileUrlFor: (coachId: string) => `https://milesstill.example/coaches/?c=${coachId}`,
  },
  decorators: [(Story) => <PortsFrame seed={demoCoaching}><Story /></PortsFrame>],
};

export default meta;
type Story = StoryObj<typeof CoachProfileEditorView>;

// An existing profile, with qualifications and two offerings.
export const Default: Story = {};

// A coach who has not saved a profile yet starts with a blank form.
export const NewProfile: Story = {
  decorators: [(Story) => <PortsFrame seed={{ coach: { coachId: demoIds.coachId, displayName: demoIds.coachName } }}><Story /></PortsFrame>],
};

export const Loading: Story = {
  decorators: [(Story) => <PortsFrame seed={{ ...demoCoaching, delayMs: 60_000 }}><Story /></PortsFrame>],
};

export const LoadError: Story = {
  decorators: [(Story) => <PortsFrame seed={{ ...demoCoaching, failWith: "Network unavailable" }}><Story /></PortsFrame>],
};
