import { describe, it } from "vitest";
import { assertFails, assertSucceeds } from "@firebase/rules-unit-testing";
import { get, ref, remove, set } from "firebase/database";
import { ATHLETE, claims, COACH, OTHER_ATHLETE, OTHER_COACH, relationship, useRulesEnv } from "./helpers";

const t = useRulesEnv();
const DAY = "2026-12-20";
const path = (day = DAY, athlete = ATHLETE) => `reflections/${athlete}/${day}`;
const notes = (overrides: Record<string, unknown> = {}) => ({ feeling: 6, comment: "Legs felt heavy.", updatedAt: 1, ...overrides });

describe("reflections: the athlete's notes on a day's run", () => {
  it("lets the athlete write and read their own notes", async () => {
    await assertSucceeds(set(ref(t.as(ATHLETE, claims.athlete), path()), notes()));
    await assertSucceeds(get(ref(t.as(ATHLETE, claims.athlete), path())));
  });

  it("allows a feeling alone, or a comment alone", async () => {
    await assertSucceeds(set(ref(t.as(ATHLETE, claims.athlete), path()), { feeling: 4, updatedAt: 1 }));
    await assertSucceeds(set(ref(t.as(ATHLETE, claims.athlete), path("2026-12-21")), { comment: "Rain all the way.", updatedAt: 1 }));
  });

  it("lets the athlete change and clear their notes", async () => {
    await t.seed({ [path()]: notes() });
    await assertSucceeds(set(ref(t.as(ATHLETE, claims.athlete), path()), notes({ feeling: 8, updatedAt: 2 })));
    await assertSucceeds(remove(ref(t.as(ATHLETE, claims.athlete), path())));
  });

  it("lets the athlete's active coach read the notes, and never write them", async () => {
    await t.seed({ ...relationship(COACH, ATHLETE), [path()]: notes() });
    await assertSucceeds(get(ref(t.as(COACH, claims.coach), path())));
    await assertFails(set(ref(t.as(COACH, claims.coach), path()), notes({ comment: "Edited by the coach." })));
  });

  it("refuses a coach whose relationship has ended, a different coach, a different athlete, and a signed-out visitor", async () => {
    await t.seed({ ...relationship(COACH, ATHLETE, "ended"), [path()]: notes() });
    await assertFails(get(ref(t.as(COACH, claims.coach), path())));
    await assertFails(get(ref(t.as(OTHER_COACH, claims.coach), path())));
    await assertFails(get(ref(t.as(OTHER_ATHLETE, claims.athlete), path())));
    await assertFails(get(ref(t.anon(), path())));
  });

  it("refuses another athlete writing to someone else's notes", async () => {
    await assertFails(set(ref(t.as(OTHER_ATHLETE, claims.athlete), path()), notes()));
  });

  it("refuses a suspended athlete, and an account with no status", async () => {
    await assertFails(set(ref(t.as(ATHLETE, claims.suspendedAthlete), path()), notes()));
    await assertFails(set(ref(t.as(ATHLETE, claims.noStatusAthlete), path()), notes()));
  });

  it("refuses a feeling outside 1 to 10, or one that is not a whole number", async () => {
    for (const feeling of [0, 11, 5.5, "6"]) {
      await assertFails(set(ref(t.as(ATHLETE, claims.athlete), path()), notes({ feeling })));
    }
  });

  it("refuses a comment that is empty, not text, or over 2000 characters", async () => {
    await assertFails(set(ref(t.as(ATHLETE, claims.athlete), path()), notes({ comment: "" })));
    await assertFails(set(ref(t.as(ATHLETE, claims.athlete), path()), notes({ comment: 5 })));
    await assertFails(set(ref(t.as(ATHLETE, claims.athlete), path()), notes({ comment: "x".repeat(2001) })));
    await assertSucceeds(set(ref(t.as(ATHLETE, claims.athlete), path()), notes({ comment: "x".repeat(2000) })));
  });

  it("refuses a record with neither a feeling nor a comment, an unknown field, and a date that is not a date", async () => {
    await assertFails(set(ref(t.as(ATHLETE, claims.athlete), path()), { updatedAt: 1 }));
    await assertFails(set(ref(t.as(ATHLETE, claims.athlete), path()), notes({ mood: "tired" })));
    await assertFails(set(ref(t.as(ATHLETE, claims.athlete), path("yesterday")), notes()));
  });
});

