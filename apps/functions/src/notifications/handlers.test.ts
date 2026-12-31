import { describe, expect, it } from "vitest";
import { notificationsPath } from "@milesstill/firebase/paths";
import { testEnv, type TestEnv } from "../lib/testing";
import { notifyImported } from "./handlers";

const NOW = Date.UTC(2026, 11, 20, 12);

const notesOf = (env: TestEnv, uid: string) => Object.values((env.db.value(notificationsPath(uid)) ?? {}) as Record<string, { title: string; link: string; kind: string }>);

describe("notifyImported", () => {
  it("writes nothing when no run was added", async () => {
    const env = testEnv(NOW);
    await notifyImported(env.deps, "ath", []);
    expect(env.db.value(notificationsPath("ath"))).toBeNull();
  });

  it("links one new run to it", async () => {
    const env = testEnv(NOW);
    await notifyImported(env.deps, "ath", [{ id: "l9", date: "2026-12-18" }]);
    expect(notesOf(env, "ath")).toEqual([expect.objectContaining({ kind: "import", link: "/app/log/?l=2026-12-18_l9" })]);
  });
});
