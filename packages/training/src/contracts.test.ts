import { describe, expect, it } from "vitest";
import { trainingCallableNames } from "./contracts";

describe("trainingCallableNames", () => {
  it("lists the two plan callables", () => {
    expect([...trainingCallableNames]).toEqual(["savePlan", "assignPlan"]);
  });
});
