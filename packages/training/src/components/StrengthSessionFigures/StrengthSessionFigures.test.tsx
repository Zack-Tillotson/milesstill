import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { MilesStillProvider } from "@milesstill/core";
import { StrengthSessionFigures } from "./StrengthSessionFigures";

const render = (session: React.ComponentProps<typeof StrengthSessionFigures>["session"]) =>
  renderToStaticMarkup(
    <MilesStillProvider>
      <StrengthSessionFigures session={session} />
    </MilesStillProvider>,
  );

describe("StrengthSessionFigures", () => {
  it("shows the time and whichever of the other figures the session has", () => {
    const out = render({ durationSeconds: 2640, zone: 2, totalSets: 24, totalReps: 240 });
    expect(out).toContain("44:00");
    expect(out).toContain("Sets");
    expect(out).toContain("Reps");
    expect(out).toContain("Zone");
  });

  it("shows heart rate and calories when Garmin sent them", () => {
    const out = render({ durationSeconds: 3000, averageHeartRate: 118, maxHeartRate: 146, calories: 310 });
    expect(out).toContain("118 avg, 146 max");
    expect(out).toContain("310");
  });

  it("shows only the time for a bare session, with no distance and no pace", () => {
    const out = render({ durationSeconds: 1800 });
    expect(out).toContain("30:00");
    expect(out).not.toContain("Sets");
    expect(out).not.toMatch(/Distance|Pace/);
  });
});
