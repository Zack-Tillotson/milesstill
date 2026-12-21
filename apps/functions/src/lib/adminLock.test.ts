import { describe, expect, it } from "vitest";
import { ADMIN_LOCK_PATH, LOCK_LEASE_MS, withAdminLock } from "./adminLock";
import { testEnv, uuidFor } from "./testing";

describe("withAdminLock", () => {
  it("runs the work while holding the lock, then releases it", async () => {
    const env = testEnv();
    let during: unknown = null;
    const result = await withAdminLock(env.deps, async () => {
      during = env.db.value(ADMIN_LOCK_PATH);
      return "done";
    });
    expect(result).toBe("done");
    expect(during).toEqual({ holder: uuidFor(1), at: env.now() });
    expect(env.db.value(ADMIN_LOCK_PATH)).toBeNull();
  });

  it("refuses while a fresh lock is held by someone else", async () => {
    const env = testEnv();
    env.db.seed(ADMIN_LOCK_PATH, { holder: "other", at: env.now() - 1000 });
    await expect(withAdminLock(env.deps, async () => "never")).rejects.toMatchObject({ code: "failed-precondition" });
    expect(env.db.value(ADMIN_LOCK_PATH)).toEqual({ holder: "other", at: env.now() - 1000 });
  });

  it("takes over a lock whose lease has run out", async () => {
    const env = testEnv();
    env.db.seed(ADMIN_LOCK_PATH, { holder: "crashed", at: env.now() - LOCK_LEASE_MS });
    await expect(withAdminLock(env.deps, async () => "ok")).resolves.toBe("ok");
  });

  it("releases its lock when the work fails", async () => {
    const env = testEnv();
    await expect(
      withAdminLock(env.deps, async () => {
        throw new Error("boom");
      }),
    ).rejects.toThrow("boom");
    expect(env.db.value(ADMIN_LOCK_PATH)).toBeNull();
  });

  it("does not release a lock that another holder took after its lease ran out", async () => {
    const env = testEnv();
    await expect(
      withAdminLock(env.deps, async () => {
        // The lease runs out while the work runs, and someone else takes the lock.
        env.advance(LOCK_LEASE_MS);
        env.db.seed(ADMIN_LOCK_PATH, { holder: "new-holder", at: env.now() });
        return "ok";
      }),
    ).resolves.toBe("ok");
    expect(env.db.value(ADMIN_LOCK_PATH)).toEqual({ holder: "new-holder", at: env.now() });
  });
});