const photo = (id: string, uid = ATHLETE, overrides: Record<string, unknown> = {}) => ({
  id,
  path: `photos/${uid}/${id}`,
  contentType: "image/jpeg",
  bytes: 120_000,
  width: 800,
  height: 600,
  ...overrides,
});
/** Photos as a record stores them: a map by slot, "0" to "3". */
const slots = (...photos: Record<string, unknown>[]) => Object.fromEntries(photos.map((p, i) => [String(i), p]));

describe("reflections: photos on a note", () => {
  const withPhotos = (attachments: Record<string, unknown>, extra: Record<string, unknown> = {}) => ({ updatedAt: 1, attachments, ...extra });

  it("lets the athlete save a note that is only photos, and a note with text and photos", async () => {
    await assertSucceeds(set(ref(t.as(ATHLETE, claims.athlete), path()), withPhotos(slots(photo("p1")))));
    await assertSucceeds(
      set(ref(t.as(ATHLETE, claims.athlete), path("2026-12-21")), withPhotos(slots(photo("p1"), photo("p2", ATHLETE, { alt: "My left knee" })), { feeling: 5, comment: "Sore." })),
    );
  });

  it("lets the athlete's active coach read the photos' descriptions, and never write them", async () => {
    await t.seed({ ...relationship(COACH, ATHLETE), [path()]: withPhotos(slots(photo("p1"))) });
    await assertSucceeds(get(ref(t.as(COACH, claims.coach), `${path()}/attachments`)));
    await assertFails(set(ref(t.as(COACH, claims.coach), `${path()}/attachments/1`), photo("p2", COACH)));
  });

  it("allows four photos and refuses a fifth, which has no slot", async () => {
    const four = slots(photo("a"), photo("b"), photo("c"), photo("d"));
    await assertSucceeds(set(ref(t.as(ATHLETE, claims.athlete), path()), withPhotos(four)));
    await assertFails(set(ref(t.as(ATHLETE, claims.athlete), path("2026-12-21")), withPhotos({ ...four, "4": photo("e") })));
    await assertFails(set(ref(t.as(ATHLETE, claims.athlete), path("2026-12-22")), withPhotos({ first: photo("a") })));
  });

  it("refuses a photo that is not under the writer's own folder, or whose path is not its id", async () => {
    await assertFails(set(ref(t.as(ATHLETE, claims.athlete), path()), withPhotos(slots(photo("p1", OTHER_ATHLETE)))));
    await assertFails(set(ref(t.as(ATHLETE, claims.athlete), path()), withPhotos(slots(photo("p1", ATHLETE, { path: `photos/${ATHLETE}/other` })))));
    await assertFails(set(ref(t.as(ATHLETE, claims.athlete), path()), withPhotos(slots(photo("p1", ATHLETE, { path: "https://example.com/x.jpg" })))));
  });

  it("refuses a type, size or dimension the storage rules would refuse", async () => {
    for (const bad of [
      { contentType: "image/svg+xml" },
      { contentType: "text/html" },
      { bytes: 5 * 1024 * 1024 + 1 },
      { bytes: 0 },
      { width: 0 },
      { height: 20001 },
      { alt: "" },
      { alt: "x".repeat(201) },
    ]) {
      await assertFails(set(ref(t.as(ATHLETE, claims.athlete), path()), withPhotos(slots(photo("p1", ATHLETE, bad)))));
    }
  });

  it("refuses a photo with a missing part, an extra part, or a link where there should be a path", async () => {
    const { bytes: _bytes, ...missing } = photo("p1");
    await assertFails(set(ref(t.as(ATHLETE, claims.athlete), path()), withPhotos(slots(missing))));
    await assertFails(set(ref(t.as(ATHLETE, claims.athlete), path()), withPhotos(slots(photo("p1", ATHLETE, { url: "https://example.com/x.jpg" })))));
  });

  it("still needs a feeling, a comment or a photo", async () => {
    await assertFails(set(ref(t.as(ATHLETE, claims.athlete), path()), { updatedAt: 1 }));
  });
});
