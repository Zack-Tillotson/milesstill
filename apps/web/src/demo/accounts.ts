// The three demo accounts. Their ids are the ids every domain's demo data uses (coach-sam, athlete-alex, athlete-jo),
// and seeds.test.ts checks that the packages' seeds agree with them.
import type { AuthUserInfo } from "@milesstill/firebase";
import type { Role } from "@milesstill/identity";

export const DEMO_ROLES = ["athlete", "coach", "admin"] as const;
export type DemoRole = (typeof DEMO_ROLES)[number];

export const DEMO_IDS = {
  coach: "coach-sam",
  athlete: "athlete-alex",
  secondAthlete: "athlete-jo",
} as const;

export type DemoAccount = {
  /** The user the signed-in page shows (name, email). */
  user: AuthUserInfo;
  /** The roles the session holds for this demo role. */
  roles: Role[];
};

/**
 * The signed-in user for a demo role. The coach and admin is Sam Rivera. The admin role adds `admin` to the coach's
 * roles, so the demo can show the admin pages without a second account.
 */
export function demoAccountFor(role: DemoRole): DemoAccount {
  if (role === "athlete") {
    return {
      user: { uid: DEMO_IDS.athlete, displayName: "Alex Chen", email: "alex.chen@example.com", photoURL: null },
      roles: ["athlete"],
    };
  }
  return {
    user: { uid: DEMO_IDS.coach, displayName: "Sam Rivera", email: "sam.rivera@example.com", photoURL: null },
    roles: role === "admin" ? ["coach", "admin"] : ["coach"],
  };
}

/** The route a demo role opens first. Switching roles goes here, so the new role lands on a page it can open. */
export const DEMO_HOME: Record<DemoRole, string> = {
  athlete: "/app/",
  coach: "/app/coach/",
  admin: "/app/admin/users/",
};
