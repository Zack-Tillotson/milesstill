import { hasAccess, type Role } from "@milesstill/identity";
import { appRoutes, type AppRoute, type RouteSection } from "./routes";

/** The order sections appear in the navigation, and what each is called. */
export const sectionOrder: { section: RouteSection; label: string }[] = [
  { section: "athlete", label: "Training" },
  { section: "coach", label: "Coaching" },
  { section: "admin", label: "Admin" },
  { section: "account", label: "Account" },
];

/** Does a user holding these roles get to open this route? An empty role list means any signed-in user. */
export function canAccess(route: AppRoute, roles: readonly Role[]): boolean {
  return hasAccess(roles, route.roles);
}

/** The routes a user can open, in registry order. */
export function accessibleRoutes(roles: readonly Role[]): AppRoute[] {
  return appRoutes.filter((route) => canAccess(route, roles));
}

export type NavigationGroup = { section: RouteSection; label: string; items: AppRoute[] };

/** The side navigation for a user: only the routes they can open, grouped by section, empty groups dropped. */
export function navigationFor(roles: readonly Role[]): NavigationGroup[] {
  const routes = accessibleRoutes(roles).filter((route) => route.nav);
  return sectionOrder
    .map(({ section, label }) => ({ section, label, items: routes.filter((route) => route.section === section) }))
    .filter((group) => group.items.length > 0);
}

/** The phone bottom bar: the athlete's most-used destinations, when the user is an athlete. */
export function mobileTabsFor(roles: readonly Role[]): AppRoute[] {
  return accessibleRoutes(roles).filter((route) => route.mobileTab);
}

/** Find the registry route for a pathname. Tolerates a missing trailing slash. */
export function routeForPath(pathname: string): AppRoute | undefined {
  const path = pathname.endsWith("/") ? pathname : `${pathname}/`;
  return appRoutes.find((route) => route.path === path);
}

/**
 * The one navigation item to highlight for a pathname: the longest matching path, so a detail page
 * highlights the list it came from, and the home route matches only itself.
 */
export function activeRouteId(pathname: string): string | undefined {
  const path = pathname.endsWith("/") ? pathname : `${pathname}/`;
  const matches = appRoutes.filter((route) => route.nav && (route.path === "/app/" ? path === route.path : path.startsWith(route.path)));
  return matches.sort((a, b) => b.path.length - a.path.length)[0]?.id;
}
