import { createMemoryIdentityPorts, demoIdentity, type IdentitySeed } from "../../memory";
import { withIdentity } from "../../memory/withIdentity";
import { AdminApplicationsView } from "./AdminApplicationsView";

const asAdmin = (overrides: Partial<IdentitySeed> = {}) =>
  createMemoryIdentityPorts({ ...demoIdentity, currentUid: "coach-sam", ...overrides });

const decided: IdentitySeed["applications"] = [
  {
    uid: "kim",
    displayName: "Kim Otieno",
    email: "kim.otieno@example.com",
    reason: "Former team captain. I have coached 800 metre and 10 km groups for three years.",
    status: "approved",
    createdAt: Date.UTC(2026, 10, 20, 10),
    decidedAt: Date.UTC(2026, 10, 24, 15),
    decidedBy: "coach-sam",
    note: "Confirmed the club record.",
  },
];

export default {
  title: "Identity/Views/AdminApplications",
  component: AdminApplicationsView,
  args: {},
};

// An admin with one pending application: approve and reject are offered.
export const PendingApplication = {
  decorators: [withIdentity({ uid: "coach-sam", roles: ["coach", "admin"], ports: asAdmin() })],
};

// Pending first, then decided ones.
export const PendingAndDecided = {
  decorators: [
    withIdentity({
      uid: "coach-sam",
      roles: ["coach", "admin"],
      ports: asAdmin({ applications: [...demoIdentity.applications, ...decided] }),
    }),
  ],
};

export const Empty = {
  decorators: [withIdentity({ uid: "coach-sam", roles: ["coach", "admin"], ports: asAdmin({ applications: [] }) })],
};

export const Loading = {
  decorators: [
    withIdentity({
      uid: "coach-sam",
      roles: ["coach", "admin"],
      ports: { ...asAdmin(), applications: { ...asAdmin().applications, subscribe: () => () => undefined } },
    }),
  ],
};

export const LoadError = {
  decorators: [
    withIdentity({
      uid: "coach-sam",
      roles: ["coach", "admin"],
      ports: {
        ...asAdmin(),
        applications: {
          ...asAdmin().applications,
          subscribe: (_onChange: unknown, onError?: (error: unknown) => void) => {
            queueMicrotask(() => onError?.(new Error("offline")));
            return () => undefined;
          },
        },
      },
    }),
  ],
};

// Not an admin: the view refuses, whatever the route says.
export const NotAdmin = {
  decorators: [withIdentity({ uid: "athlete-alex", roles: ["athlete"], ports: asAdmin() })],
};
