import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MilesStillProvider } from "../../Provider";
import { LoadingState } from "./LoadingState";

function render(props: React.ComponentProps<typeof LoadingState>) {
  return renderToStaticMarkup(createElement(MilesStillProvider, null, createElement(LoadingState, props)));
}

describe("LoadingState", () => {
  it("announces 'Loading' as a status by default", () => {
    const html = render({});
    expect(html).toContain('role="status"');
    expect(html).toContain(">Loading</");
  });
  it("shows the given label", () => {
    expect(render({ label: "Loading your plan" })).toContain(">Loading your plan</");
  });
});
