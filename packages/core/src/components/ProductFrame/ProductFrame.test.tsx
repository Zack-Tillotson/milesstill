import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { MilesStillProvider } from "../../Provider";
import { ProductFrame } from "./ProductFrame";

const render = (props: Partial<React.ComponentProps<typeof ProductFrame>> = {}) =>
  renderToStaticMarkup(
    <MilesStillProvider>
      <ProductFrame title="Training" {...props}>
        <button type="button">Inside</button>
      </ProductFrame>
    </MilesStillProvider>,
  );

describe("ProductFrame", () => {
  it("shows the title, the badge, the screen and the caption", () => {
    const html = render({ badge: "Sample plan", caption: "A sample." });
    expect(html).toContain("Training");
    expect(html).toContain("Sample plan");
    expect(html).toContain("Inside");
    expect(html).toContain("A sample.");
  });

  it("leaves out the badge and the caption when there are none", () => {
    expect(render()).not.toContain("<figcaption");
  });

  it("is available to screen readers and the keyboard by default", () => {
    const html = render();
    expect(html).not.toContain("aria-hidden");
    expect(html).not.toContain("inert");
  });

  it("hides a decorative frame from screen readers and takes it out of the tab order", () => {
    const html = render({ decorative: true });
    expect(html).toContain('aria-hidden="true"');
    expect(html).toContain("inert");
  });
});
