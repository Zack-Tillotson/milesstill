import { createMemoryIdentityPorts, demoIdentity, type IdentitySeed } from "../../memory";
import { withIdentity } from "../../memory/withIdentity";
import { AdminUsersView } from "./AdminUsersView";

const asAdmin = (overrides: Partial<IdentitySeed> = {}) =>
  createMemoryIdentityPorts({ ...demoIdentity, currentUid: "coach-sam", ...overrides });

export default {
  title: "Identity/Views/AdminUsers",
  component: AdminUsersView,
  args: {},
};

// Three accounts: an admin and coach, an athlete, and a pending applicant.
export const Default = {
  decorators: [withIdentity({ uid: "coach-sam", roles: ["coach", "admin"], ports: asAdmin() })],
};

// A suspended account shows Reinstate instead of Suspend.
export const WithSuspended = {
  decorators: [
    withIdentity({
      uid: "coach-sam",
      roles: ["coach", "admin"],
      ports: asAdmin({
        users: demoIdentity.users.map((u) => (u.uid === "athlete-alex" ? { ...u, status: "suspended" as const } : u)),
      }),
    }),
  ],
};

// The only active admin: its admin switch and Suspend are blocked, with the reason shown.
export const LastActiveAdmin = {
  decorators: [
    withIdentity({
      uid: "coach-sam",
      roles: ["coach", "admin"],
      ports: asAdmin({ users: demoIdentity.users.filter((u) => u.uid !== "athlete-jo") }),
    }),
  ],
};

export const Empty = {
  decorators: [withIdentity({ uid: "coach-sam", roles: ["coach", "admin"], ports: asAdmin({ users: [] }) })],
};

export const Loading = {
  decorators: [
    withIdentity({
      uid: "coach-sam",
      roles: ["coach", "admin"],
      ports: { ...asAdmin(), admin: { ...asAdmin().admin, subscribeUsers: () => () => undefined } },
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
        admin: {
          ...asAdmin().admin,
          subscribeUsers: (_onChange: unknown, onError?: (error: unknown) => void) => {
            queueMicrotask(() => onError?.(new Error("offline")));
            return () => undefined;
          },
        },
      },
    }),
  ],
};

export const NotAdmin = {
  decorators: [withIdentity({ uid: "athlete-alex", roles: ["athlete"], ports: asAdmin() })],
};
