import { describe, expect, it } from "vitest";
import type { RefLike, TransactionResultLike } from "./deps";
import { transactFrom } from "./transactions";

// The Admin SDK's transaction protocol: the first attempt runs with `null`. If the result differs from the stored
// value, the database replies with the stored value and the callback runs again with it. Returning undefined aborts.
function sdkRef(stored: unknown): { ref: RefLike; value: () => unknown; calls: unknown[] } {
  let value = stored;
  const calls: unknown[] = [];
  const ref = {
    transaction(update: (current: any) => unknown): Promise<TransactionResultLike> {
      let current: unknown = null;
      for (let attempt = 0; attempt < 5; attempt += 1) {
        calls.push(current);
        const next = update(current);
        if (next === undefined) {
          return Promise.resolve({ committed: false, snapshot: { val: () => value, exists: () => value !== null } });
        }
        if (current === value) {
          value = next;
          return Promise.resolve({ committed: true, snapshot: { val: () => value, exists: () => value !== null } });
        }
        current = value;
      }
      throw new Error("too many attempts");
    },
  } as unknown as RefLike;
  return { ref, value: () => value, calls };
}

describe("transactFrom", () => {
  it("commits an update to a record that exists, starting from the value the handler read", async () => {
    const record = { status: "pending" };
    const { ref, value } = sdkRef(record);
    const result = await transactFrom(ref, record, (current: { status: string } | null) => {
      if (!current || current.status !== "pending") return undefined;
      return { status: "revoked" };
    });
    expect(result.committed).toBe(true);
    expect(value()).toEqual({ status: "revoked" });
  });

  // This is the bug: a plain transaction on the same record aborts, because its first attempt sees null.
  it("a plain transaction aborts on the same record, which is why revoke and accept reported not found", async () => {
    const { ref } = sdkRef({ status: "pending" });
    const result = await ref.transaction((current: { status: string } | null) => {
      if (!current) return undefined;
      return { status: "revoked" };
    });
    expect(result.committed).toBe(false);
  });

  it("aborts when the stored record no longer allows the change", async () => {
    const { ref, value } = sdkRef({ status: "accepted" });
    const result = await transactFrom(ref, { status: "pending" }, (current: { status: string } | null) => {
      if (!current || current.status !== "pending") return undefined;
      return { status: "revoked" };
    });
    expect(result.committed).toBe(false);
    expect(value()).toEqual({ status: "accepted" });
  });

  it("releases a claim it made, even though the first attempt sees null", async () => {
    const { ref, value } = sdkRef("coach1");
    await transactFrom(ref, "coach1", (current: string | null) => (current === "coach1" ? null : undefined));
    expect(value()).toBeNull();
  });
});
