import { describe, expect, it } from "vitest";
import { trainingCallableNames } from "./contracts";

describe("trainingCallableNames", () => {
  it("lists the one plan callable: savePlan", () => {
    expect([...trainingCallableNames]).toEqual(["savePlan"]);
  });
});
