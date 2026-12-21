import { describe, expect, it } from "vitest";
import { inclusiveDays, MAX_PLAN_DAYS, planRangeFor, planWeeks, workoutsOn } from "./planGrid";

describe("inclusiveDays", () => {
  it("counts both ends", () => {
    expect(inclusiveDays("2027-03-01", "2027-03-01")).toBe(1);
    expect(inclusiveDays("2027-03-01", "2027-03-07")).toBe(7);
    // 2028 is a leap year: February has 29 days.
    expect(inclusiveDays("2028-02-28", "2028-03-01")).toBe(3);
  });
});

describe("planRangeFor", () => {
  it("returns the range for valid, ordered dates", () => {
    expect(planRangeFor("2027-03-01", "2027-04-11")).toEqual({ from: "2027-03-01", to: "2027-04-11" });
  });

  it("returns null when a date is not a real day", () => {
    expect(planRangeFor("2027-02-30", "2027-03-01")).toBeNull();
    expect(planRangeFor("", "2027-03-01")).toBeNull();
  });

  it("returns null when the end is before the start", () => {
    expect(planRangeFor("2027-03-10", "2027-03-01")).toBeNull();
  });

  it("allows exactly 52 weeks and refuses one day more", () => {
    expect(MAX_PLAN_DAYS).toBe(364);
    expect(planRangeFor("2027-01-04", "2027-12-31")).not.toBeNull();
    // 4 Jan 2027 to 2 Jan 2028 is 364 days inclusive; one more day is 365.
    expect(planRangeFor("2027-01-04", "2028-01-02")).not.toBeNull();
    expect(planRangeFor("2027-01-04", "2028-01-03")).toBeNull();
  });
});

describe("planWeeks", () => {
  it("builds whole Monday-to-Sunday weeks that touch the range", () => {
    // 1 March 2027 is a Monday. 11 April 2027 is a Sunday: six weeks.
    const weeks = planWeeks({ from: "2027-03-01", to: "2027-04-11" });
    expect(weeks).toHaveLength(6);
    expect(weeks[0].weekStart).toBe("2027-03-01");
    expect(weeks[0].days.map((d) => d.date)).toEqual([
      "2027-03-01",
      "2027-03-02",
      "2027-03-03",
      "2027-03-04",
      "2027-03-05",
      "2027-03-06",
      "2027-03-07",
    ]);
    expect(weeks[5].weekStart).toBe("2027-04-05");
  });

  it("marks days outside the plan, when the plan starts or ends mid-week", () => {
    // Wednesday 3 March to Tuesday 9 March 2027.
    const weeks = planWeeks({ from: "2027-03-03", to: "2027-03-09" });
    expect(weeks).toHaveLength(2);
    expect(weeks[0].days.map((d) => d.inPlan)).toEqual([false, false, true, true, true, true, true]);
    expect(weeks[1].days.map((d) => d.inPlan)).toEqual([true, true, false, false, false, false, false]);
  });

  it("gives one week for a plan within a single week", () => {
    expect(planWeeks({ from: "2027-03-02", to: "2027-03-02" })).toHaveLength(1);
  });
});

describe("workoutsOn", () => {
  it("keeps the items dated on one day, in their order", () => {
    const items = [
      { id: "a", date: "2027-03-01" },
      { id: "b", date: "2027-03-02" },
      { id: "c", date: "2027-03-01" },
    ];
    expect(workoutsOn(items, "2027-03-01").map((i) => i.id)).toEqual(["a", "c"]);
    expect(workoutsOn(items, "2027-03-09")).toEqual([]);
  });
});
