// A write sent twice with the same Idempotency-Key happens once (D-124). The first request claims the key, runs, and stores
// its response for a day. A repeat gets that response back. A repeat while the first is still running is refused.
import { createHash } from "node:crypto";
import { agentIdempotencyPath } from "@milesstill/firebase/paths";
import type { Deps } from "../lib/deps";
import { ApiError } from "./errors";

const KEEP_MS = 24 * 60 * 60 * 1000;
const KEY_MAX = 200;

type Stored = { state: "running" | "done"; at: number; status?: number; body?: unknown };

/** The header value as a safe path segment: its hash. Throws a 400 when the value is empty or too long. */
export function idempotencyId(value: string): string {
  const trimmed = value.trim();
  if (trimmed.length === 0 || trimmed.length > KEY_MAX) throw new ApiError(400, "invalid-idempotency-key", `Idempotency-Key must be 1 to ${KEY_MAX} characters.`);
  return createHash("sha256").update(trimmed, "utf8").digest("hex").slice(0, 40);
}

export type Claim = { replay: { status: number; body: unknown } } | { claimed: true };

export async function claim(deps: Deps, uid: string, id: string): Promise<Claim> {
  const now = deps.now();
  let outcome: Claim = { claimed: true };
  await deps.db.ref(agentIdempotencyPath(uid, id)).transaction((current: Stored | null) => {
    if (current && now - current.at < KEEP_MS) {
      outcome = current.state === "done" ? { replay: { status: current.status ?? 200, body: current.body } } : { replay: { status: 409, body: { error: { code: "request-in-progress", message: "A request with this Idempotency-Key is still running." } } } };
      return current;
    }
    outcome = { claimed: true };
    return { state: "running", at: now } satisfies Stored;
  });
  return outcome;
}

export async function finish(deps: Deps, uid: string, id: string, status: number, body: unknown): Promise<void> {
  await deps.db.ref(agentIdempotencyPath(uid, id)).set({ state: "done", at: deps.now(), status, body } satisfies Stored);
}

/** Frees a claim after a failure that changed nothing, so the caller can retry with the same key. */
export async function release(deps: Deps, uid: string, id: string): Promise<void> {
  await deps.db.ref(agentIdempotencyPath(uid, id)).remove();
}
