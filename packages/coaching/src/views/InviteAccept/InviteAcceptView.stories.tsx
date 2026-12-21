import type { StoryMeta, StoryObj } from "../../memory/storyTypes";
import { PortsFrame } from "../../memory/PortsFrame";
import type { CoachingSeed } from "../../memory";
import { InviteAcceptView } from "./InviteAcceptView";

// Fixed clock, so the invitation states do not change with the calendar.
const NOW = Date.UTC(2026, 11, 20, 9, 0);
const DAY = 24 * 60 * 60 * 1000;
const base = { coachId: "coach-sam", coachDisplayName: "Sam Rivera", athleteLabel: "Riley Morgan", createdAt: NOW - 3600_000 };

function seedWith(status: "pending" | "accepted" | "revoked", expiresAt = NOW - 3600_000 + DAY): CoachingSeed {
  return {
    now: () => NOW,
    invitations: [{ ...base, id: "invite-1", status, expiresAt }],
  };
}

const meta: StoryMeta<typeof InviteAcceptView> = {
  title: "Coaching/Views/InviteAccept",
  component: InviteAcceptView,
  args: {
    invitationId: "invite-1",
    signedIn: false,
    onSignIn: () => undefined,
    appHref: "/app/",
  },
};

export default meta;
type Story = StoryObj<typeof InviteAcceptView>;

// The invitee has not signed in. The primary action is to continue with Google.
export const ValidSignedOut: Story = {
  decorators: [(Story) => <PortsFrame seed={seedWith("pending")}><Story /></PortsFrame>],
};

// Signed in: accepting it joins the coach.
export const ValidSignedIn: Story = {
  args: { signedIn: true },
  decorators: [(Story) => <PortsFrame seed={seedWith("pending")}><Story /></PortsFrame>],
};

export const Expired: Story = {
  args: { signedIn: true },
  decorators: [(Story) => <PortsFrame seed={seedWith("pending", NOW - 1)}><Story /></PortsFrame>],
};

export const Revoked: Story = {
  decorators: [(Story) => <PortsFrame seed={seedWith("revoked")}><Story /></PortsFrame>],
};

export const Accepted: Story = {
  args: { signedIn: true },
  decorators: [(Story) => <PortsFrame seed={seedWith("accepted")}><Story /></PortsFrame>],
};

export const NotFound: Story = {
  args: { invitationId: "no-such-invitation", signedIn: true },
  decorators: [(Story) => <PortsFrame seed={{ now: () => NOW }}><Story /></PortsFrame>],
};

export const IncompleteLink: Story = {
  args: { invitationId: undefined },
  decorators: [(Story) => <PortsFrame seed={{ now: () => NOW }}><Story /></PortsFrame>],
};

export const Loading: Story = {
  args: { signedIn: true },
  decorators: [(Story) => <PortsFrame seed={{ ...seedWith("pending"), delayMs: 60_000 }}><Story /></PortsFrame>],
};

export const ErrorChecking: Story = {
  args: { signedIn: true },
  decorators: [(Story) => <PortsFrame seed={{ ...seedWith("pending"), failWith: "Network unavailable" }}><Story /></PortsFrame>],
};
