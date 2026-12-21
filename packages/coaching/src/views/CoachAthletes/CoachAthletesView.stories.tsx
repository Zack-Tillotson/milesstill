import type { StoryMeta, StoryObj } from "../../memory/storyTypes";
import { PortsFrame } from "../../memory/PortsFrame";
import { demoCoaching, demoIds } from "../../memory";
import type { ClientSummary } from "../../model/records";
import { CoachAthletesView } from "./CoachAthletesView";

const now = Date.now();
const athlete = (overrides: Partial<ClientSummary> & { athleteId: string; displayName: string }): ClientSummary => ({
  plannedRuns7d: 4,
  completedRuns7d: 4,
  missedRuns7d: 0,
  unreadMessages: 0,
  unreadComments: 0,
  updatedAt: now,
  ...overrides,
});

const meta: StoryMeta<typeof CoachAthletesView> = {
  title: "Coaching/Views/CoachAthletes",
  component: CoachAthletesView,
  args: {
    coachId: demoIds.coachId,
    athleteHref: (athleteId: string) => `/app/coach/athlete/?a=${athleteId}`,
    invitationsHref: "/app/coach/invitations/",
  },
  decorators: [(Story) => <PortsFrame seed={demoCoaching}><Story /></PortsFrame>],
};

export default meta;
type Story = StoryObj<typeof CoachAthletesView>;

// Alex has a missed run and unread messages, so is marked. Jo is up to date.
export const Default: Story = {};

export const Empty: Story = {
  decorators: [(Story) => <PortsFrame seed={{ clients: { [demoIds.coachId]: [] } }}><Story /></PortsFrame>],
};

// Several athletes need attention. Each is marked with text as well as colour, and they sort first.
export const NeedingAttention: Story = {
  decorators: [(Story) => (
    <PortsFrame
      seed={{
        clients: {
          [demoIds.coachId]: [
            athlete({ athleteId: "a1", displayName: "Alex Chen", missedRuns7d: 2, completedRuns7d: 2, plannedRuns7d: 5, lastLogDate: "2026-12-17", unreadMessages: 1 }),
            athlete({ athleteId: "a2", displayName: "Jo Park", unreadComments: 3, lastLogDate: "2026-12-20" }),
            athlete({ athleteId: "a3", displayName: "Sam Lee", lastLogDate: "2026-12-20" }),
          ],
        },
      }}
    >
      <Story />
    </PortsFrame>
  )],
};

export const Loading: Story = {
  decorators: [(Story) => <PortsFrame seed={{ ...demoCoaching, delayMs: 60_000 }}><Story /></PortsFrame>],
};

export const LoadError: Story = {
  decorators: [(Story) => <PortsFrame seed={{ ...demoCoaching, failWith: "Network unavailable" }}><Story /></PortsFrame>],
};
