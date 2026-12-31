// The demo account: the owner, Alex Chen. The ids are the ones every domain's demo data uses (athlete-alex), and
// seeds.test.ts checks that the packages' seeds agree with them. Demo mode signs in as the owner and nothing else.
import type { AuthUserInfo } from "@milesstill/firebase";

export const DEMO_ROLES = ["owner"] as const;
export type DemoRole = (typeof DEMO_ROLES)[number];

export const DEMO_IDS = {
  athlete: "athlete-alex",
} as const;

export type DemoAccount = {
  /** The user the signed-in page shows (name, email). */
  user: AuthUserInfo;
};

/** The signed-in user for the demo. Alex Chen is the owner. */
export function demoAccountFor(_role: DemoRole): DemoAccount {
  return { user: { uid: DEMO_IDS.athlete, displayName: "Alex Chen", email: "alex.chen@example.com", photoURL: null } };
}

/** The route the demo opens first. */
export const DEMO_HOME: Record<DemoRole, string> = {
  owner: "/app/",
};
