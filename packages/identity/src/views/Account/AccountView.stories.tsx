import { createMemoryIdentityPorts, demoIdentity } from "../../memory";
import { withIdentity } from "../../memory/withIdentity";
import { AccountView } from "./AccountView";

const asAlex = () => createMemoryIdentityPorts({ ...demoIdentity, currentUid: "alex" });
const asSam = () => createMemoryIdentityPorts({ ...demoIdentity, currentUid: "sam" });

export default {
  title: "Identity/Views/Account",
  component: AccountView,
  args: { onSignOut: () => undefined, applyHref: "/app/apply/" },
};

// An athlete with no coach role sees the "Become a coach" link.
export const Athlete = {
  decorators: [withIdentity({ uid: "alex", roles: ["athlete"], ports: asAlex() })],
};

// A coach who is also an admin: no link, and the roles show as labels.
export const CoachAndAdmin = {
  decorators: [withIdentity({ uid: "sam", roles: ["coach", "admin"], ports: asSam() })],
};

export const Suspended = {
  decorators: [
    withIdentity({
      uid: "alex",
      roles: ["athlete"],
      ports: createMemoryIdentityPorts({
        ...demoIdentity,
        currentUid: "alex",
        users: demoIdentity.users.map((u) => (u.uid === "alex" ? { ...u, status: "suspended" } : u)),
      }),
    }),
  ],
};

export const Loading = {
  decorators: [
    withIdentity({
      uid: "alex",
      roles: ["athlete"],
      ports: { ...asAlex(), profiles: { get: () => new Promise(() => undefined) } },
    }),
  ],
};

export const NoProfile = {
  decorators: [
    withIdentity({
      uid: "alex",
      roles: ["athlete"],
      ports: { ...asAlex(), profiles: { get: async () => null } },
    }),
  ],
};

export const LoadError = {
  decorators: [
    withIdentity({
      uid: "alex",
      roles: ["athlete"],
      ports: { ...asAlex(), profiles: { get: () => Promise.reject(new Error("offline")) } },
    }),
  ],
};
