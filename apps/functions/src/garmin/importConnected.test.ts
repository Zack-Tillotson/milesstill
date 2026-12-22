import { describe, expect, it } from "vitest";
import { garminStatusPath, privateGarminPath } from "@milesstill/firebase/paths";
import { sealGarminKey } from "../lib/garminCrypto";
import { fakeGarminFetch, loadActivityFixture, seedAccount, testEnv } from "../lib/testing";
import { importConnectedAthletes, IMPORT_CONCURRENCY } from "./importConnected";

const NOW = Date.UTC(2026, 11, 20, 12);
const NO_SLEEP = { sleep: async () => {} };

describe("importConnectedAthletes", () => {
  it("imports each connected athlete, and one failure does not stop the others", async () => {
    const activities = await loadActivityFixture();
    const fake = fakeGarminFetch({
      activities,
      token: (apiKey) => (apiKey === "refused-key" ? new Response("no", { status: 403 }) : new Response("token", { status: 200 })),
    });
    const env = testEnv(NOW, { garminFetch: fake.fetch });

    const athletes: Array<[string, string, string]> = [
      ["ok-ath", "ok-key", "connected"],
      ["refused-ath", "refused-key", "connected"],
      ["off-ath", "off-key", "disconnected"],
    ];
    for (const [athleteId, key, state] of athletes) {
      seedAccount(env, athleteId, { roles: ["athlete"], status: "active" });
      const sealed = sealGarminKey(key, athleteId, env.deps.garminDataKey());
      env.db.seed(privateGarminPath(athleteId), { athleteId, version: 1, ...sealed, createdAt: NOW, updatedAt: NOW });
      env.db.seed(garminStatusPath(athleteId), { athleteId, state });
    }

    const summary = await importConnectedAthletes(env.deps, { retry: NO_SLEEP });

    expect(summary).toEqual({ athletes: 2, imported: 1, skipped: 0, "rate-limited": 0, "needs-reconnect": 1, failed: 0 });
    expect(env.db.value(garminStatusPath("ok-ath"))).toMatchObject({ state: "connected", lastImportAt: NOW });
    expect(env.db.value(garminStatusPath("refused-ath"))).toMatchObject({ state: "needs-reconnect" });
    expect(env.db.value(garminStatusPath("off-ath"))).toEqual({ athleteId: "off-ath", state: "disconnected" });
    expect(env.db.value("logs/off-ath")).toBeNull();
    expect(fake.calls.some((call) => call.authorization === "ApiKey off-key")).toBe(false);
  });

  it("does nothing when no athlete is connected", async () => {
    const env = testEnv(NOW);
    const summary = await importConnectedAthletes(env.deps);
    expect(summary).toEqual({ athletes: 0, imported: 0, skipped: 0, "rate-limited": 0, "needs-reconnect": 0, failed: 0 });
  });

  it("uses a concurrency of three", () => {
    expect(IMPORT_CONCURRENCY).toBe(3);
  });
});
