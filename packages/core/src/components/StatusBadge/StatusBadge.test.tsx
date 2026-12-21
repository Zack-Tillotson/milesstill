import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MilesStillProvider } from "../../Provider";
import { StatusBadge } from "./StatusBadge";

function render(status: React.ComponentProps<typeof StatusBadge>["status"]) {
  return renderToStaticMarkup(createElement(MilesStillProvider, null, createElement(StatusBadge, { status, children: "Label" })));
}

describe("StatusBadge", () => {
  it("uses the status colour", () => {
    expect(render("warning")).toContain("var(--mantine-color-warning-light)");
    expect(render("error")).toContain("var(--mantine-color-error-light)");
  });
  it("uses gray for neutral", () => {
    expect(render("neutral")).toContain("var(--mantine-color-gray-light)");
  });
  it("renders its children and an icon", () => {
    const html = render("info");
    expect(html).toContain("Label");
    expect(html).toContain("<svg");
  });
});
