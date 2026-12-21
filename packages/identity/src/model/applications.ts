import type { CoachApplication } from "./records";

/** Pending applications first, then the newest. This is the order an admin works through them. */
export function sortForReview(applications: readonly CoachApplication[]): CoachApplication[] {
  const rank = (a: CoachApplication) => (a.status === "pending" ? 0 : 1);
  return [...applications].sort((a, b) => rank(a) - rank(b) || b.createdAt - a.createdAt || a.uid.localeCompare(b.uid));
}
