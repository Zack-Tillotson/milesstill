import { createMemoryIdentityPorts, demoIdentity, type IdentitySeed } from "../../memory";
import { withIdentity } from "../../memory/withIdentity";
import { ApplyCoachView } from "./ApplyCoachView";

const alexApplying = (applications: IdentitySeed["applications"] = []) =>
  createMemoryIdentityPorts({ ...demoIdentity, currentUid: "athlete-alex", applications });

const alexWith = (status: "approved" | "rejected") =>
  alexApplying([
    {
      uid: "athlete-alex",
      displayName: "Alex Chen",
      email: "alex.chen@example.com",
      reason: "I run a Saturday group and want to coach more formally.",
      status,
      createdAt: Date.UTC(2026, 10, 2, 8),
      decidedAt: Date.UTC(2026, 10, 9, 17),
      decidedBy: "coach-sam",
    },
  ]);

export default {
  title: "Identity/Views/ApplyCoach",
  component: ApplyCoachView,
  args: {},
};

// No application yet: the form.
export const Default = {
  decorators: [withIdentity({ uid: "athlete-alex", roles: ["athlete"], ports: alexApplying() })],
};

// Sent and waiting for an admin.
export const Pending = {
  decorators: [withIdentity({ uid: "athlete-jo", roles: [], ports: createMemoryIdentityPorts({ ...demoIdentity, currentUid: "athlete-jo" }) })],
};

export const Approved = {
  decorators: [withIdentity({ uid: "athlete-alex", roles: ["athlete"], ports: alexWith("approved") })],
};

export const Rejected = {
  decorators: [withIdentity({ uid: "athlete-alex", roles: ["athlete"], ports: alexWith("rejected") })],
};

export const Loading = {
  decorators: [
    withIdentity({
      uid: "athlete-alex",
      roles: ["athlete"],
      ports: { ...alexApplying(), applications: { ...alexApplying().applications, get: () => new Promise(() => undefined) } },
    }),
  ],
};

export const LoadError = {
  decorators: [
    withIdentity({
      uid: "athlete-alex",
      roles: ["athlete"],
      ports: { ...alexApplying(), applications: { ...alexApplying().applications, get: () => Promise.reject(new Error("offline")) } },
    }),
  ],
};
