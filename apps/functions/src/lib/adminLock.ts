// A short lock for changes that could remove the last active admin. Two such changes at once could each
// pass the last-admin check and together leave no admin. The lock makes the check and the write one
// step: a transaction on `private/adminLock` takes it, and it is released afterwards. A holder that
// stops (a crash, a timeout) loses the lock after LEASE_MS, so the lock cannot stay held forever.
import type { Deps } from "./deps";
import { failedPrecondition } from "./errors";

export const ADMIN_LOCK_PATH = "private/adminLock";
export const LOCK_LEASE_MS = 10_000;

type LockRecord = { holder: string; at: number };

export async function withAdminLock<T>(deps: Pick<Deps, "db" | "now" | "newId">, work: () => Promise<T>): Promise<T> {
  const ref = deps.db.ref(ADMIN_LOCK_PATH);
  const holder = deps.newId();
  const now = deps.now();
  const taken = await ref.transaction((current: LockRecord | null) =>
    current && now - current.at < LOCK_LEASE_MS ? undefined : { holder, at: now },
  );
  if (!taken.committed) throw failedPrecondition("Another account change is in progress. Try again in a moment.");
  try {
    return await work();
  } finally {
    // Only the holder releases it. If the lease ran out and someone else took it, their lock is left alone.
    await ref
      .transaction((current: LockRecord | null) => (current?.holder === holder ? null : undefined))
      .catch(() => undefined);
  }
}
