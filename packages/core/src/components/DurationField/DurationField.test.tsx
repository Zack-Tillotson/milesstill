import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MilesStillProvider } from "../../Provider";
import { DurationField } from "./DurationField";

function render(props: React.ComponentProps<typeof DurationField>) {
  return renderToStaticMarkup(createElement(MilesStillProvider, null, createElement(DurationField, props)));
}

describe("DurationField", () => {
  it("shows the stored seconds as a clock time", () => {
    const html = render({ label: "Time", value: 2830, onChange: () => undefined });
    expect(html).toContain('value="47:10"');
    expect(html).toContain('placeholder="h:mm:ss"');
  });
  it("shows an empty input for null", () => {
    expect(render({ label: "Time", value: null, onChange: () => undefined })).not.toMatch(/value="\d/);
  });
  it("shows the caller's error", () => {
    expect(render({ label: "Time", value: null, error: "Enter the time", onChange: () => undefined })).toContain(
      "Enter the time",
    );
  });
});
