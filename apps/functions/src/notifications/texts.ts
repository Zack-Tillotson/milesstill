// The text and link of each in-app notification (OQ-07). Pure. Plain, unfussy sentences with no exclamation marks.
// A link is a route in the app (docs/development/notes/messaging.md). A collapsed notification says "new" and
// names the sender, so an updated notification reads correctly without a count.
import type { NotificationKind } from "@milestill/messaging";
import { logRef } from "@milestill/training/model";
import type { DateKey } from "@milestill/shared";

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

export const NAME_MAX_LENGTH = 100;

/** A display name from a profile or a comment: trimmed, one line, short, and a fallback when it is empty. */
export function displayNameFor(name: unknown, fallback: string): string {
  const clean = typeof name === "string" ? name.replace(/\s+/g, " ").trim().slice(0, NAME_MAX_LENGTH) : "";
  return clean || fallback;
}

export const ATHLETE_HOME_LINK = "/app/";
export const ATHLETE_MESSAGES_LINK = "/app/messages/";
export const coachAthleteLink = (athleteId: string) => `/app/coach/athlete/?a=${athleteId}`;
export const logLink = (date: DateKey, logId: string) => `/app/log/?l=${logRef(date, logId)}`;

/** A message. `toCoach` is true when the coach is the recipient, so the athlete is the sender. */
export function messageNotice(input: { toCoach: boolean; athleteId: string; senderName: string }): NotificationDraft {
  const name = input.senderName;
  return {
    kind: "message",
    link: input.toCoach ? coachAthleteLink(input.athleteId) : ATHLETE_MESSAGES_LINK,
    collapsible: true,
    text: {
      title: `${name} sent you a message`,
      body: input.toCoach ? "Open the conversation to read it." : "Open your messages to read it.",
    },
    collapsedText: {
      title: `New messages from ${name}`,
      body: input.toCoach ? "Open the conversation to read them." : "Open your messages to read them.",
    },
  };
}

/** A comment on a run. The link opens the run for the athlete, and the athlete's page for the coach. */
export function commentNotice(input: { toCoach: boolean; athleteId: string; logId: string; date?: DateKey; authorName: string }): NotificationDraft {
  const name = input.authorName;
  // The athlete's link goes to the run when its date is known. The coach's goes to the athlete's page.
  const toRun = !input.toCoach && input.date !== undefined;
  return {
    kind: "comment",
    link: toRun ? logLink(input.date as DateKey, input.logId) : input.toCoach ? coachAthleteLink(input.athleteId) : ATHLETE_HOME_LINK,
    // Collapsing is keyed by link. A link shared by several runs (the home page, when the date is unknown) must not collapse.
    collapsible: toRun || input.toCoach,
    text: {
      title: `${name} commented on a run`,
      body: input.toCoach ? "Open the athlete's page to read it." : "Open the run to read the comment.",
    },
    collapsedText: {
      title: `New comments from ${name} on a run`,
      body: input.toCoach ? "Open the athlete's page to read them." : "Open the run to read them.",
    },
  };
}

/** A plan assigned to the athlete. */
export function planNotice(input: { coachName: string; planName: string }): NotificationDraft {
  return {
    kind: "plan",
    link: ATHLETE_HOME_LINK,
    collapsible: false,
    text: {
      title: `${input.coachName} assigned a plan`,
      body: `${input.planName} is now in your week view.`,
    },
  };
}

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
