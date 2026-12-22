import { describe, it } from "vitest";
import { assertFails, assertSucceeds } from "@firebase/rules-unit-testing";
import { deleteObject, getBytes, ref, updateMetadata, uploadBytes } from "firebase/storage";
import { ATHLETE, claims, COACH, OTHER_ATHLETE, useRulesEnv } from "./helpers";

const t = useRulesEnv();

const bytes = (size = 1000) => new Uint8Array(size);
const path = (uid = ATHLETE, id = "p-1") => `photos/${uid}/${id}`;
const jpeg = { contentType: "image/jpeg" };

describe("photos: an author writes them, and nobody reads them directly", () => {
  it("lets an athlete upload a photo under their own name", async () => {
    await assertSucceeds(uploadBytes(ref(t.storageAs(ATHLETE, claims.athlete), path()), bytes(), jpeg));
  });

  it("lets a coach upload a photo under their own name, for a comment", async () => {
    await assertSucceeds(uploadBytes(ref(t.storageAs(COACH, claims.coach), path(COACH)), bytes(), jpeg));
  });

  it("accepts a JPEG, a PNG and a WebP, and refuses other types", async () => {
    const athlete = t.storageAs(ATHLETE, claims.athlete);
    await assertSucceeds(uploadBytes(ref(athlete, path(ATHLETE, "a")), bytes(), { contentType: "image/png" }));
    await assertSucceeds(uploadBytes(ref(athlete, path(ATHLETE, "b")), bytes(), { contentType: "image/webp" }));
    for (const [id, contentType] of [["c", "image/svg+xml"], ["d", "image/gif"], ["e", "application/pdf"], ["f", "text/html"]]) {
      await assertFails(uploadBytes(ref(athlete, path(ATHLETE, id)), bytes(), { contentType }));
    }
  });

  it("allows up to 5 MB, and refuses more, and refuses an empty file", async () => {
    const athlete = t.storageAs(ATHLETE, claims.athlete);
    await assertSucceeds(uploadBytes(ref(athlete, path(ATHLETE, "ok")), bytes(5 * 1024 * 1024), jpeg));
    await assertFails(uploadBytes(ref(athlete, path(ATHLETE, "big")), bytes(5 * 1024 * 1024 + 1), jpeg));
    await assertFails(uploadBytes(ref(athlete, path(ATHLETE, "empty")), bytes(0), jpeg));
  });

  it("refuses an upload under someone else's name", async () => {
    await assertFails(uploadBytes(ref(t.storageAs(ATHLETE, claims.athlete), path(OTHER_ATHLETE)), bytes(), jpeg));
    await assertFails(uploadBytes(ref(t.storageAs(COACH, claims.coach), path(ATHLETE)), bytes(), jpeg));
  });

  it("refuses a signed-out visitor, a suspended or pending account, an account with no role or no status, and an admin who is not an athlete or coach", async () => {
    await assertFails(uploadBytes(ref(t.storageAnon(), path()), bytes(), jpeg));
    for (const c of [claims.suspendedAthlete, claims.pendingCoach, claims.noRole, claims.noStatusAthlete, claims.admin]) {
      await assertFails(uploadBytes(ref(t.storageAs(ATHLETE, c), path()), bytes(), jpeg));
    }
  });

  it("refuses a photo id that is not a plain id, and any path outside photos", async () => {
    const athlete = t.storageAs(ATHLETE, claims.athlete);
    await assertFails(uploadBytes(ref(athlete, path(ATHLETE, "a b")), bytes(), jpeg));
    await assertFails(uploadBytes(ref(athlete, `documents/${ATHLETE}/p-1`), bytes(), jpeg));
    await assertFails(uploadBytes(ref(athlete, `photos/${ATHLETE}/folder/p-1`), bytes(), jpeg));
  });

  it("refuses every direct read, the author's too: a reader asks the function for a link", async () => {
    await t.seedObject(path());
    await assertFails(getBytes(ref(t.storageAs(ATHLETE, claims.athlete), path())));
    await assertFails(getBytes(ref(t.storageAs(COACH, claims.coach), path())));
    await assertFails(getBytes(ref(t.storageAnon(), path())));
  });

  it("never overwrites or edits a photo that is there", async () => {
    await t.seedObject(path());
    const athlete = t.storageAs(ATHLETE, claims.athlete);
    await assertFails(uploadBytes(ref(athlete, path()), bytes(), jpeg));
    await assertFails(updateMetadata(ref(athlete, path()), { contentType: "image/png" }));
  });

  it("lets the author delete their own photo, and nobody else", async () => {
    await t.seedObject(path());
    await assertFails(deleteObject(ref(t.storageAs(COACH, claims.coach), path())));
    await assertFails(deleteObject(ref(t.storageAnon(), path())));
    await assertSucceeds(deleteObject(ref(t.storageAs(ATHLETE, claims.athlete), path())));
  });
});
