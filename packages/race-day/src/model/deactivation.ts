// When a race link stops working (PRD FR-011, OQ-09, OQ-22). The records hold the instant; this turns it into words and a status.
import type { Race } from "./records";
import { dateKeyOfTimestamp, formatDateKey } from "./dates";

export type LinkStatus = "active" | "off" | "ended";

/**
 * Active: the athlete has the link on and its end has not passed. Off: the athlete switched it off.
 * Ended: the deactivation time has passed (the athlete cannot turn it back on after that).
 */
export function linkStatusOf(race: Pick<Race, "active" | "deactivatesAt">, now: number): LinkStatus {
  if (now >= race.deactivatesAt) return "ended";
  return race.active ? "active" : "off";
}

/** "This link stops working on 27 October 2027." Once that day has passed, "stopped working on". */
export function deactivationStatement(race: Pick<Race, "deactivatesAt">, now: number): string {
  const day = formatDateKey(dateKeyOfTimestamp(race.deactivatesAt));
  return now >= race.deactivatesAt ? `This link stopped working on ${day}.` : `This link stops working on ${day}.`;
}
