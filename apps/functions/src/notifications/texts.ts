// The text and link of each in-app notification (OQ-07). Pure. Plain, unfussy sentences with no exclamation marks.
// A link is a route in the app (docs/development/notes/messaging.md). A collapsed notification says "new" and
// names the sender, so an updated notification reads correctly without a count.
import type { NotificationKind } from "@milesstill/messaging";
import { logRef } from "@milesstill/training/model";
import type { DateKey } from "@milesstill/shared";

export type NotificationText = { title: string; body?: string };

export type NotificationDraft = {
  kind: NotificationKind;
  link: string;
  text: NotificationText;
  /** The text used when this notification updates an earlier one instead of adding another. */
  collapsedText?: NotificationText;
  /** Collapse notifications of this kind with the same link within the collapse window (see write.ts). */
  collapsible: boolean;
};

export const ATHLETE_HOME_LINK = "/app/";
export const logLink = (date: DateKey, logId: string) => `/app/log/?l=${logRef(date, logId)}`;

/** Runs added by a Garmin import. One run links to it; several link to the week view. */
export function importNotice(input: { count: number; date?: DateKey; logId?: string }): NotificationDraft {
  const single = input.count === 1 && input.date !== undefined && input.logId !== undefined;
  return {
    kind: "import",
    link: single ? logLink(input.date as DateKey, input.logId as string) : ATHLETE_HOME_LINK,
    collapsible: false,
    text: single
      ? { title: "One run was imported from Garmin", body: "Open it to check the figures." }
      : { title: `${input.count} runs were imported from Garmin`, body: "Open your week view to check them." },
  };
}
