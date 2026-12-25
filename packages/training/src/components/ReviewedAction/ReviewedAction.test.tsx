import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderForTest } from "../../memory/renderForTest";
import { ReviewedAction } from "./ReviewedAction";

describe("ReviewedAction", () => {
  it("shows only its open button until it is pressed, so nothing is explained or confirmed by accident", () => {
    const html = renderForTest(
      createElement(ReviewedAction, {
        openLabel: "Remove from Alex Chen",
        title: 'Remove "Spring" from Alex Chen?',
        body: "Its 3 workouts come out of Alex Chen's week straight away.",
        confirmLabel: "Yes, remove from Alex Chen",
        onConfirm: () => undefined,
      }),
    );
    expect(html).toContain("Remove from Alex Chen");
    expect(html).not.toContain("come out of Alex Chen");
    expect(html).not.toContain("Keep it");
  });
});
