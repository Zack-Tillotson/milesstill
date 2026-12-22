// Calendar and clock text for Race Day. Written by hand so the output does not depend on the runner's locale.
import type { DateKey } from "@milesstill/shared";

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

const pad = (n: number) => String(n).padStart(2, "0");

function partsOf(key: DateKey): { year: number; month: number; day: number } {
  const [year, month, day] = key.split("-").map(Number);
  return { year, month, day };
}

/** The UTC calendar date a timestamp falls on, as a date key. Deactivation times sit at the start of a UTC day. */
export function dateKeyOfTimestamp(ms: number): DateKey {
  return new Date(ms).toISOString().slice(0, 10);
}

/** "27 October 2027" */
export function formatDateKey(key: DateKey): string {
  const { year, month, day } = partsOf(key);
  return `${day} ${MONTHS[month - 1]} ${year}`;
}

/** "Wednesday 27 October 2027" */
export function formatWeekdayDateKey(key: DateKey): string {
  const { year, month, day } = partsOf(key);
  const weekday = WEEKDAYS[new Date(Date.UTC(year, month - 1, day)).getUTCDay()];
  return `${weekday} ${formatDateKey(key)}`;
}

/** "26 September 2027, 10:42", in the runner's own time zone. Check-ins are local times. */
export function formatLocalDateTime(ms: number): string {
  const date = new Date(ms);
  return `${date.getDate()} ${MONTHS[date.getMonth()]} ${date.getFullYear()}, ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/** The value a `datetime-local` input takes for a timestamp: "2027-09-26T10:42", in the runner's time zone. */
export function toDateTimeLocalValue(ms: number): string {
  const date = new Date(ms);
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}
