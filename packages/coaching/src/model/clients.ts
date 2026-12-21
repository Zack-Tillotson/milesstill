// Pure rules for the coach's athlete list (FR-004, FR-006). No I/O.
import type { ClientSummary } from "./records";

/** Why an athlete needs the coach's attention, in the order the list shows them. */
export type AttentionReason = "missed-runs" | "unread-messages" | "unread-comments";

export function attentionReasons(summary: Pick<ClientSummary, "missedRuns7d" | "unreadMessages" | "unreadComments">): AttentionReason[] {
  const reasons: AttentionReason[] = [];
  if (summary.missedRuns7d > 0) reasons.push("missed-runs");
  if (summary.unreadMessages > 0) reasons.push("unread-messages");
  if (summary.unreadComments > 0) reasons.push("unread-comments");
  return reasons;
}

/** An athlete needs attention when they missed a run in the last 7 days or have anything unread. */
export function needsAttention(summary: Pick<ClientSummary, "missedRuns7d" | "unreadMessages" | "unreadComments">): boolean {
  return attentionReasons(summary).length > 0;
}

/** Athletes needing attention first, then by name (case-insensitive), then by id so the order is stable. */
export function sortClientSummaries(summaries: readonly ClientSummary[]): ClientSummary[] {
  return [...summaries].sort((a, b) => {
    const byAttention = Number(needsAttention(b)) - Number(needsAttention(a));
    if (byAttention !== 0) return byAttention;
    const byName = a.displayName.localeCompare(b.displayName, "en", { sensitivity: "base" });
    return byName !== 0 ? byName : a.athleteId.localeCompare(b.athleteId);
  });
}

/** How many athletes need attention. */
export function countNeedingAttention(summaries: readonly ClientSummary[]): number {
  return summaries.filter(needsAttention).length;
}
