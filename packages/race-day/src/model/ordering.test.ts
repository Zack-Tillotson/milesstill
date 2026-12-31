import { describe, expect, it } from "vitest";
import { ownerComments, sortCheckIns } from "./ordering";
import type { CheckIn, RaceComment } from "./records";

describe("sortCheckIns", () => {
  it("orders check-ins by time", () => {
    const checkIns: CheckIn[] = [
      { id: "b", time: 20, note: "later", source: "manual" },
      { id: "a", time: 10, note: "earlier", source: "manual" },
    ];
    expect(sortCheckIns(checkIns).map((c) => c.id)).toEqual(["a", "b"]);
  });
});

describe("ownerComments", () => {
  it("keeps visible and hidden comments for the owner, drops deleted ones, and orders by time", () => {
    const comment = (id: string, status: RaceComment["status"], createdAt: number): RaceComment => ({
      id,
      authorName: id,
      text: "t",
      status,
      createdAt,
    });
    const result = ownerComments([comment("c", "visible", 3), comment("x", "deleted", 1), comment("h", "hidden", 2)]);
    expect(result.map((c) => c.id)).toEqual(["h", "c"]);
  });
});
