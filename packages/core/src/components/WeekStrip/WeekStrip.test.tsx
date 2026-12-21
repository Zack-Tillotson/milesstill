import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MilesStillProvider } from "../../Provider";
import { WeekStrip, type WeekDay } from "./WeekStrip";

const days: WeekDay[] = [
  { date: "2026-12-19", label: "Sat", status: "missed" },
  { date: "2026-12-20", label: "Sun", status: "today" },
];

function render(props: React.ComponentProps<typeof WeekStrip>) {
  return renderToStaticMarkup(createElement(MilesStillProvider, null, createElement(WeekStrip, props)));
}

describe("WeekStrip", () => {
  it("shows each day's weekday, day of the month and status word", () => {
    const html = render({ days });
    expect(html).toContain("Sat");
    expect(html).toContain(">19</");
    expect(html).toContain("Missed");
    expect(html).toContain("Today");
  });
  it("marks the selected day with aria-current", () => {
    const html = render({ days, selected: "2026-12-20" });
    expect(html.match(/aria-current="date"/g)).toHaveLength(1);
    // The marked cell is the Sunday cell: its own content follows the attribute.
    const at = html.indexOf('aria-current="date"');
    expect(html.slice(at, at + 400)).toContain(">Sun<");
  });
  it("renders static cells without buttons when onSelect is not given", () => {
    expect(render({ days })).not.toContain("<button");
  });
  it("renders buttons when onSelect is given", () => {
    expect(render({ days, onSelect: () => undefined }).match(/<button/g)).toHaveLength(2);
  });
});
