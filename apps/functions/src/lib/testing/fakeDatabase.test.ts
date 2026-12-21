import { describe, expect, it } from "vitest";
import { FakeDatabase } from "./fakeDatabase";

describe("FakeDatabase", () => {
  it("reads null for a missing value and copies what it returns", async () => {
    const db = new FakeDatabase();
    expect((await db.ref("a/b").get()).val()).toBeNull();
    await db.ref("a/b").set({ x: 1 });
    const read = (await db.ref("a/b").get()).val();
    read.x = 99;
    expect(db.value("a/b")).toEqual({ x: 1 });
  });

  it("refuses undefined, as the Admin SDK does", async () => {
    const db = new FakeDatabase();
    await expect(db.ref("a").set({ x: undefined })).rejects.toThrow(/undefined/);
    await expect(db.ref().update({ "a/b": undefined })).rejects.toThrow(/undefined/);
  });

  it("removes on null and does not keep empty containers", async () => {
    const db = new FakeDatabase();
    await db.ref().update({ "a/b": 1, "a/c": 2 });
    await db.ref().update({ "a/b": null, "a/c": null });
    expect(db.value("a")).toBeNull();
  });

  it("writes an update all or nothing", async () => {
    const db = new FakeDatabase();
    await expect(db.ref().update({ "x/a": 1, "x/b": undefined })).rejects.toThrow();
    expect(db.value("x")).toBeNull();
  });

  it("aborts a transaction that returns undefined", async () => {
    const db = new FakeDatabase();
    db.seed("t", { n: 1 });
    const aborted = await db.ref("t").transaction(() => undefined);
    expect(aborted.committed).toBe(false);
    const committed = await db.ref("t").transaction((current) => ({ n: current.n + 1 }));
    expect(committed.committed).toBe(true);
    expect(db.value("t")).toEqual({ n: 2 });
  });

  it("returns the keys in an inclusive range", async () => {
    const db = new FakeDatabase();
    db.seed("w", { "2027-01-01": { a: 1 }, "2027-01-15": { b: 2 }, "2027-02-01": { c: 3 } });
    const snap = await db.ref("w").orderByKey().startAt("2027-01-01").endAt("2027-01-31").get();
    expect(Object.keys(snap.val())).toEqual(["2027-01-01", "2027-01-15"]);
  });

  it("refuses keys that the database forbids", () => {
    const db = new FakeDatabase();
    expect(() => db.ref("a.b")).toThrow(/Invalid database key/);
  });

  it("returns the newest keys with limitToLast, and the children with a field equal to a value", async () => {
    const db = new FakeDatabase();
    db.seed("list", { a: { state: "connected" }, b: { state: "disconnected" }, c: { state: "connected" } });
    expect(await db.ref("list").orderByKey().limitToLast(2).get().then((s) => Object.keys(s.val()))).toEqual(["b", "c"]);
    expect(await db.ref("list").orderByChild("state").equalTo("connected").get().then((s) => Object.keys(s.val()))).toEqual(["a", "c"]);
    expect(await db.ref("list").orderByChild("state").equalTo("none").get().then((s) => s.exists())).toBe(false);
  });
});
