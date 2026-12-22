import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { MilesStillProvider } from "@milesstill/core";
import { StaticUnitsProvider } from "@milesstill/identity";
import type { PublicRace } from "../../../model/records";
import { RaceBody } from "./RaceBody";

const race: PublicRace = { name: "Ridge Trail Ultra", date: "2027-03-01", commentsEnabled: false, checkIns: [], comments: [], goalDistanceMetres: 50_000 };

// The follower page is public: a visitor has no setting, so a race with no unit of its own reads in miles.
function render(value: PublicRace, viewerUnits?: "mi" | "km") {
  const body = <RaceBody race={value} linkId="link" onPosted={() => undefined} onGone={() => undefined} />;
  return renderToStaticMarkup(
    <MilesStillProvider>{viewerUnits ? <StaticUnitsProvider units={viewerUnits}>{body}</StaticUnitsProvider> : body}</MilesStillProvider>,
  );
}

describe("RaceBody distance", () => {
  it("reads in miles for a visitor when the race has no unit of its own", () => {
    expect(render(race)).toContain("31.1 mi");
  });

  it("reads in the race's own unit for everyone, whatever the viewer's setting", () => {
    expect(render({ ...race, units: "km" }, "mi")).toContain("50.0 km");
  });

  it("follows a signed-in viewer's setting when the race has no unit", () => {
    expect(render(race, "km")).toContain("50.0 km");
  });

  it("never shows the goal pace to followers", () => {
    expect(render({ ...race, units: "km" })).not.toContain("Goal pace");
  });
});
