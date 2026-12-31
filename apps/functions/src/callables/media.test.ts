import { describe, expect, it } from "vitest";
import { SIGNED_URL_LIFETIME_MS } from "@milesstill/media/contracts";
import { asUser, asVisitor, expectCode, seedAccount, testEnv, type TestEnv } from "../lib/testing";
import { getAttachmentUrls } from "./media";

/** The owner, and a second account that is not the owner. */
function env(): TestEnv {
  const e = testEnv();
  seedAccount(e, "ath", { owner: true });
  seedAccount(e, "ath2", {});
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

      it("refuses an athlete who asks about someone else's records", async () => {
    const e = env();
    await expectCode(call(e, "ath2", "ath", ["photos/ath/p1"]), "permission-denied");
  });

        it("refuses the whole request when any one photo is not allowed, with the same message", async () => {
    const e = env();
    const refusal = async (paths: string[]) => ((await call(e, "ath", "ath", paths).catch((error: Error) => error)) as Error).message;
    expect(await refusal(["photos/ath/p1", "photos/ath2/p2"])).toBe(await refusal(["photos/ath2/p2"]));
  });

  it("refuses a caller who is signed out, and an account that is not the owner", async () => {
    const e = env();
    await expectCode(call(e, null, "ath", ["photos/ath/p1"]), "unauthenticated");
    await expectCode(getAttachmentUrls.handle(asVisitor("ath2", { athleteId: "ath", paths: ["photos/ath/p1"] }), e.deps), "permission-denied");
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
