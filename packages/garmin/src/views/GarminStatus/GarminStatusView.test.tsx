import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MilesStillProvider } from "@milesstill/core";
import { GarminStatusCard } from "./GarminStatusView";
import { formatWhen } from "../../model/connection";

const render = (status: Parameters<typeof GarminStatusCard>[0]["status"]) =>
  renderToStaticMarkup(createElement(MilesStillProvider, null, createElement(GarminStatusCard, { status })));

describe("GarminStatusCard (V-27)", () => {
  it("shows the state, the last import and the last failure", () => {
    const html = render({
      athleteId: "athlete-alex",
      state: "needs-reconnect",
      lastImportAt: Date.UTC(2026, 11, 17, 12, 0),
      lastFailureAt: Date.UTC(2026, 11, 19, 12, 0),
      lastFailureReason: "Garmin rejected the key.",
    });
    expect(html).toContain("Reconnect needed");
    expect(html).toContain(formatWhen(Date.UTC(2026, 11, 17, 12, 0)));
    expect(html).toContain("Garmin rejected the key.");
  });

  it("has no key, no form and no controls", () => {
    const html = render({ athleteId: "athlete-alex", state: "connected" });
    expect(html).not.toContain("<input");
    expect(html).not.toContain("<button");
    expect(html).not.toContain("password");
  });

  it("says when there is no import or failure yet", () => {
    const html = render(null);
    expect(html).toContain("Not connected");
    expect(html).toContain("None yet");
    expect(html).toContain("None");
  });
});
