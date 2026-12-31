import { createMemoryIdentityPorts, demoIdentity } from "../../memory";
import { withIdentity } from "../../memory/withIdentity";
import { AccountView } from "./AccountView";

const asAlex = () => createMemoryIdentityPorts({ ...demoIdentity, currentUid: "athlete-alex" });

export default {
  title: "Identity/Views/Account",
  component: AccountView,
  args: { onSignOut: () => undefined, applyHref: "/app/apply/" },
};

export const Athlete = {
  decorators: [withIdentity({ uid: "athlete-alex", ports: asAlex() })],
};

export const Suspended = {
  decorators: [
    withIdentity({
      uid: "athlete-alex",
      ports: createMemoryIdentityPorts({
        ...demoIdentity,
        currentUid: "athlete-alex",
        users: demoIdentity.users.map((u) => (u.uid === "athlete-alex" ? { ...u } : u)),
      }),
    }),
  ],
};

export const NewAccount = {
  decorators: [
    withIdentity({
      uid: "athlete-alex",
      ports: createMemoryIdentityPorts({
        ...demoIdentity,
        currentUid: "athlete-alex",
        users: demoIdentity.users.map((u) => (u.uid === "athlete-alex" ? { ...u, status: null } : u)),
      }),
    }),
  ],
};

export const Loading = {
  decorators: [
    withIdentity({
      uid: "athlete-alex",
      ports: { ...asAlex(), profiles: { get: () => new Promise(() => undefined) } },
    }),
  ],
};

export const NoProfile = {
  decorators: [
    withIdentity({
      uid: "athlete-alex",
      ports: { ...asAlex(), profiles: { get: async () => null } },
    }),
  ],
};

export const LoadError = {
  decorators: [
    withIdentity({
      uid: "athlete-alex",
      ports: { ...asAlex(), profiles: { get: () => Promise.reject(new Error("offline")) } },
    }),
  ],
};

// An athlete who chose kilometers. The distances choice shows it selected.
export const Kilometers = {
  decorators: [
    withIdentity({
      uid: "athlete-alex",
      ports: createMemoryIdentityPorts({ ...demoIdentity, currentUid: "athlete-alex", preferences: { "athlete-alex": { units: "km" } } }),
    }),
  ],
};
