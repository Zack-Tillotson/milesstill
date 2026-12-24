// Sample accounts for Storybook, tests and demo mode. The coach and admin is Sam Rivera. The ids match the other
// domains' demo data: coach-sam, athlete-alex and athlete-jo (see apps/web/src/demo).
import type { AgentKeySummary } from "../model/agentKeys";
import type { UserPreferences } from "../model/preferences";
import type { CoachApplication, UserStatus } from "../model/records";
import type { UserSummary } from "../ports";
import type { Role } from "../roles";

export type IdentitySeed = {
  /** The signed-in user the ports act for. Used by `applications.submit` and as the decider. */
  currentUid: string;
  users: UserSummary[];
  applications: CoachApplication[];
  /** uid to stored preferences. A user with no entry has chosen nothing, so the default unit applies. */
  preferences?: Record<string, UserPreferences>;
  /** uid to that person's agent keys, newest first (D-124). Secrets are never seeded: they are shown once, when made. */
  agentKeys?: Record<string, AgentKeySummary[]>;
};

const user = (uid: string, displayName: string, roles: Role[], status: UserStatus): UserSummary => ({
  uid,
  displayName,
  email: `${displayName.toLowerCase().replace(" ", ".")}@example.com`,
  roles,
  status,
});

export const demoIdentity: IdentitySeed = {
  currentUid: "coach-sam",
  users: [
    /* @__PURE__ */ user("coach-sam", "Sam Rivera", ["coach", "admin"], "active"),
    /* @__PURE__ */ user("athlete-alex", "Alex Chen", ["athlete"], "active"),
    /* @__PURE__ */ user("athlete-jo", "Jo Park", [], "pending"),
  ],
  preferences: { "coach-sam": { units: "mi" }, "athlete-alex": { units: "mi" } },
  agentKeys: {
    "athlete-alex": [
      {
        keyId: "demo-key-1",
        name: "Training assistant",
        scopes: ["plan:read", "runs:read", "runs:write"],
        createdAt: Date.parse("2026-11-01T09:00:00Z"),
        expiresAt: Date.parse("2027-01-30T09:00:00Z"),
        lastUsedAt: Date.parse("2026-12-20T18:30:00Z"),
      },
      {
        keyId: "demo-key-0",
        name: "Old script",
        scopes: ["plan:read"],
        createdAt: Date.parse("2026-06-01T09:00:00Z"),
        expiresAt: Date.parse("2026-09-01T09:00:00Z"),
        revokedAt: Date.parse("2026-07-15T12:00:00Z"),
      },
    ],
  },
  applications: [
    {
      uid: "athlete-jo",
      displayName: "Jo Park",
      email: "jo.park@example.com",
      reason:
        "I have coached a running club for six years, mostly first-time marathon runners. I would like to take on athletes training for a marathon or an ultramarathon.",
      status: "pending",
      createdAt: Date.UTC(2026, 11, 14, 9, 30),
    },
  ],
};
