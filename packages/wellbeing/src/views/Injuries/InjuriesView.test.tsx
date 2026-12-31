import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { InjuriesView, type InjuriesViewProps } from "./InjuriesView";
import { renderForTest } from "../../memory/renderForTest";

const html = (props: InjuriesViewProps = {}) => renderForTest(createElement(InjuriesView, props));

describe("InjuriesView", () => {
  it("is a section named Injuries, which says what to do with it", () => {
    const out = html();
    expect(out).toContain('aria-labelledby="injuries-heading"');
    expect(out).toContain("Injuries");
    expect(out).toContain("Report an injury, and update it as it changes.");
    expect(out).not.toContain("coach");
  });

  it("offers a way to report an injury, and shows the loading state before the list arrives", () => {
    const out = html();
    expect(out).toContain("Report an injury");
    expect(out).toContain("Loading injuries");
  });
});
