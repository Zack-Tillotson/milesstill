// The record of what a key did (D-124): the key, the route, the outcome and the time. Never a body, a query, or a key.
import { agentAuditPath } from "@milesstill/firebase/paths";
import type { Deps } from "../lib/deps";

export type AuditEntry = { keyId: string; method: string; route: string; status: number; at: number };

export async function recordAudit(deps: Deps, uid: string, entry: Omit<AuditEntry, "at">): Promise<void> {
  try {
    await deps.db.ref(`${agentAuditPath(uid)}/${deps.newId()}`).set({ ...entry, at: deps.now() });
  } catch (error) {
    // The audit write must never turn a finished request into a failure. It is reported for the operator.
    console.warn(JSON.stringify({ api: "audit-write-failed", error: error instanceof Error ? error.name : "unknown" }));
  }
}
