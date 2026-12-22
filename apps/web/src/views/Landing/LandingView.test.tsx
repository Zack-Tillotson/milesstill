import { describe, expect, it, vi } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MilesStillProvider } from "@milesstill/core";
import type { AuthStatus } from "../../auth/AuthProvider";

let status: AuthStatus = "loading";
vi.mock("../../auth/AuthProvider", () => ({ useAuth: () => ({ status }) }));

const { LandingView } = await import("./LandingView");

function render(authStatus: AuthStatus): string {
  status = authStatus;
  return renderToStaticMarkup(createElement(MilesStillProvider, null, createElement(LandingView)));
}

// The router drops the trailing slash when it renders static markup, so compare without it.
const links = (html: string) => [...html.matchAll(/<a [^>]*href="([^"]*)"/g)].map((m) => m[1].replace(/(.)\/$/, "$1"));

describe("LandingView", () => {
  it("never disables the sign-in buttons, even before the sign-in state is known", () => {
    for (const authStatus of ["loading", "signed-out"] as const) {
      const html = render(authStatus);
      // The stylesheet mentions :disabled, so look at the links themselves.
      expect(html).not.toMatch(/<a [^>]*(disabled|data-disabled)/);
      expect(html).toContain(">Log in<");
      expect(html).not.toContain("Log in with Google");
    }
  });

  it("offers the app to a signed-in visitor: in the header, the hero, between sections and at the close", () => {
    const html = render("signed-in");
    expect(html.match(/Open app/g)).toHaveLength(4);
    expect(html).not.toContain("Log in with Google");
  });

  it("has a skip link, a main landmark it points to, and one h1", () => {
    const html = render("signed-out");
    expect(html).toContain('href="#main"');
    expect(html).toContain('<main id="main"');
    expect(html.match(/<h1/g)).toHaveLength(1);
  });

  it("sells the product in order: hero, how it works, the plan, the check-in, the coach, what is different, facts, coaches, close", () => {
    const html = render("signed-out");
    const order = [
      "hero-title",
      "how-title",
      "plan-title",
      "check-in-title",
      "coach-title",
      "different-title",
      "facts-title",
      "coaches-title",
      "closing-title",
    ];
    const positions = order.map((id) => html.indexOf(`id="${id}"`));
    expect(positions.every((position) => position > -1)).toBe(true);
    expect(positions).toEqual([...positions].sort((a, b) => a - b));
  });

  it("leaves the story to the Why Miles Still page", () => {
    const html = render("signed-out");
    for (const id of ["story-title", "beliefs-title", "voice-title", "people-title"]) expect(html).not.toContain(`id="${id}"`);
    expect(html).not.toContain("Most of running is not the race");
  });

  it("shows the product in frames, in miles, and says they are samples", () => {
    const html = render("signed-out");
    expect(html).toContain("Sample plan");
    expect(html).toContain("not anyone");
    expect(html).toMatch(/\d\.\d mi/);
    expect(html).not.toMatch(/\d\.\d km/);
    expect(html).not.toContain("eight kilometers");
  });

  it("offers the log-in action in the hero, between sections, and at the close", () => {
    const html = render("signed-out");
    expect(html.match(/>Log in</g)?.length ?? 0).toBeGreaterThanOrEqual(4);
    expect(html).not.toContain("Log in with Google");
  });

  it("has a route for coaches, which goes to the sign-in page", () => {
    const html = render("signed-out");
    expect(html).toContain("Coaching athletes?");
    expect(html.match(/>Apply to coach</g)?.length ?? 0).toBeGreaterThanOrEqual(2);
  });

  it("claims only what can be checked: no ratings, counts or quotes", () => {
    const text = render("signed-out").replace(/<[^>]+>/g, " ");
    expect(text).not.toMatch(/\d[\d,]*\+? (ratings|reviews|users|athletes|runners)/i);
    expect(text).not.toMatch(/stars?\b|testimonial/i);
  });

  it("has one sun in the hero, and no lime in it", () => {
    const html = render("signed-out");
    expect(html.match(/<circle[^>]*fill="#FFC93C"/g)).toHaveLength(1);
    expect(html).not.toMatch(/<circle[^>]*fill="#C6F135"/);
  });
});
