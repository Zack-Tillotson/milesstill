import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MilesStillProvider } from "../../Provider";
import { ConfirmButton } from "./ConfirmButton";

// The two-press behaviour is in the event handlers, which static markup does not run. These check the first state.
function render(props: React.ComponentProps<typeof ConfirmButton>) {
  return renderToStaticMarkup(createElement(MilesStillProvider, null, createElement(ConfirmButton, props)));
}

describe("ConfirmButton", () => {
  it("shows the label before the first press", () => {
    const html = render({ label: "Delete run", onConfirm: () => undefined });
    expect(html).toContain("Delete run");
    expect(html).not.toContain("Confirm<");
  });
  it("uses the error colour by default", () => {
    expect(render({ label: "Delete", onConfirm: () => undefined })).toContain("--button-bg:var(--mantine-color-error-filled)");
  });
});
