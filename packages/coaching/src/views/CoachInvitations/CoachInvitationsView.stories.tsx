import type { StoryMeta, StoryObj } from "../../memory/storyTypes";
import { PortsFrame } from "../../memory/PortsFrame";
import { demoCoaching, demoIds } from "../../memory";
import { CoachInvitationsView } from "./CoachInvitationsView";

const meta: StoryMeta<typeof CoachInvitationsView> = {
  title: "Coaching/Views/CoachInvitations",
  component: CoachInvitationsView,
  args: {
    coachId: demoIds.coachId,
    inviteUrlFor: (invitationId: string) => `https://milesstill.example/invite/?i=${invitationId}`,
  },
  decorators: [(Story) => <PortsFrame seed={demoCoaching}><Story /></PortsFrame>],
};

export default meta;
type Story = StoryObj<typeof CoachInvitationsView>;

// One open invitation and one expired one. Each open invitation has a revoke action.
export const Default: Story = {};

export const Empty: Story = {
  decorators: [(Story) => <PortsFrame seed={{ coach: { coachId: demoIds.coachId, displayName: demoIds.coachName } }}><Story /></PortsFrame>],
};

export const Loading: Story = {
  decorators: [(Story) => <PortsFrame seed={{ ...demoCoaching, delayMs: 60_000 }}><Story /></PortsFrame>],
};

export const LoadError: Story = {
  decorators: [(Story) => <PortsFrame seed={{ ...demoCoaching, failWith: "Permission denied" }}><Story /></PortsFrame>],
};

export const Narrow: Story = {
  // 360px phone, less the story's padding.
  render: (args) => (
    <div style={{ width: 328 }}>
      <CoachInvitationsView {...args} />
    </div>
  ),
};
