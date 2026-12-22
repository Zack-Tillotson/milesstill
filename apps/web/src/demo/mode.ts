// Demo mode: the whole app without a backend, for the owner to click through every role. It is for development
// only. In a production build `demoModeFrom` always returns "off", and the demo data is loaded only through a dynamic
// import that a production build never reaches (see ./ports.ts).
import { DEMO_ROLES, type DemoRole } from "./accounts";

export type DemoMode = DemoRole | "off";

/** The sessionStorage key that remembers the demo role for the tab. */
export const DEMO_STORAGE_KEY = "milesstill.demo";

const isDemoRole = (value: string | null | undefined): value is DemoRole =>
  typeof value === "string" && (DEMO_ROLES as readonly string[]).includes(value);

/** The `demo` query parameter: a role, "off", or null when it is absent or not a known value. */
export function demoParamFrom(search: string): DemoMode | null {
  const value = new URLSearchParams(search).get("demo");
  if (value === "off") return "off";
  return isDemoRole(value) ? value : null;
}

/**
 * The demo mode for a page load. Pure, so the rules are tested without a browser.
 * - Production: always "off".
 * - `?demo=off`: off, for this load (the browser also clears the remembered role).
 * - `?demo=<role>`: that role.
 * - Otherwise the role remembered for the tab, then NEXT_PUBLIC_DEMO from .env.local, then off.
 */
export function demoModeFrom(input: { nodeEnv: string | undefined; search: string; stored: string | null; configured: string | undefined }): DemoMode {
  if (input.nodeEnv === "production") return "off";
  const fromUrl = demoParamFrom(input.search);
  if (fromUrl !== null) return fromUrl;
  if (isDemoRole(input.stored)) return input.stored;
  if (isDemoRole(input.configured)) return input.configured;
  return "off";
}

/**
 * The demo mode in this browser. Reads the URL, updates the remembered role (`?demo=off` clears it, `?demo=<role>`
 * sets it), and returns the mode. Storage can be blocked, so every access is guarded. Server render returns "off".
 */
export function readDemoMode(): DemoMode {
  if (process.env.NODE_ENV === "production" || typeof window === "undefined") return "off";
  const fromUrl = demoParamFrom(window.location.search);
  let stored: string | null = null;
  try {
    if (fromUrl === "off") sessionStorage.removeItem(DEMO_STORAGE_KEY);
    else if (fromUrl !== null) sessionStorage.setItem(DEMO_STORAGE_KEY, fromUrl);
    stored = sessionStorage.getItem(DEMO_STORAGE_KEY);
  } catch {
    stored = null;
  }
  return demoModeFrom({
    nodeEnv: process.env.NODE_ENV,
    search: window.location.search,
    stored,
    configured: process.env.NEXT_PUBLIC_DEMO,
  });
}

/** Leaves demo mode for this tab, so the next load shows the real sign-in. */
export function clearDemoMode(): void {
  try {
    sessionStorage.removeItem(DEMO_STORAGE_KEY);
  } catch {
    // Storage can be blocked. Nothing to clear then.
  }
}
