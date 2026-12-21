import { formatDuration } from "./format";

/** A clock-style time: "47:10" under an hour, "1:02:44" from one hour. Same output as formatDuration. */
export function formatClock(seconds: number): string {
  return formatDuration(seconds);
}

/**
 * Parse "h:mm:ss", "m:ss" or "mm:ss" into seconds. Returns null for anything else, including empty text.
 * Minutes and seconds must be below 60 when they follow an hour, and seconds must be below 60 always.
 */
export function parseDuration(text: string): number | null {
  const parts = text.trim().split(":");
  if (parts.length !== 2 && parts.length !== 3) return null;
  if (!parts.every((part) => /^\d+$/.test(part))) return null;

  const numbers = parts.map(Number);
  const hours = parts.length === 3 ? (numbers[0] ?? 0) : 0;
  const minutes = parts.length === 3 ? (numbers[1] ?? 0) : (numbers[0] ?? 0);
  const seconds = parts.length === 3 ? (numbers[2] ?? 0) : (numbers[1] ?? 0);

  if (seconds >= 60) return null;
  if (parts.length === 3 && minutes >= 60) return null;
  return hours * 3600 + minutes * 60 + seconds;
}
