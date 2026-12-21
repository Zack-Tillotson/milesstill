import { describe, expect, it } from "vitest";
import { followerErrorMessage, RACE_NO_LONGER_AVAILABLE, validateCommentDraft } from "./followerForm";
import { MAX_AUTHOR_NAME_LENGTH, MAX_RACE_COMMENT_LENGTH } from "./records";

describe("validateCommentDraft", () => {
  it("accepts a name and a comment, and trims both", () => {
    expect(validateCommentDraft({ authorName: "  Sam  ", text: "  Go Alex  " })).toEqual({
      ok: true,
      value: { authorName: "Sam", text: "Go Alex" },
    });
  });

  it("asks for a name", () => {
    const result = validateCommentDraft({ authorName: "   ", text: "Go" });
    expect(result).toEqual({ ok: false, errors: { authorName: "Enter your name." } });
  });

  it("asks for a comment", () => {
    const result = validateCommentDraft({ authorName: "Sam", text: "" });
    expect(result).toEqual({ ok: false, errors: { text: "Write a comment before posting." } });
  });

  it("accepts a name of exactly 60 characters and rejects 61", () => {
    expect(validateCommentDraft({ authorName: "n".repeat(MAX_AUTHOR_NAME_LENGTH), text: "hi" }).ok).toBe(true);
    const result = validateCommentDraft({ authorName: "n".repeat(MAX_AUTHOR_NAME_LENGTH + 1), text: "hi" });
    expect(result).toEqual({ ok: false, errors: { authorName: "Use 60 characters or fewer." } });
  });

  it("accepts 1000 characters and rejects 1001, saying how many were written", () => {
    expect(validateCommentDraft({ authorName: "Sam", text: "x".repeat(MAX_RACE_COMMENT_LENGTH) }).ok).toBe(true);
    const result = validateCommentDraft({ authorName: "Sam", text: "x".repeat(MAX_RACE_COMMENT_LENGTH + 1) });
    expect(result).toEqual({ ok: false, errors: { text: "Use 1000 characters or fewer. Yours has 1001." } });
  });

  it("counts the trimmed text, so padding does not push a comment over the limit", () => {
    expect(validateCommentDraft({ authorName: "Sam", text: `  ${"x".repeat(MAX_RACE_COMMENT_LENGTH)}  ` }).ok).toBe(true);
  });

  it("reports both problems together", () => {
    const result = validateCommentDraft({ authorName: "", text: "" });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(Object.keys(result.errors).sort()).toEqual(["authorName", "text"]);
  });
});

describe("followerErrorMessage", () => {
  it("gives the same words for a race that is gone, as the page does", () => {
    expect(followerErrorMessage("not-found")).toBe(RACE_NO_LONGER_AVAILABLE);
    expect(RACE_NO_LONGER_AVAILABLE).toBe("This race page is no longer available");
  });

  it("explains a rate limit without blaming the follower", () => {
    expect(followerErrorMessage("rate-limited")).toBe(
      "There have been a lot of comments in a short time. Try again in a few minutes.",
    );
  });

  it("says when comments are off, and gives a general message otherwise", () => {
    expect(followerErrorMessage("comments-off")).toBe("Comments are off for this race.");
    expect(followerErrorMessage("unavailable")).toMatch(/did not post/);
  });
});
