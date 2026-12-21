import { describe, expect, it } from "vitest";
import {
  optionalBoolean,
  optionalId,
  optionalNumber,
  optionalString,
  requireArray,
  requireBoolean,
  requireDateKey,
  requireEnum,
  requireId,
  requireNoInput,
  requireNumber,
  requireObject,
  requireString,
  requireUuid,
} from "./validate";

const UUID = "6f1c2a3e-1111-4444-8888-aaaaaaaaaaaa";

function reason(fn: () => unknown): string {
  try {
    fn();
  } catch (error) {
    const e = error as { code?: string; message?: string };
    expect(e.code).toBe("invalid-argument");
    return e.message ?? "";
  }
  throw new Error("expected a validation error");
}

describe("requireObject", () => {
  it("accepts a plain object and refuses anything else", () => {
    expect(requireObject({ a: 1 })).toEqual({ a: 1 });
    expect(() => requireObject(null)).toThrow();
    expect(() => requireObject([1])).toThrow();
    expect(() => requireObject("text")).toThrow();
  });
});

describe("requireNoInput", () => {
  it("accepts nothing, null, or an empty object", () => {
    expect(() => requireNoInput(undefined)).not.toThrow();
    expect(() => requireNoInput(null)).not.toThrow();
    expect(() => requireNoInput({})).not.toThrow();
    expect(() => requireNoInput({ x: 1 })).toThrow();
  });
});

describe("requireString", () => {
  it("returns text within the limits", () => {
    expect(requireString({ name: "Berlin" }, "name", { max: 20 })).toBe("Berlin");
  });

  it("refuses blank text, text over the limit, and non-text, and names the field", () => {
    expect(reason(() => requireString({ name: "  " }, "name", { max: 20 }))).toBe("name is required.");
    expect(reason(() => requireString({ name: "x".repeat(21) }, "name", { max: 20 }))).toMatch(/at most 20/);
    expect(reason(() => requireString({ name: 5 }, "name", { max: 20 }))).toBe("name must be text.");
  });

  it("never echoes the value in the message", () => {
    const secret = "SECRET-KEY-VALUE-THAT-IS-TOO-LONG";
    expect(reason(() => requireString({ k: secret }, "k", { max: 3 }))).not.toContain(secret);
  });
});

describe("optionalString", () => {
  it("is undefined when absent and checked when present", () => {
    expect(optionalString({}, "note", { max: 5 })).toBeUndefined();
    expect(optionalString({ note: null }, "note", { max: 5 })).toBeUndefined();
    expect(optionalString({ note: "ok" }, "note", { max: 5 })).toBe("ok");
    expect(() => optionalString({ note: "too long" }, "note", { max: 5 })).toThrow();
  });
});

describe("requireId", () => {
  it("accepts a normal id", () => {
    expect(requireId({ id: "ath_1-A" }, "id")).toBe("ath_1-A");
  });

  it("refuses ids that would change a database path", () => {
    expect(() => requireId({ id: "a/b" }, "id")).toThrow();
    expect(() => requireId({ id: "a.b" }, "id")).toThrow();
    expect(() => requireId({ id: "" }, "id")).toThrow();
    expect(() => requireId({ id: "x".repeat(129) }, "id")).toThrow();
    expect(() => requireId({}, "id")).toThrow();
  });

  it("optionalId is undefined when absent", () => {
    expect(optionalId({}, "id")).toBeUndefined();
  });
});

describe("requireUuid", () => {
  it("accepts a UUID and refuses anything else", () => {
    expect(requireUuid({ link: UUID }, "link")).toBe(UUID);
    expect(() => requireUuid({ link: "not-a-uuid" }, "link")).toThrow();
    expect(() => requireUuid({ link: 1 }, "link")).toThrow();
  });
});

describe("requireDateKey", () => {
  it("accepts a real calendar day", () => {
    expect(requireDateKey({ d: "2027-01-04" }, "d")).toBe("2027-01-04");
    expect(() => requireDateKey({ d: "2027-02-30" }, "d")).toThrow();
  });
});

describe("requireEnum", () => {
  it("accepts a listed value only", () => {
    expect(requireEnum({ s: "coach" }, "s", ["coach", "athlete"] as const)).toBe("coach");
    expect(() => requireEnum({ s: "admin" }, "s", ["coach", "athlete"] as const)).toThrow(/coach, athlete/);
  });
});

describe("booleans and numbers", () => {
  it("require a boolean, and accept an absent optional one", () => {
    expect(requireBoolean({ f: false }, "f")).toBe(false);
    expect(() => requireBoolean({ f: "yes" }, "f")).toThrow();
    expect(optionalBoolean({}, "f")).toBeUndefined();
  });

  it("requires a finite number in range", () => {
    expect(requireNumber({ n: 3 }, "n", { min: 0, max: 5 })).toBe(3);
    expect(() => requireNumber({ n: 6 }, "n", { min: 0, max: 5 })).toThrow(/between/);
    expect(() => requireNumber({ n: Number.NaN }, "n", { min: 0, max: 5 })).toThrow();
    expect(optionalNumber({ n: undefined }, "n", { min: 0, max: 5 })).toBeUndefined();
  });
});

describe("requireArray", () => {
  it("checks the size and every item", () => {
    expect(requireArray({ xs: [1, 2] }, "xs", { max: 3 }, (v) => requireNumber({ v }, "v", { min: 0, max: 9 }))).toEqual([1, 2]);
    expect(() => requireArray({ xs: [1, 2, 3] }, "xs", { max: 2 }, (v) => v)).toThrow(/at most 2/);
    expect(() => requireArray({ xs: "no" }, "xs", { max: 2 }, (v) => v)).toThrow(/list/);
  });
});
