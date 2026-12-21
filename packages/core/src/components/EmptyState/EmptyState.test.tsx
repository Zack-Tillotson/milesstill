import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MilesStillProvider } from "../../Provider";
import { EmptyState } from "./EmptyState";

function render(props: React.ComponentProps<typeof EmptyState>) {
  return renderToStaticMarkup(createElement(MilesStillProvider, null, createElement(EmptyState, props)));
}

describe("EmptyState", () => {
  it("renders the title as a heading and the description", () => {
    const html = render({ title: "No runs yet", description: "Add one to start." });
    expect(html).toMatch(/<h2[^>]*>No runs yet<\/h2>/);
    expect(html).toContain("Add one to start.");
  });
});
