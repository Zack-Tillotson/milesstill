// The route registry: the one list of every page in the app. Navigation, access control, and the
// placeholder pages are all built from it, so a feature never edits a shared nav component.
//
// To add a page: add an entry here, add app/<path>/page.tsx, and add the view under src/views.
// The tests in routes.test.ts fail if the registry and the page files disagree.

import type { IconName } from "@milesstill/core";

export type RouteSection = "athlete" | "account";

export type AppRoute = {
  /** A stable name, used in tests and links. */
  id: string;
  /** The URL path, with a trailing slash (the static export serves directories). */
  path: string;
  label: string;
  icon: IconName;
  section: RouteSection;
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
  /** An old address: the page sends the visitor on to this path, which is the page that replaced it. */
  redirectTo?: string;
  /** One line on what the page is for. Shown on the placeholder until the feature is built. */
  summary: string;
};

export const appRoutes: AppRoute[] = [
  // The owner: follow the plan, log runs, keep the diary, race.
  { id: "training", path: "/app/", label: "Training", icon: "week", section: "athlete", requirements: ["FR-008", "FR-010"], phase: 1, nav: true, mobileTab: true, summary: "This week's workouts as a list, and progress over the last twelve weeks." },
  { id: "plan", path: "/app/plan/", label: "Plan", icon: "plan", section: "athlete", requirements: ["FR-005"], phase: 1, nav: true, mobileTab: true, summary: "The one plan, edited in place." },
  { id: "check-in", path: "/app/check-in/", label: "Check-in", icon: "feeling", section: "athlete", requirements: ["FR-020", "FR-021", "FR-028", "FR-029"], phase: 1, nav: true, mobileTab: true, summary: "One entry a day: how it felt, notes, photos, drinks and weight, with injuries and the trends under it." },
  { id: "diary", path: "/app/diary/", label: "Check-in", icon: "feeling", section: "athlete", requirements: ["FR-020"], phase: 1, nav: false, redirectTo: "/app/check-in/", summary: "The old address of Check-in. It sends the visitor on." },
  { id: "workout", path: "/app/workout/", label: "Workout", icon: "week", section: "athlete", requirements: ["FR-008", "FR-009"], phase: 1, nav: false, query: ["w"], summary: "One planned workout in full: what was planned, the run against it, how it felt, and the links to log or edit the run. `w` is the planned workout." },
  { id: "log", path: "/app/log/", label: "Add a run by hand", icon: "log", section: "athlete", requirements: ["FR-009"], phase: 1, nav: false, query: ["w", "l"], summary: "Record a run Garmin did not, or open a run to edit it and read its comments. `w` is a planned workout; `l` is an existing or imported log." },
  { id: "strength", path: "/app/strength/", label: "Add a strength session", icon: "strength", section: "athlete", requirements: ["FR-025"], phase: 1, nav: false, query: ["d", "s"], summary: "Log a strength session by hand, or open one to change it. Garmin sessions arrive from the import." },
  { id: "garmin", path: "/app/garmin/", label: "Garmin", icon: "garmin", section: "athlete", requirements: ["FR-014", "FR-015", "FR-016", "FR-017", "FR-018", "FR-019"], phase: 2, nav: true, summary: "Connect a Garmin account and import runs." },
  { id: "race-day", path: "/app/race-day/", label: "Race", icon: "race", section: "athlete", requirements: ["FR-011"], phase: 3, nav: true, mobileTab: true, summary: "The race: its name, date and notes, the follower link, check-ins, and follower comments to hide or show." },



  // Account: the owner's details and settings.
  { id: "account", path: "/app/account/", label: "Account", icon: "settings", section: "account", requirements: ["FR-013"], phase: 1, nav: true, summary: "The signed-in user's details, and sign out." },
];

/** Pages anyone can open, signed in or not. They sit outside the signed-in shell. */
export type PublicRoute = { id: string; path: string; label: string; requirements: string[]; query?: readonly string[]; summary: string };

export const publicRoutes: PublicRoute[] = [
  { id: "landing", path: "/", label: "Home", requirements: [], summary: "The public landing page." },
  { id: "why", path: "/why-miles-still/", label: "Why Miles Still", requirements: ["FR-024"], summary: "The story behind the app, for anyone deciding whether it is for them. No sign-in." },
  { id: "sign-in", path: "/sign-in/", label: "Log in", requirements: ["FR-012", "FR-013"], summary: "Sign in with Google." },
  { id: "race", path: "/race/", label: "Race", requirements: ["FR-011"], query: ["t"], summary: "A follower's view of a race: read the updates, leave a comment." },
];
