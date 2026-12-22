import { describe, expect, it } from "vitest";
import {
  COMMENT_MAX_LENGTH,
  isConversationParticipant,
  isNotificationKind,
  isUnread,
  isValidCommentText,
  isValidMessageText,
  MESSAGE_MAX_LENGTH,
} from "./records";

describe("isValidMessageText", () => {
  it("accepts text up to the limit", () => {
    expect(isValidMessageText("Easy week, see you Monday")).toBe(true);
    expect(isValidMessageText("x".repeat(MESSAGE_MAX_LENGTH))).toBe(true);
  });

  it("rejects empty, blank, too long, and non-string values", () => {
    expect(isValidMessageText("")).toBe(false);
    expect(isValidMessageText("   ")).toBe(false);
    expect(isValidMessageText("x".repeat(MESSAGE_MAX_LENGTH + 1))).toBe(false);
    expect(isValidMessageText(42)).toBe(false);
  });
});

describe("isValidCommentText", () => {
  it("uses the comment limit", () => {
    expect(isValidCommentText("x".repeat(COMMENT_MAX_LENGTH))).toBe(true);
    expect(isValidCommentText("x".repeat(COMMENT_MAX_LENGTH + 1))).toBe(false);
    expect(isValidCommentText(" \n ")).toBe(false);
  });
});

describe("isConversationParticipant", () => {
  const meta = { athleteId: "ath1", coachId: "coach1" };

  it("admits the athlete and their coach only", () => {
    expect(isConversationParticipant(meta, "ath1")).toBe(true);
    expect(isConversationParticipant(meta, "coach1")).toBe(true);
    expect(isConversationParticipant(meta, "coach2")).toBe(false);
    expect(isConversationParticipant(meta, "")).toBe(false);
  });
});

describe("notifications", () => {
  it("recognizes the four kinds", () => {
    expect(["message", "comment", "plan", "import"].every(isNotificationKind)).toBe(true);
    expect(isNotificationKind("email")).toBe(false);
  });

  it("is unread until readAt is set", () => {
    expect(isUnread({})).toBe(true);
    expect(isUnread({ readAt: 1 })).toBe(false);
  });
});
