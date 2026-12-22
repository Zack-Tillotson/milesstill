import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { icons } from "@milesstill/core";
import { WORKOUT_TYPES } from "../../model/records";
import { WORKOUT_TYPE_ICONS, WorkoutTypeIcon } from "./WorkoutTypeIcon";

describe("WorkoutTypeIcon", () => {
  it("has an icon for every kind of workout", () => {
    for (const type of WORKOUT_TYPES) expect(icons[WORKOUT_TYPE_ICONS[type]], type).toBeDefined();
  });

  it("gives each kind of workout its own icon", () => {
    const names = WORKOUT_TYPES.map((type) => WORKOUT_TYPE_ICONS[type]);
    expect(new Set(names).size).toBe(WORKOUT_TYPES.length);
  });

  it("is hidden from screen readers, because the type is named next to it", () => {
    expect(renderToStaticMarkup(createElement(WorkoutTypeIcon, { type: "cross" }))).toContain('aria-hidden="true"');
  });
});
