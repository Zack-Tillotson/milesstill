import { describe, expect, it } from "vitest";
import { relationshipPath } from "@milesstill/firebase/paths";
import { SIGNED_URL_LIFETIME_MS } from "@milesstill/media/contracts";
import { asUser, expectCode, seedAccount, testEnv, type TestEnv } from "../lib/testing";
import { getAttachmentUrls } from "./media";

/** An athlete with an active coach, a second coach with no link, and a second athlete. */
function env(): TestEnv {
  const e = testEnv();
  seedAccount(e, "ath", { roles: ["athlete"], status: "active" });
  seedAccount(e, "ath2", { roles: ["athlete"], status: "active" });
  seedAccount(e, "coach1", { roles: ["coach"], status: "active" });
  seedAccount(e, "coach2", { roles: ["coach"], status: "active" });
  e.db.seed(relationshipPath("coach1", "ath"), { coachId: "coach1", athleteId: "ath", status: "active", startedAt: 1, athleteDisplayName: "A" });
  return e;
}

const call = (e: TestEnv, uid: string | null, athleteId: string, paths: unknown) => getAttachmentUrls.handle(asUser(uid, { athleteId, paths }), e.deps);

describe("getAttachmentUrls", () => {
  it("gives the athlete a link to their own photo, good for 15 minutes", async () => {
    const e = env();
    const { urls } = await call(e, "ath", "ath", ["photos/ath/p1"]);
    const expiresAt = e.now() + SIGNED_URL_LIFETIME_MS;
    expect(urls).toEqual({ "photos/ath/p1": { url: `https://signed.test/photos/ath/p1?expires=${expiresAt}`, expiresAt } });
  });

  it("lets the athlete open photos from their coach, past and present", async () => {
    const e = env();
    await expect(call(e, "ath", "ath", ["photos/coach1/c1"])).resolves.toBeDefined();
    e.db.seed(relationshipPath("coach1", "ath"), { coachId: "coach1", athleteId: "ath", status: "ended", startedAt: 1, endedAt: 2, athleteDisplayName: "A" });
    await expect(call(e, "ath", "ath", ["photos/coach1/c1"])).resolves.toBeDefined();
  });

  it("refuses the athlete a photo from someone who was never their coach, or another athlete", async () => {
    const e = env();
    await expectCode(call(e, "ath", "ath", ["photos/coach2/c1"]), "permission-denied");
    await expectCode(call(e, "ath", "ath", ["photos/ath2/p1"]), "permission-denied");
  });

  it("refuses an athlete who asks about someone else's records", async () => {
    const e = env();
    await expectCode(call(e, "ath2", "ath", ["photos/ath/p1"]), "permission-denied");
  });

  it("lets an active coach open the athlete's photos and their own", async () => {
    const e = env();
    const { urls } = await call(e, "coach1", "ath", ["photos/ath/p1", "photos/coach1/c1"]);
    expect(Object.keys(urls).sort()).toEqual(["photos/ath/p1", "photos/coach1/c1"]);
  });

  it("refuses a coach with no link to the athlete, or whose link has ended", async () => {
    const e = env();
    await expectCode(call(e, "coach2", "ath", ["photos/ath/p1"]), "permission-denied");
    e.db.seed(relationshipPath("coach1", "ath"), { coachId: "coach1", athleteId: "ath", status: "ended", startedAt: 1, endedAt: 2, athleteDisplayName: "A" });
    await expectCode(call(e, "coach1", "ath", ["photos/ath/p1"]), "permission-denied");
  });

  it("refuses a coach photos of another athlete, or by another coach", async () => {
    const e = env();
    await expectCode(call(e, "coach1", "ath", ["photos/ath2/p1"]), "permission-denied");
    await expectCode(call(e, "coach1", "ath", ["photos/coach2/c1"]), "permission-denied");
  });

  it("refuses the whole request when any one photo is not allowed, with the same message", async () => {
    const e = env();
    const refusal = async (paths: string[]) => ((await call(e, "ath", "ath", paths).catch((error: Error) => error)) as Error).message;
    expect(await refusal(["photos/ath/p1", "photos/ath2/p2"])).toBe(await refusal(["photos/ath2/p2"]));
  });

  it("refuses a caller who is signed out, and an account that is neither athlete nor coach", async () => {
    const e = env();
    seedAccount(e, "admin1", { roles: ["admin"], status: "active" });
    await expectCode(call(e, null, "ath", ["photos/ath/p1"]), "unauthenticated");
    await expectCode(call(e, "admin1", "ath", ["photos/ath/p1"]), "permission-denied");
  });

  it("refuses a suspended account", async () => {
    const e = env();
    seedAccount(e, "ath3", { roles: ["athlete"], status: "suspended" });
    await expectCode(call(e, "ath3", "ath3", ["photos/ath3/p1"]), "permission-denied");
  });

  it("checks the input: one to eight photo paths", async () => {
    const e = env();
    await expectCode(call(e, "ath", "ath", []), "invalid-argument");
    await expectCode(call(e, "ath", "ath", Array.from({ length: 9 }, (_, i) => `photos/ath/p${i}`)), "invalid-argument");
    await expectCode(call(e, "ath", "ath", "photos/ath/p1"), "invalid-argument");
    await expectCode(call(e, "ath", "ath", ["photos/ath/p1/extra"]), "invalid-argument");
    await expectCode(call(e, "ath", "ath", ["docs/ath/p1"]), "invalid-argument");
    await expectCode(call(e, "ath", "ath", [5]), "invalid-argument");
    await expectCode(call(e, "ath", "", ["photos/ath/p1"]), "invalid-argument");
  });

  it("asks once for a photo listed twice", async () => {
    const e = env();
    const { urls } = await call(e, "ath", "ath", ["photos/ath/p1", "photos/ath/p1"]);
    expect(Object.keys(urls)).toEqual(["photos/ath/p1"]);
  });
});
