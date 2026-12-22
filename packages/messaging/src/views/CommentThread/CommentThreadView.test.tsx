import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MilesStillProvider } from "@milesstill/core";
import { CommentThreadView } from "./CommentThreadView";
import { StoryHarness } from "../../storybook/StoryHarness";

const html = () =>
  renderToStaticMarkup(
    createElement(MilesStillProvider, {
      children: createElement(StoryHarness, { uid: "athlete-alex", roles: ["athlete"], children: createElement(CommentThreadView, { athleteId: "athlete-alex", logId: "log-1", viewerName: "Alex Chen" }) }),
    }),
  );

describe("CommentThreadView", () => {
  it("offers photos beside the comment field, so a comment can be a picture", () => {
    const out = html();
    expect(out).toContain("Add a comment");
    expect(out).toContain("Add photos");
    expect(out).toContain('aria-label="Photos on this comment"');
  });
});
