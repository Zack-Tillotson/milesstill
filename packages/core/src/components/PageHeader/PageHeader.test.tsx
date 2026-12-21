import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MilesStillProvider } from "../../Provider";
import { PageHeader } from "./PageHeader";

function render(props: React.ComponentProps<typeof PageHeader>) {
  return renderToStaticMarkup(createElement(MilesStillProvider, null, createElement(PageHeader, props)));
}

describe("PageHeader", () => {
  it("renders the title as the page h1", () => {
    expect(render({ title: "This week" })).toMatch(/<h1[^>]*>This week<\/h1>/);
  });
  it("renders the description, back link and actions when given", () => {
    const html = render({
      title: "This week",
      description: "Week 3",
      back: createElement("a", { href: "/plans" }, "Back to plans"),
      actions: createElement("button", null, "Log a run"),
    });
    expect(html).toContain("Week 3");
    expect(html).toContain("Back to plans");
    expect(html).toContain("Log a run");
  });
});
