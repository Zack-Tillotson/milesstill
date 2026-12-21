import type { StoryMeta, StoryObj } from "../../memory/storyTypes";
import { PortsFrame } from "../../memory/PortsFrame";
import { demoCoaching, demoIds } from "../../memory";
import { PublicCoachProfileView } from "./PublicCoachProfileView";

const meta: StoryMeta<typeof PublicCoachProfileView> = {
  title: "Coaching/Views/PublicCoachProfile",
  component: PublicCoachProfileView,
  args: { coachId: demoIds.coachId },
  decorators: [(Story) => <PortsFrame seed={demoCoaching}><Story /></PortsFrame>],
};

export default meta;
type Story = StoryObj<typeof PublicCoachProfileView>;

// Read-only, as an athlete or a visitor sees it, at phone width.
export const Default: Story = {
  render: (args) => (
    <div style={{ width: 360 }}>
      <PublicCoachProfileView {...args} />
    </div>
  ),
};

export const NotFound: Story = {
  args: { coachId: "no-such-coach" },
  decorators: [(Story) => <PortsFrame seed={demoCoaching}><Story /></PortsFrame>],
};

export const MissingLink: Story = {
  args: { coachId: undefined },
  decorators: [(Story) => <PortsFrame seed={demoCoaching}><Story /></PortsFrame>],
};

export const Loading: Story = {
  decorators: [(Story) => <PortsFrame seed={{ ...demoCoaching, delayMs: 60_000 }}><Story /></PortsFrame>],
};

export const LoadError: Story = {
  decorators: [(Story) => <PortsFrame seed={{ ...demoCoaching, failWith: "Network unavailable" }}><Story /></PortsFrame>],
};
