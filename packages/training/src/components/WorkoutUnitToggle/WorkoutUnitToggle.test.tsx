import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { MilesStillProvider } from "@milesstill/core";
import { WorkoutUnitToggle } from "./WorkoutUnitToggle";

const render = (unit: "mi" | "km") =>
  renderToStaticMarkup(
    <MilesStillProvider>
      <WorkoutUnitToggle unit={unit} onFlip={() => undefined} />
    </MilesStillProvider>,
  );

describe("WorkoutUnitToggle", () => {
  it("offers kilometers when the workout is in miles", () => {
    expect(render("mi")).toContain("Show in kilometers");
  });

  it("offers miles when the workout is in kilometers", () => {
    expect(render("km")).toContain("Show in miles");
  });
});
