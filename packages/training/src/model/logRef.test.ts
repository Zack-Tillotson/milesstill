import { describe, expect, it } from "vitest";
import { logRef, parseLogRef } from "./logRef";

describe("logRef", () => {
  it("joins the date and the id with an underscore, and reads them back", () => {
    const ref = logRef("2026-12-19", "garmin-activity-100234");
    expect(ref).toBe("2026-12-19_garmin-activity-100234");
    expect(parseLogRef(ref)).toEqual({ date: "2026-12-19", logId: "garmin-activity-100234" });
  });

  it("keeps underscores in the id after the first one", () => {
    expect(parseLogRef("2026-12-19_a_b")).toEqual({ date: "2026-12-19", logId: "a_b" });
  });

  it("returns null for a missing, malformed or unsafe reference", () => {
    expect(parseLogRef(undefined)).toBeNull();
    expect(parseLogRef("")).toBeNull();
    expect(parseLogRef("2026-12-19")).toBeNull();
    expect(parseLogRef("2026-02-30_abc")).toBeNull();
    expect(parseLogRef("2026-12-19_")).toBeNull();
    expect(parseLogRef("2026-12-19_a/b")).toBeNull();
    expect(parseLogRef("2026-12-19_a.b")).toBeNull();
  });
});
