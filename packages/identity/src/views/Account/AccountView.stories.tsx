import { createMemoryIdentityPorts, demoIdentity } from "../../memory";
import { withIdentity } from "../../memory/withIdentity";
import { AccountView } from "./AccountView";

const asAlex = () => createMemoryIdentityPorts({ ...demoIdentity, currentUid: "athlete-alex" });
const asSam = () => createMemoryIdentityPorts({ ...demoIdentity, currentUid: "coach-sam" });

export default {
  title: "Identity/Views/Account",
  component: AccountView,
  args: { onSignOut: () => undefined, applyHref: "/app/apply/" },
};

// An athlete with no coach role sees the "Become a coach" link.
export const Athlete = {
  decorators: [withIdentity({ uid: "athlete-alex", roles: ["athlete"], ports: asAlex() })],
};

// A coach who is also an admin: no link, and the roles show as labels.
export const CoachAndAdmin = {
  decorators: [withIdentity({ uid: "coach-sam", roles: ["coach", "admin"], ports: asSam() })],
};

export const Suspended = {
  decorators: [
    withIdentity({
      uid: "athlete-alex",
      roles: ["athlete"],
      ports: createMemoryIdentityPorts({
        ...demoIdentity,
        currentUid: "athlete-alex",
        users: demoIdentity.users.map((u) => (u.uid === "athlete-alex" ? { ...u, status: "suspended" } : u)),
      }),
    }),
  ],
};

// A new account has no status yet. It reads as "New account", not as pending, and can still apply.
export const NewAccount = {
  decorators: [
    withIdentity({
      uid: "athlete-alex",
      roles: [],
      ports: createMemoryIdentityPorts({
        ...demoIdentity,
        currentUid: "athlete-alex",
        users: demoIdentity.users.map((u) => (u.uid === "athlete-alex" ? { ...u, roles: [], status: null } : u)),
      }),
    }),
  ],
};

export const Loading = {
  decorators: [
    withIdentity({
      uid: "athlete-alex",
      roles: ["athlete"],
      ports: { ...asAlex(), profiles: { get: () => new Promise(() => undefined) } },
    }),
  ],
};

export const NoProfile = {
  decorators: [
    withIdentity({
      uid: "athlete-alex",
      roles: ["athlete"],
      ports: { ...asAlex(), profiles: { get: async () => null } },
    }),
  ],
};

export const LoadError = {
  decorators: [
    withIdentity({
      uid: "athlete-alex",
      roles: ["athlete"],
      ports: { ...asAlex(), profiles: { get: () => Promise.reject(new Error("offline")) } },
    }),
  ],
};

// An athlete who chose kilometers. The distances choice shows it selected.
export const Kilometers = {
  decorators: [
    withIdentity({
      uid: "athlete-alex",
      roles: ["athlete"],
      ports: createMemoryIdentityPorts({ ...demoIdentity, currentUid: "athlete-alex", preferences: { "athlete-alex": { units: "km" } } }),
    }),
  ],
};
