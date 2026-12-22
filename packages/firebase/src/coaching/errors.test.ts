import { describe, expect, it } from "vitest";
import { isNotFound, toError } from "./errors";

describe("isNotFound", () => {
  it("recognizes the callable not-found code with or without its prefix", () => {
    expect(isNotFound({ code: "functions/not-found" })).toBe(true);
    expect(isNotFound({ code: "not-found" })).toBe(true);
  });
  it("is false for other errors", () => {
    expect(isNotFound({ code: "functions/permission-denied" })).toBe(false);
    expect(isNotFound(new Error("boom"))).toBe(false);
    expect(isNotFound(null)).toBe(false);
  });
});

describe("toError", () => {
  it("keeps an Error and wraps anything else", () => {
    const error = new Error("kept");
    expect(toError(error)).toBe(error);
    expect(toError("nope").message).toBe("Something went wrong. Try again.");
  });
});
