// The follower's comment form: validation and the words shown for each failure (PRD FR-011, OQ-23).
import { MAX_AUTHOR_NAME_LENGTH, MAX_RACE_COMMENT_LENGTH } from "./records";
import type { RaceFollowerErrorCode } from "./errors";

export const RACE_NO_LONGER_AVAILABLE = "This race page is no longer available";

/** How often the follower page reloads while it is visible. */
export const FOLLOWER_REFRESH_MS = 30_000;

export type CommentDraft = { authorName: string; text: string };
export type CommentErrors = Partial<Record<keyof CommentDraft, string>>;
export type CommentCheck = { ok: true; value: CommentDraft } | { ok: false; errors: CommentErrors };

/** Trims both fields, then checks each length. The server checks the same limits (isValidRaceComment). */
export function validateCommentDraft(draft: CommentDraft): CommentCheck {
  const authorName = draft.authorName.trim();
  const text = draft.text.trim();
  const errors: CommentErrors = {};
  if (authorName.length === 0) errors.authorName = "Enter your name.";
  else if (authorName.length > MAX_AUTHOR_NAME_LENGTH) errors.authorName = `Use ${MAX_AUTHOR_NAME_LENGTH} characters or fewer.`;
  if (text.length === 0) errors.text = "Write a comment before posting.";
  else if (text.length > MAX_RACE_COMMENT_LENGTH) errors.text = `Use ${MAX_RACE_COMMENT_LENGTH} characters or fewer. Yours has ${text.length}.`;
  return Object.keys(errors).length > 0 ? { ok: false, errors } : { ok: true, value: { authorName, text } };
}

/** What a follower is told when a comment does not post. */
export function followerErrorMessage(code: RaceFollowerErrorCode): string {
  switch (code) {
    case "not-found":
      return RACE_NO_LONGER_AVAILABLE;
    case "rate-limited":
      return "There have been a lot of comments in a short time. Try again in a few minutes.";
    case "comments-off":
      return "Comments are off for this race.";
    case "invalid":
      return "Check your name and comment, then try again.";
    default:
      return "Your comment did not post. Check your connection and try again.";
  }
}
