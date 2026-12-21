import { describe, expect, it } from "vitest";
import { hasErrors, validateRunLog } from "./logValidation";

const good = { date: "2026-12-20", distanceMetres: 8000, durationSeconds: 2640 };

describe("validateRunLog", () => {
  it("accepts a standard run", () => {
    expect(validateRunLog(good, "2026-12-20")).toEqual({});
    expect(hasErrors(validateRunLog(good, "2026-12-20"))).toBe(false);
  });

  it("needs a distance and a time", () => {
    const errors = validateRunLog({ ...good, distanceMetres: null, durationSeconds: null }, "2026-12-20");
    expect(errors.distanceMetres).toBe("Enter the distance.");
    expect(errors.durationSeconds).toBe("Enter the time.");
  });

  it("refuses zero, negative and very large values", () => {
    expect(validateRunLog({ ...good, distanceMetres: 0 }, "2026-12-20").distanceMetres).toBe("The distance must be more than zero.");
    expect(validateRunLog({ ...good, durationSeconds: -3 }, "2026-12-20").durationSeconds).toBe("The time must be more than zero.");
    expect(validateRunLog({ ...good, distanceMetres: 2_000_000 }, "2026-12-20").distanceMetres).toBe("The distance is too large.");
    expect(validateRunLog({ ...good, durationSeconds: 2_000_000 }, "2026-12-20").durationSeconds).toBe("The time is too long.");
  });

  it("refuses a date in the future, and an invalid date", () => {
    expect(validateRunLog({ ...good, date: "2026-12-21" }, "2026-12-20").date).toBe("The date cannot be in the future.");
    expect(validateRunLog({ ...good, date: "2026-02-30" }, "2026-12-20").date).toBe("Choose a date.");
    expect(validateRunLog({ ...good, date: "2026-12-20" }, "2026-12-20")).toEqual({});
  });

  it("checks the zone, feeling and comment when they are given", () => {
    expect(validateRunLog({ ...good, zone: 6 as never }, "2026-12-20").zone).toBe("Choose a zone from 1 to 5.");
    expect(validateRunLog({ ...good, feeling: 11 as never }, "2026-12-20").feeling).toBe("Choose a feeling from 1 to 10.");
    expect(validateRunLog({ ...good, zone: null, feeling: null }, "2026-12-20")).toEqual({});
    expect(validateRunLog({ ...good, comment: "x".repeat(2001) }, "2026-12-20").comment).toBe("Keep the comment under 2,000 characters.");
    expect(validateRunLog({ ...good, comment: "x".repeat(2000) }, "2026-12-20")).toEqual({});
  });
});
