import { createMemoryIdentityPorts, demoIdentity } from "../../../memory";
import { withIdentity } from "../../../memory/withIdentity";
import { AgentAccessPanel } from "./AgentAccessPanel";

const asAlex = (agentKeys = demoIdentity.agentKeys) => createMemoryIdentityPorts({ ...demoIdentity, currentUid: "athlete-alex", agentKeys });
const DAY = 24 * 60 * 60 * 1000;

export default {
  title: "Identity/Views/Account/Agent access",
  component: AgentAccessPanel,
  args: { roles: ["athlete"] },
};

// An athlete with one working key and one revoked key. Only athlete scopes are offered.
export const Athlete = {
  decorators: [withIdentity({ uid: "athlete-alex", roles: ["athlete"], ports: asAlex() })],
};

// No keys yet.
export const NoKeys = {
  decorators: [withIdentity({ uid: "athlete-alex", roles: ["athlete"], ports: asAlex({}) })],
};

// A coach is offered the coach scopes and the shared ones, and no athlete-only scopes.
export const Coach = {
  args: { roles: ["coach"] },
  decorators: [withIdentity({ uid: "coach-sam", roles: ["coach"], ports: createMemoryIdentityPorts({ ...demoIdentity, currentUid: "coach-sam", agentKeys: {} }) })],
};

// Someone who is both: every scope.
export const AthleteAndCoach = {
  args: { roles: ["athlete", "coach"] },
  decorators: [withIdentity({ uid: "athlete-alex", roles: ["athlete", "coach"], ports: asAlex({}) })],
};

// Ten working keys: making another is not offered until one is revoked.
export const AtTheLimit = {
  decorators: [
    withIdentity({
      uid: "athlete-alex",
      roles: ["athlete"],
      ports: asAlex({
        "athlete-alex": Array.from({ length: 10 }, (_, i) => ({
          keyId: `limit-${i}`,
          name: `Key ${i + 1}`,
          scopes: ["plan:read" as const],
          createdAt: Date.now() - (i + 1) * DAY,
          expiresAt: Date.now() + 60 * DAY,
        })),
      }),
    }),
  ],
};

export const Loading = {
  decorators: [withIdentity({ uid: "athlete-alex", roles: ["athlete"], ports: { ...asAlex(), agentKeys: { ...asAlex().agentKeys, list: () => new Promise(() => undefined) } } })],
};

export const LoadError = {
  decorators: [
    withIdentity({
      uid: "athlete-alex",
      roles: ["athlete"],
      ports: { ...asAlex(), agentKeys: { ...asAlex().agentKeys, list: () => Promise.reject(new Error("offline")) } },
    }),
  ],
};
