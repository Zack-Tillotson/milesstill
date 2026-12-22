// Text that people type into a message or a comment. Pure: no React, no I/O.
import { ATTACHMENT_LIMITS, type Attachment } from "@milesstill/media/model";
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

/**
 * A comment is text, photos, or both. The text may be empty when there is a photo, and a comment with neither is empty.
 * Returns the trimmed text, which is "" for a comment that is only photos.
 */
export function checkComment(input: string, attachments: readonly Attachment[] = [], max = COMMENT_MAX_LENGTH): TextCheck {
  const text = normaliseText(input);
  if (text.length > max) return { ok: false, reason: "too-long" };
  if (attachments.length > ATTACHMENT_LIMITS.maxPerItem) return { ok: false, reason: "too-long" };
  if (text.length === 0 && attachments.length === 0) return { ok: false, reason: "empty" };
  return { ok: true, text };
}

/** How many characters are left before the limit. Negative when over it. */
export function charactersLeft(input: string, max: number): number {
  return max - normaliseText(input).length;
}
