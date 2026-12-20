import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MilesStillProvider } from "../Provider";
import { ShowcasePage } from "./ShowcasePage";
import { Iconography } from "../icons/Iconography.stories";

// Server-render the pages: this catches runtime errors in every example and confirms the content is present.
// It does not judge layout; that needs a visual check in Storybook.
function render(node: React.ReactElement) {
  return renderToStaticMarkup(createElement(MilesStillProvider, null, node));
}

describe("component library showcase", () => {
  const html = render(createElement(ShowcasePage));

  it("renders every section, in order", () => {
    const titles = [
      "Start here: Mantine",
      "1. Buttons and actions",
      "2. Typography",
      "3. Layout",
      "4. Form inputs",
      "5. Cards and surfaces",
      "6. Feedback and status",
      "7. Navigation",
      "8. Data display",
      "9. Overlays",
    ];
    let last = -1;
    for (const t of titles) {
      const at = html.indexOf(t);
      expect(at, `missing section: ${t}`).toBeGreaterThan(-1);
      expect(at, `section out of order: ${t}`).toBeGreaterThan(last);
      last = at;
    }
  });

  it("shows Mantine button variants by their real names", () => {
    // Mantine puts a button's text in a label span, so look for the label rather than the button end.
    for (const v of ["filled", "light", "outline", "subtle", "transparent", "gradient"]) {
      expect(html).toMatch(new RegExp(`mantine-Button-label[^>]*>${v}</span>`));
    }
  });
});

describe("iconography", () => {
  const html = render(createElement(Iconography));
  it("renders every group and an icon for each entry", () => {
    for (const title of ["Training", "Plans and schedule", "People and coaching", "Race Day", "Devices and sync", "Actions", "Status"]) {
      expect(html).toContain(title);
    }
    expect((html.match(/<svg/g) ?? []).length).toBeGreaterThan(50);
  });
});
