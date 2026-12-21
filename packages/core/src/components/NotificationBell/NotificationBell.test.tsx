import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MilesStillProvider } from "../../Provider";
import { NotificationBell } from "./NotificationBell";

// The menu is closed in static markup, so these check the bell: its name and its count badge.
function render(props: Partial<React.ComponentProps<typeof NotificationBell>> = {}) {
  return renderToStaticMarkup(
    createElement(
      MilesStillProvider,
      null,
      createElement(NotificationBell, { count: 0, items: [], label: "Notifications", ...props }),
    ),
  );
}

describe("NotificationBell", () => {
  it("hides the count badge at zero", () => {
    const html = render({ count: 0 });
    expect(html).toContain('aria-label="Notifications"');
    expect(html).not.toContain("unread");
    expect(html).not.toContain("mantine-Badge-root");
  });
  it("shows the count and says how many are unread", () => {
    const html = render({ count: 3 });
    expect(html).toContain('aria-label="Notifications, 3 unread"');
    expect(html).toContain(">3</span>");
  });
  it("caps the badge at 99+", () => {
    expect(render({ count: 99 })).toContain(">99</span>");
    expect(render({ count: 100 })).toContain(">99+</span>");
  });
});
