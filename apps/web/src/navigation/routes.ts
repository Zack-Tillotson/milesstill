// The route registry: the one list of every page in the app. Navigation, access control, and the
// placeholder pages are all built from it, so a feature never edits a shared nav component.
//
// To add a page: add an entry here, add app/<path>/page.tsx, and add the view under src/views.
// The tests in routes.test.ts fail if the registry and the page files disagree.

import type { Role } from "@milesstill/identity";
import type { IconName } from "@milesstill/core";

export type RouteSection = "athlete" | "coach" | "admin" | "account";

export type AppRoute = {
  /** A stable name, used in tests and links. */
  id: string;
  /** The URL path, with a trailing slash (the static export serves directories). */
  path: string;
  label: string;
  icon: IconName;
  section: RouteSection;
  /** Any one of these roles grants access. An empty list means any signed-in user. */
  roles: Role[];
  /** The PRD requirement ids this page delivers. */
  requirements: string[];
  /** The PRD release phase (docs/prd.md section 11), or "deferred" for a requirement moved out of the MVP. */
  phase: 1 | 2 | 3 | "deferred";
  /** Listed in the navigation. Detail pages reached from a list set this to false. */
  nav: boolean;
  /** One of the (up to four) phone bottom-bar tabs. */
  mobileTab?: boolean;
  /** Dynamic records are chosen by query parameter, because a static export cannot pre-render every id. One letter each. */
  query?: readonly string[];
  /** One line on what the page is for. Shown on the placeholder until the feature is built. */
  summary: string;
};

export const appRoutes: AppRoute[] = [
  // Athlete: follow the plan, log runs, talk to the coach.
  { id: "training", path: "/app/", label: "Training", icon: "week", section: "athlete", roles: ["athlete"], requirements: ["FR-008", "FR-010"], phase: 1, nav: true, mobileTab: true, summary: "This week's workouts as a list, and progress over the last twelve weeks." },
  { id: "check-in", path: "/app/check-in/", label: "Check-in", icon: "feeling", section: "athlete", roles: ["athlete"], requirements: ["FR-020"], phase: 1, nav: true, mobileTab: true, summary: "How the athlete feels, with a note and photos for their coach. Injuries are reported and updated here." },
  { id: "log", path: "/app/log/", label: "Add a run by hand", icon: "log", section: "athlete", roles: ["athlete"], requirements: ["FR-009"], phase: 1, nav: false, query: ["w", "l"], summary: "Record a run Garmin did not, or open a run to edit it and read its comments. `w` is a planned workout; `l` is an existing or imported log." },
  { id: "strength", path: "/app/strength/", label: "Add a strength session", icon: "strength", section: "athlete", roles: ["athlete"], requirements: ["FR-025"], phase: 1, nav: false, query: ["d", "s"], summary: "Log a strength session by hand, or open one to change it. Garmin sessions arrive from the import." },
  { id: "messages", path: "/app/messages/", label: "Messages", icon: "message", section: "athlete", roles: ["athlete"], requirements: ["FR-008"], phase: 1, nav: true, mobileTab: true, summary: "The conversation with the athlete's coach." },
  { id: "garmin", path: "/app/garmin/", label: "Garmin", icon: "garmin", section: "athlete", roles: ["athlete"], requirements: ["FR-014", "FR-015", "FR-016", "FR-017", "FR-018", "FR-019"], phase: 2, nav: true, summary: "Connect a Garmin account and import runs." },
  { id: "race-day", path: "/app/race-day/", label: "Race Day", icon: "race", section: "athlete", roles: ["athlete"], requirements: ["FR-011"], phase: 3, nav: true, query: ["e"], summary: "Create a race page, share the link, post check-ins, and hide follower comments." },

  // Coach: invite athletes, plan, monitor, message.
  { id: "coach-athletes", path: "/app/coach/", label: "Athletes", icon: "athletes", section: "coach", roles: ["coach"], requirements: ["FR-004", "FR-006"], phase: 1, nav: true, summary: "All of the coach's athletes, and who needs attention." },
  { id: "coach-athlete", path: "/app/coach/athlete/", label: "Athlete", icon: "athlete", section: "coach", roles: ["coach"], requirements: ["FR-006", "FR-007"], phase: 1, nav: false, query: ["a", "t"], summary: "One athlete: their calendar, progress, runs, health, messages, and comments. `t` opens a tab." },
  { id: "coach-plans", path: "/app/coach/plans/", label: "Plans", icon: "plan", section: "coach", roles: ["coach"], requirements: ["FR-005"], phase: 1, nav: true, query: ["p"], summary: "Create, edit, and assign training plans, from scratch or a template." },
  { id: "coach-invitations", path: "/app/coach/invitations/", label: "Invitations", icon: "invite", section: "coach", roles: ["coach"], requirements: ["FR-004"], phase: 1, nav: true, summary: "Create a one-day, single-use invitation link for an athlete." },
  { id: "coach-profile", path: "/app/coach/profile/", label: "Profile", icon: "coach", section: "coach", roles: ["coach"], requirements: ["FR-003"], phase: 1, nav: true, summary: "The coach's profile and pricing, reached by direct link only." },

  // Admin: users, coach applications, plan templates.
  { id: "admin-users", path: "/app/admin/users/", label: "Users", icon: "athletes", section: "admin", roles: ["admin"], requirements: ["FR-002"], phase: 1, nav: true, summary: "All users, their roles, and suspension." },
  { id: "admin-applications", path: "/app/admin/applications/", label: "Applications", icon: "invite", section: "admin", roles: ["admin"], requirements: ["FR-002", "FR-012"], phase: 1, nav: true, summary: "Approve or reject coach applications." },
  { id: "admin-templates", path: "/app/admin/templates/", label: "Templates", icon: "template", section: "admin", roles: ["admin"], requirements: ["FR-001"], phase: "deferred", nav: false, query: ["t"], summary: "Deferred after the MVP (D-075). The library of plan templates coaches can start from." },

  // Account: any signed-in user.
  { id: "account", path: "/app/account/", label: "Account", icon: "settings", section: "account", roles: [], requirements: ["FR-013"], phase: 1, nav: true, summary: "The signed-in user's details, and sign out." },
  { id: "apply", path: "/app/apply/", label: "Become a coach", icon: "coach", section: "account", roles: [], requirements: ["FR-012"], phase: 1, nav: false, summary: "Apply for a coach account. An admin approves it." },
];

/** Pages anyone can open, signed in or not. They sit outside the signed-in shell. */
export type PublicRoute = { id: string; path: string; label: string; requirements: string[]; query?: readonly string[]; summary: string };

export const publicRoutes: PublicRoute[] = [
  { id: "landing", path: "/", label: "Home", requirements: [], summary: "The public landing page." },
  { id: "why", path: "/why-miles-still/", label: "Why Miles Still", requirements: ["FR-024"], summary: "The story behind the app, for anyone deciding whether it is for them. No sign-in." },
  { id: "sign-in", path: "/sign-in/", label: "Log in", requirements: ["FR-012", "FR-013"], summary: "Sign in with Google." },
  { id: "invite", path: "/invite/", label: "Accept an invitation", requirements: ["FR-004", "FR-012"], query: ["i"], summary: "Accept a coach's invitation: sign in, then accept." },
  { id: "race", path: "/race/", label: "Race", requirements: ["FR-011"], query: ["t"], summary: "A follower's view of a race: read check-ins, leave a comment." },
  { id: "coach-public", path: "/coaches/", label: "Coach", requirements: ["FR-003"], query: ["c"], summary: "A coach's public profile, reached by direct link only." },
];
