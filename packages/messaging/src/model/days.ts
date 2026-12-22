// Day grouping and time labels for a conversation. Pure: no React, no I/O.
// Days are the calendar days in the viewer's time zone, as the message was sent.
import type { Message } from "./records";
import { addDays, dateKeyOf, type DateKey } from "@milesstill/shared";

export type MessageDay = {
  /** The calendar day, YYYY-MM-DD. */
  key: DateKey;
  messages: Message[];
};

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** The calendar day of an epoch-millisecond time, in the viewer's time zone. */
export function dayKeyOf(epochMs: number): DateKey {
  return dateKeyOf(new Date(epochMs));
}

/** Groups messages by day, oldest day first. Messages inside a day stay oldest first. */
export function groupMessagesByDay(messages: readonly Message[]): MessageDay[] {
  const sorted = [...messages].sort((a, b) => a.sentAt - b.sentAt);
  const days: MessageDay[] = [];
  for (const message of sorted) {
    const key = dayKeyOf(message.sentAt);
    const last = days[days.length - 1];
    if (last && last.key === key) last.messages.push(message);
    else days.push({ key, messages: [message] });
  }
  return days;
}

/** A heading for a day: "Today", "Yesterday", or "Mon 14 Dec". English names, so the output is the same in every locale. */
export function dayHeading(key: DateKey, today: DateKey): string {
  if (key === today) return "Today";
  if (key === addDays(today, -1)) return "Yesterday";
  const [year, month, day] = key.split("-").map(Number);
  const weekday = WEEKDAYS[new Date(Date.UTC(year, month - 1, day)).getUTCDay()];
  return `${weekday} ${day} ${MONTHS[month - 1]}`;
}

/** The time of day, 24-hour clock, HH:MM, in the viewer's time zone. */
export function clockTime(epochMs: number): string {
  const date = new Date(epochMs);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/** A timestamp for a comment or message: the time when it is today, otherwise the day and the time. */
export function stampText(epochMs: number, today: DateKey): string {
  const key = dayKeyOf(epochMs);
  const time = clockTime(epochMs);
  return key === today ? time : `${dayHeading(key, today)}, ${time}`;
}

/** An ISO string for a <time dateTime> attribute. */
export function isoTime(epochMs: number): string {
  return new Date(epochMs).toISOString();
}
