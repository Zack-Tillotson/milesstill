// Pure rules for the coach's athlete list (FR-004, FR-006). No I/O.
import type { ClientSummary } from "./records";

/** Why an athlete needs the coach's attention, in the order the list shows them. An injury that needs attention comes first. */
export type AttentionReason = "injury" | "missed-runs" | "unread-messages" | "unread-comments";

type Attention = Pick<ClientSummary, "missedRuns7d" | "unreadMessages" | "unreadComments"> & Partial<Pick<ClientSummary, "worstInjury">>;

export function attentionReasons(summary: Attention): AttentionReason[] {
  const reasons: AttentionReason[] = [];
  // Only the athlete's own "needs attention" counts. A noticed or managed injury is shown on the row, and does not raise a flag.
  if (summary.worstInjury === "needs-attention") reasons.push("injury");
  if (summary.missedRuns7d > 0) reasons.push("missed-runs");
  if (summary.unreadMessages > 0) reasons.push("unread-messages");
  if (summary.unreadComments > 0) reasons.push("unread-comments");
  return reasons;
}

/** An athlete needs attention when an injury needs attention, they missed a run in the last 7 days, or they have anything unread. */
export function needsAttention(summary: Attention): boolean {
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
