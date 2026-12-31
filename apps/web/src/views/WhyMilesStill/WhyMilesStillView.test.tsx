import { describe, expect, it, vi } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MilesStillProvider } from "@milesstill/core";
import type { AuthStatus } from "../../auth/AuthProvider";

let status: AuthStatus = "loading";
vi.mock("../../auth/AuthProvider", () => ({ useAuth: () => ({ status }) }));

const { WhyMilesStillView } = await import("./WhyMilesStillView");

function render(authStatus: AuthStatus): string {
  status = authStatus;
  return renderToStaticMarkup(createElement(MilesStillProvider, null, createElement(WhyMilesStillView)));
}

// The router drops the trailing slash when it renders static markup, so compare without it.
const links = (html: string) => [...html.matchAll(/<a [^>]*href="([^"]*)"/g)].map((m) => m[1].replace(/(.)\/$/, "$1"));

describe("WhyMilesStill", () => {
  it("is a public page with a skip link, a main landmark it points to, and one h1", () => {
    const html = render("signed-out");
    expect(html).toContain('href="#main"');
    expect(html).toContain('<main id="main"');
    expect(html.match(/<h1/g)).toHaveLength(1);
    expect(html).toContain("Why Miles Still");
  });

  it("holds the story, in order: the story, what we hold to, the runner's voice, the people, the close", () => {
    const html = render("signed-out");
    const order = ["why-title", "story-title", "beliefs-title", "voice-title", "people-title", "closing-title"];
    const positions = order.map((id) => html.indexOf(`id="${id}"`));
    expect(positions.every((position) => position > -1)).toBe(true);
    expect(positions).toEqual([...positions].sort((a, b) => a - b));
    expect(html).toContain("Most of running is not the race");
  });

  it("offers Log in in the header, Open app once signed in, and Open the app at the close, and is never disabled", () => {
    expect(render("loading")).toContain(">Log in<");
    expect(render("signed-in")).toContain(">Open app<");
    expect(render("signed-out")).toContain(">Open the app<");
    expect(render("signed-out")).not.toMatch(/<a [^>]*(disabled|data-disabled)/);
  });

  it("links only to places that exist", () => {
    const allowed = new Set(["/", "/sign-in", "/app", "/why-miles-still", "#main"]);
    expect(links(render("signed-out")).filter((href) => !allowed.has(href))).toEqual([]);
  });

  it("does not offer a link to itself in the closing band", () => {
    const html = render("signed-out");
    const closing = html.slice(html.indexOf('id="closing-title"'));
    expect(closing.slice(0, closing.indexOf("</section>"))).not.toContain("Why Miles Still");
  });

  it("says nothing about coaches, applications or invitations", () => {
    const text = render("signed-out").replace(/<[^>]+>/g, " ");
    expect(text).not.toMatch(/coach|apply|application|invit/i);
  });
});
