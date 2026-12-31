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
  { id: "garmin", path: "/app/garmin/", label: "Garmin", icon: "garmin", section: "athlete", roles: ["athlete"], requirements: ["FR-014", "FR-015", "FR-016", "FR-017", "FR-018", "FR-019"], phase: 2, nav: true, summary: "Connect a Garmin account and import runs." },
  { id: "race-day", path: "/app/race-day/", label: "Race Day", icon: "race", section: "athlete", roles: ["athlete"], requirements: ["FR-011"], phase: 3, nav: true, query: ["e"], summary: "Create a race page, share the link, post check-ins, and hide follower comments." },



  // Account: any signed-in user.
  { id: "account", path: "/app/account/", label: "Account", icon: "settings", section: "account", roles: [], requirements: ["FR-013"], phase: 1, nav: true, summary: "The signed-in user's details, and sign out." },
];

/** Pages anyone can open, signed in or not. They sit outside the signed-in shell. */
export type PublicRoute = { id: string; path: string; label: string; requirements: string[]; query?: readonly string[]; summary: string };

export const publicRoutes: PublicRoute[] = [
  { id: "landing", path: "/", label: "Home", requirements: [], summary: "The public landing page." },
  { id: "why", path: "/why-miles-still/", label: "Why Miles Still", requirements: ["FR-024"], summary: "The story behind the app, for anyone deciding whether it is for them. No sign-in." },
  { id: "sign-in", path: "/sign-in/", label: "Log in", requirements: ["FR-012", "FR-013"], summary: "Sign in with Google." },
  { id: "race", path: "/race/", label: "Race", requirements: ["FR-011"], query: ["t"], summary: "A follower's view of a race: read check-ins, leave a comment." },
];
