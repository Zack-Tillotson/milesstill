import { describe, expect, it } from "vitest";
import type { CoachApplication } from "./records";
import { sortForReview } from "./applications";

const app = (uid: string, status: CoachApplication["status"], createdAt: number): CoachApplication => ({
  uid,
  displayName: uid,
  email: `${uid}@example.com`,
  reason: "reason",
  status,
  createdAt,
});

describe("sortForReview", () => {
  it("puts pending applications first, then the newest", () => {
    const sorted = sortForReview([
      app("approved-new", "approved", 300),
      app("pending-old", "pending", 100),
      app("rejected", "rejected", 400),
      app("pending-new", "pending", 200),
    ]);
    expect(sorted.map((a) => a.uid)).toEqual(["pending-new", "pending-old", "rejected", "approved-new"]);
  });

  it("does not change the list it is given", () => {
    const input = [app("a", "rejected", 1), app("b", "pending", 2)];
    sortForReview(input);
    expect(input.map((a) => a.uid)).toEqual(["a", "b"]);
  });
});
