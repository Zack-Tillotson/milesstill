// Dev only. Lets an agent check how the app looks to a signed-in account that is not the owner (the private site page)
// without a second Google account. Set it with ?visitor=1 and clear it with ?visitor=0. The choice lasts for the browser
// tab (sessionStorage). In a production build this returns false and the code is removed.
const KEY = "milesstill.devVisitor";

export function devVisitorOverride(): boolean {
  if (process.env.NODE_ENV === "production" || typeof window === "undefined") return false;
  try {
    const fromUrl = new URLSearchParams(window.location.search).get("visitor");
    if (fromUrl === "1") sessionStorage.setItem(KEY, "1");
    if (fromUrl === "0") sessionStorage.removeItem(KEY);
    return sessionStorage.getItem(KEY) === "1";
  } catch {
    // Storage can be blocked (private windows). Then there is no override.
    return false;
  }
}
