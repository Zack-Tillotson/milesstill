import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MilesStillProvider } from "../../Provider";
import { ErrorState } from "./ErrorState";

function render(props: React.ComponentProps<typeof ErrorState>) {
  return renderToStaticMarkup(createElement(MilesStillProvider, null, createElement(ErrorState, props)));
}

describe("ErrorState", () => {
  it("uses the default title and an alert role", () => {
    const html = render({ message: "Offline" });
    expect(html).toContain("Something went wrong");
    expect(html).toContain('role="alert"');
    expect(html).toContain("Offline");
  });
  it("shows no retry button without onRetry", () => {
    expect(render({ message: "Offline" })).not.toContain("Try again");
  });
  it("shows the retry button with the default label when onRetry is given", () => {
    expect(render({ message: "Offline", onRetry: () => undefined })).toContain("Try again");
  });
  it("uses a custom retry label", () => {
    expect(render({ message: "Offline", onRetry: () => undefined, retryLabel: "Send again" })).toContain("Send again");
  });
});
