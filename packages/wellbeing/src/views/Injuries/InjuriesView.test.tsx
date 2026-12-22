import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { InjuriesView, type InjuriesViewProps } from "./InjuriesView";
import { renderForTest } from "../../memory/renderForTest";

const html = (props: InjuriesViewProps = {}) => renderForTest(createElement(InjuriesView, props));

describe("InjuriesView", () => {
  it("is a section named Injuries, and tells the athlete the coach can see it", () => {
    const out = html();
    expect(out).toContain('aria-labelledby="injuries-heading"');
    expect(out).toContain("Injuries");
    expect(out).toContain("Your coach can see injuries and photos.");
  });

  it("offers a way to report an injury, and shows the loading state before the list arrives", () => {
    const out = html();
    expect(out).toContain("Report an injury");
    expect(out).toContain("Loading injuries");
  });

  it("gives a coach the list with nothing to report", () => {
    const out = html({ readOnly: true, athleteId: "athlete-alex" });
    expect(out).not.toContain("Report an injury");
    expect(out).toContain("What the athlete has reported");
  });
});
