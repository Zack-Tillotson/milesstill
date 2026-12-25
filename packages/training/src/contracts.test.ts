import { describe, expect, it } from "vitest";
import { trainingCallableNames } from "./contracts";

describe("trainingCallableNames", () => {
  it("lists the plan callables: save, assign, remove, and delete a draft", () => {
    expect([...trainingCallableNames]).toEqual(["savePlan", "assignPlan", "removePlan", "deleteDraft"]);
  });
});
