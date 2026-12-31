import { describe, expect, it } from "vitest";
import { isNotificationKind, isUnread } from "./records";

describe("notifications", () => {
  it("recognizes the notification kinds", () => {
    expect(isNotificationKind("import")).toBe(true);
    expect(isNotificationKind("plan")).toBe(false);
    expect(isNotificationKind("message")).toBe(false);
    expect(isNotificationKind("email")).toBe(false);
  });

  it("is unread until readAt is set", () => {
    expect(isUnread({})).toBe(true);
    expect(isUnread({ readAt: 1 })).toBe(false);
  });
});
