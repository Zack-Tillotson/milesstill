import { appRoutes, type AppRoute, type RouteSection } from "./routes";

/** The order sections appear in the navigation, and what each is called. */
export const sectionOrder: { section: RouteSection; label: string }[] = [
  { section: "athlete", label: "Training" },
  { section: "account", label: "Account" },
];

export type NavigationGroup = { section: RouteSection; label: string; items: AppRoute[] };

/** The side navigation: the routes that are listed, grouped by section, empty groups dropped. */
export function navigationFor(): NavigationGroup[] {
  const routes = appRoutes.filter((route) => route.nav);
  return sectionOrder
    .map(({ section, label }) => ({ section, label, items: routes.filter((route) => route.section === section) }))
    .filter((group) => group.items.length > 0);
}

/** The phone bottom bar: the owner's most-used destinations. */
export function mobileTabs(): AppRoute[] {
  return appRoutes.filter((route) => route.mobileTab);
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
