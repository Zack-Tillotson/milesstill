// Ordering and counting for the athlete's Race Day lists (PRD FR-011).
import type { CheckIn, RaceComment, RaceEvent } from "./records";

/** Newest race first, so the next race is near the top of the list. */
export function sortRaceEvents(events: readonly RaceEvent[]): RaceEvent[] {
  return [...events].sort((a, b) => (a.date === b.date ? b.createdAt - a.createdAt : a.date < b.date ? 1 : -1));
}

/** Check-ins in the order they happened. */
export function sortCheckIns(checkIns: readonly CheckIn[]): CheckIn[] {
  return [...checkIns].sort((a, b) => a.time - b.time || a.id.localeCompare(b.id));
}

/** Comments in the order they were written. The athlete sees visible and hidden comments; deleted ones are gone. */
export function ownerComments(comments: readonly RaceComment[]): RaceComment[] {
  return comments.filter((c) => c.status !== "deleted").sort((a, b) => a.createdAt - b.createdAt || a.id.localeCompare(b.id));
}
