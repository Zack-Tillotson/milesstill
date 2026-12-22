import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MilesStillProvider } from "@milesstill/core";
import { GarminBody } from "./components/GarminBody";
import type { GarminStatus } from "../../model/records";
import { formatWhen } from "../../model/connection";

// Static markup runs no effects and no handlers. These tests check what each state shows; the two-press disconnect and
// the form submit are covered by the ports tests and the Storybook stories.
const NOW = Date.UTC(2026, 11, 19, 7, 0);
const DAY = 24 * 60 * 60 * 1000;

function render(status: GarminStatus | null, extra: Partial<Parameters<typeof GarminBody>[0]> = {}) {
  const props = {
    status,
    now: NOW,
    pending: null,
    failed: null,
    onConnect: () => undefined,
    onDisconnect: () => undefined,
    ...extra,
  };
  return renderToStaticMarkup(createElement(MilesStillProvider, null, createElement(GarminBody, props)));
}

describe("GarminBody, connected", () => {
  const connected: GarminStatus = {
    athleteId: "athlete-alex",
    state: "connected",
    lastImportAt: Date.UTC(2026, 11, 18, 12, 0),
    keyExpiresAt: NOW + 95 * DAY,
  };

  it("shows the connected status and the last import", () => {
    const html = render(connected);
    expect(html).toContain("Connected");
    expect(html).toContain("Last successful import");
    expect(html).toContain(formatWhen(connected.lastImportAt ?? 0));
  });

  it("offers no import button, because imports are scheduled", () => {
    const html = render(connected);
    expect(html).not.toMatch(/Import now/i);
    expect(html).toContain("about once an hour");
  });

  it("offers disconnect and tells the athlete to delete the key in Garmin Connect too", () => {
    const html = render(connected);
    expect(html).toContain("Disconnect Garmin");
    expect(html).toContain("delete the key in Garmin Connect too");
    expect(html).not.toContain('type="password"');
  });

  it("says when the first import has not run yet", () => {
    expect(render({ athleteId: "athlete-alex", state: "connected" })).toContain("No import has finished yet");
  });

  it("warns when the key is close to expiry", () => {
    const html = render({ ...connected, keyExpiresAt: NOW + 3 * DAY });
    expect(html).toContain("Your key expires soon");
  });
});

describe("GarminBody, not connected", () => {
  it("explains what Garmin access is for, and that it only reads", () => {
    const html = render(null);
    expect(html).toContain("Not connected");
    expect(html).toContain("only reads");
    expect(html).toContain("log a run by hand");
  });

  it("shows numbered steps for creating a key", () => {
    const html = render(null);
    expect(html).toContain("Get a Personal API key");
    expect(html).toContain("Garmin shows it only once");
    expect(html).toMatch(/<ol/);
  });

  it("shows a password field for the key, with autofill turned off", () => {
    const html = render(null);
    expect(html).toContain('type="password"');
    expect(html).toContain('autoComplete="off"');
    expect(html).toContain("Connect Garmin");
  });

  it("says the key is not shown again", () => {
    expect(render(null)).toContain("does not show it again");
  });

  it("does not offer disconnect when there is nothing to disconnect", () => {
    expect(render(null)).not.toContain("Disconnect Garmin");
  });
});

describe("GarminBody, needs reconnect", () => {
  const needs: GarminStatus = {
    athleteId: "athlete-alex",
    state: "needs-reconnect",
    lastImportAt: NOW - 2 * DAY,
    lastFailureAt: NOW - 60 * 60 * 1000,
    lastFailureReason: "Garmin rejected the key (HTTP 401).",
  };

  it("shows a prominent message with the reason, and the form again", () => {
    const html = render(needs);
    expect(html).toContain("Garmin needs you to reconnect");
    expect(html).toContain('role="alert"');
    expect(html).toContain("Reason: Garmin rejected the key (HTTP 401).");
    expect(html).toContain("Reconnect Garmin");
    expect(html).toContain('type="password"');
  });

  it("lists the last failure with its time", () => {
    const html = render(needs);
    expect(html).toContain("Last failure:");
    expect(html).toContain(formatWhen(needs.lastFailureAt ?? 0));
  });
});

describe("GarminBody, failures and actions", () => {
  it("says no failures are recorded when there are none", () => {
    expect(render(null)).toContain("No failures recorded.");
  });

  it("shows the connect failure message without any detail that could describe the key", () => {
    const html = render(null, { failed: "connect" });
    expect(html).toContain("Miles Still could not connect Garmin");
    expect(html).toContain("Check that you copied the key in full");
  });

  it("shows the disconnect failure message and says nothing has changed", () => {
    const html = render({ athleteId: "athlete-alex", state: "connected" }, { failed: "disconnect" });
    expect(html).toContain("Nothing has changed");
  });

  it("disables the form while connecting", () => {
    const html = render(null, { pending: "connect" });
    expect(html).toMatch(/<input[^>]*disabled/);
  });
});
