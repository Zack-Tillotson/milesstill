import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { MilesStillProvider } from "@milesstill/core";
import { StaticUnitsProvider } from "@milesstill/identity";
import { createMemoryRaceDayPorts, demoRaceDay, DEMO_ENDED_ID } from "../../../memory";
import { RaceDayProvider } from "../../../RaceDayProvider";
import { EventForm } from "./EventForm";

const render = (units: "mi" | "km", eventId?: string) => {
  const event = demoRaceDay.events?.find((e) => e.id === eventId) ?? null;
  return renderToStaticMarkup(
    <MilesStillProvider>
      <StaticUnitsProvider units={units}>
        <RaceDayProvider ports={createMemoryRaceDayPorts(demoRaceDay)}>
          <EventForm event={event} onSaved={() => undefined} />
        </RaceDayProvider>
      </StaticUnitsProvider>
    </MilesStillProvider>,
  );
};

describe("EventForm units", () => {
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
    // The ended demo race is set to kilometers, with a 50 km distance.
    const html = render("mi", DEMO_ENDED_ID);
    expect(html).toContain("per kilometer");
    expect(html).toContain('value="50"');
  });
});
