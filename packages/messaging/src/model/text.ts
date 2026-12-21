// Text that people type into a message or a comment. Pure: no React, no I/O.
import { COMMENT_MAX_LENGTH, MESSAGE_MAX_LENGTH } from "./records";

export type TextCheck =
  | { ok: true; text: string }
  | { ok: false; reason: "empty" | "too-long" };

/** The text as it is stored: trimmed at both ends. The limits count this form. */
export function normaliseText(input: string): string {
  return input.trim();
}

/** Checks text against a limit. Returns the trimmed text when it is acceptable (the same rule as the records). */
export function checkText(input: string, max: number): TextCheck {
  const text = normaliseText(input);
  if (text.length === 0) return { ok: false, reason: "empty" };
  if (text.length > max) return { ok: false, reason: "too-long" };
  return { ok: true, text };
}

export function checkMessageText(input: string, max = MESSAGE_MAX_LENGTH): TextCheck {
  return checkText(input, max);
}

export function checkCommentText(input: string, max = COMMENT_MAX_LENGTH): TextCheck {
  return checkText(input, max);
}

/** How many characters are left before the limit. Negative when over it. */
export function charactersLeft(input: string, max: number): number {
  return max - normaliseText(input).length;
}
