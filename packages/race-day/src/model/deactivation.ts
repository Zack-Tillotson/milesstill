// When a race link stops working (PRD FR-011, OQ-09, OQ-22). The records hold the instant; this turns it into words and a status.
import type { RaceEvent } from "./records";
import { dateKeyOfTimestamp, formatDateKey } from "./dates";

export type LinkStatus = "active" | "off" | "ended";

/**
 * Active: the athlete has the link on and its end has not passed. Off: the athlete switched it off.
 * Ended: the deactivation time has passed (the athlete cannot turn it back on after that).
 */
export function linkStatusOf(event: Pick<RaceEvent, "active" | "deactivatesAt">, now: number): LinkStatus {
  if (now >= event.deactivatesAt) return "ended";
  return event.active ? "active" : "off";
}

/** "This link stops working on 27 October 2027." Once that day has passed, "stopped working on". */
export function deactivationStatement(event: Pick<RaceEvent, "deactivatesAt">, now: number): string {
  const day = formatDateKey(dateKeyOfTimestamp(event.deactivatesAt));
  return now >= event.deactivatesAt ? `This link stopped working on ${day}.` : `This link stops working on ${day}.`;
}
