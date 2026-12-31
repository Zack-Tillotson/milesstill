import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { MilesStillProvider } from "@milesstill/core";
import { StaticUnitsProvider } from "@milesstill/identity";
import { createMemoryRaceDayPorts, demoRace, demoRaceDay } from "../../../memory";
import { RaceDayProvider } from "../../../RaceDayProvider";
import { RaceForm } from "./RaceForm";

const render = (units: "mi" | "km", race = demoRace) =>
  renderToStaticMarkup(
    <MilesStillProvider>
      <StaticUnitsProvider units={units}>
        <RaceDayProvider ports={createMemoryRaceDayPorts(demoRaceDay)}>
          <RaceForm race={race} onSaved={() => undefined} />
        </RaceDayProvider>
      </StaticUnitsProvider>
    </MilesStillProvider>,
  );

describe("RaceForm units", () => {
  it("offers the viewer's own setting by name, and asks for the pace per that unit", () => {
    const html = render("km");
    expect(html).toContain("Mine (Kilometers)");
    expect(html).toContain("per kilometer");
  });

  it("asks for the pace per mile when the viewer's setting is miles", () => {
    const html = render("mi");
    expect(html).toContain("Mine (Miles)");
    expect(html).toContain("per mile");
  });

  it("shows a race's own unit whatever the viewer's setting is", () => {
    // A race set to kilometers, with a 50 km distance.
    const html = render("mi", { ...demoRace, units: "km", goalDistanceMetres: 50_000 });
    expect(html).toContain("per kilometer");
    expect(html).toContain('value="50"');
  });
});
