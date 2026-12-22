import { parseRoles, type Role } from "@milesstill/identity";

// Dev only. No server writes roles until the invitation and admin flows exist, so an agent working on
// one area needs a way to act as another role. Set it with a query parameter, e.g. ?roles=coach,athlete.
// The choice lasts for the browser tab (sessionStorage). An empty value clears it.
// In a production build this returns null and the code is removed.
const KEY = "milesstill.devRoles";

export function devRolesOverride(): Role[] | null {
  if (process.env.NODE_ENV === "production" || typeof window === "undefined") return null;
  try {
    const fromUrl = new URLSearchParams(window.location.search).get("roles");
    if (fromUrl !== null) {
      if (fromUrl === "") sessionStorage.removeItem(KEY);
      else sessionStorage.setItem(KEY, fromUrl);
    }
    const stored = sessionStorage.getItem(KEY);
    return stored === null ? null : parseRoles(stored.split(","));
  } catch {
    // Storage can be blocked (private windows). Then there is no override.
    return null;
  }
}
