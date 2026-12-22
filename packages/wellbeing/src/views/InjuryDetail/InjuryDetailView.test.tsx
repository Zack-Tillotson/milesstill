import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { InjuryDetailView, type InjuryDetailViewProps } from "./InjuryDetailView";
import { renderForTest } from "../../memory/renderForTest";

const html = (props: Partial<InjuryDetailViewProps> = {}) => renderForTest(createElement(InjuryDetailView, { injuryId: "injury-calf", ...props }));

describe("InjuryDetailView", () => {
  it("shows the loading state on the first paint, before the injury and its history arrive", () => {
    expect(html()).toContain("Loading the injury");
  });
});
