import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MilesStillProvider } from "../../Provider";
import { CopyLinkField } from "./CopyLinkField";

function render(props: React.ComponentProps<typeof CopyLinkField>) {
  return renderToStaticMarkup(createElement(MilesStillProvider, null, createElement(CopyLinkField, props)));
}

describe("CopyLinkField", () => {
  it("renders a read-only input with the label and value", () => {
    const html = render({ label: "Share link", value: "https://example.test/r/1" });
    expect(html).toContain("Share link");
    expect(html).toContain('value="https://example.test/r/1"');
    expect(html).toContain("readOnly");
    expect(html).toMatch(/mantine-Button-label[^>]*>Copy<\/span>/);
  });
});
