import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MilesStillProvider } from "@milesstill/core";
import { AthleteRow } from "./CoachAthletesView";
import type { ClientSummary } from "../../model/records";

const row = (over: Partial<ClientSummary> = {}): ClientSummary => ({
  athleteId: "ath",
  displayName: "Alex Chen",
  missedRuns7d: 0,
  plannedRuns7d: 4,
  completedRuns7d: 4,
  unreadMessages: 0,
  unreadComments: 0,
  updatedAt: 1,
  ...over,
});
const render = (athlete: ClientSummary) =>
  renderToStaticMarkup(createElement(MilesStillProvider, null, createElement(AthleteRow, { athlete, href: "/a" })));

// The roster shows strength beside the runs, and never flags an athlete for it (D-123).
describe("AthleteRow strength line", () => {
  it("shows the strength sessions in the last seven days, with how many were planned", () => {
    const html = render(row({ strengthSessions7d: 2, strengthPlanned7d: 3 }));
    expect(html).toContain("strength sessions in the last 7");
    expect(html).toContain("planned");
  });

  it("says one session in the singular, and leaves the planned count out when there is none", () => {
    const html = render(row({ strengthSessions7d: 1 }));
    expect(html).toContain("strength session in the last 7");
    expect(html).not.toContain("planned</");
  });

  it("is absent for an athlete with no strength", () => {
    expect(render(row())).not.toContain("strength");
  });

  it("never flags an athlete for strength, however many planned sessions were missed", () => {
    const html = render(row({ strengthSessions7d: 0, strengthPlanned7d: 5 }));
    expect(html).not.toContain("Needs attention");
    expect(html).toContain("0</");
  });
});
