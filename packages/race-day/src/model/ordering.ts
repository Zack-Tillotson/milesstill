// Ordering for the owner's Race Day lists: check-ins in time order, and the comments the owner moderates.
import type { CheckIn, RaceComment } from "./records";

/** Check-ins in the order they happened. */
export function sortCheckIns(checkIns: readonly CheckIn[]): CheckIn[] {
  return [...checkIns].sort((a, b) => a.time - b.time || a.id.localeCompare(b.id));
}

/** Comments in the order they were written. The owner sees visible and hidden comments; deleted ones are gone. */
export function ownerComments(comments: readonly RaceComment[]): RaceComment[] {
  return comments.filter((c) => c.status !== "deleted").sort((a, b) => a.createdAt - b.createdAt || a.id.localeCompare(b.id));
}
