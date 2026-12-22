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

  it("offers the app to a signed-in visitor, in the header and in both bands", () => {
    const html = render("signed-in");
    expect(html.match(/Open app/g)).toHaveLength(3);
    expect(html).not.toContain("Log in with Google");
  });

  it("has a skip link, a main landmark it points to, and one h1", () => {
    const html = render("signed-out");
    expect(html).toContain('href="#main"');
    expect(html).toContain('<main id="main"');
    expect(html.match(/<h1/g)).toHaveLength(1);
  });

  it("tells the story in order: hero, the product, the story, how it works, beliefs, coach, people, close", () => {
    const html = render("signed-out");
    const order = ["hero-title", "plan-title", "story-title", "how-title", "beliefs-title", "voice-title", "people-title", "closing-title"];
    const positions = order.map((id) => html.indexOf(`id="${id}"`));
    expect(positions.every((position) => position > -1)).toBe(true);
    expect(positions).toEqual([...positions].sort((a, b) => a - b));
  });

  it("shows the sample plan, and says it is a sample", () => {
    const html = render("signed-out");
    expect(html).toContain("Sample plan");
    expect(html).toContain("not anyone");
  });

  it("links only to places that exist", () => {
    const allowed = new Set(["/", "/sign-in", "/app", "#story", "#main"]);
    const unexpected = links(render("signed-out")).filter((href) => !allowed.has(href));
    expect(unexpected).toEqual([]);
  });

  it("has one sun in the hero, and no lime in it", () => {
    const html = render("signed-out");
    expect(html.match(/<circle[^>]*fill="#FFC93C"/g)).toHaveLength(1);
    expect(html).not.toMatch(/<circle[^>]*fill="#C6F135"/);
  });
});
