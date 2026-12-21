// Limits on what a person may type into the identity forms. The server re-checks the reason and note.
export const REASON_MIN = 1;
export const REASON_MAX = 1000;
export const NOTE_MAX = 500;

/** The reason for a coach application, trimmed. Returns a message for the person, or null when it is valid. */
export function validateReason(reason: string): string | null {
  const length = reason.trim().length;
  if (length < REASON_MIN) return "Tell us why you want to coach.";
  if (length > REASON_MAX) return `Keep your reason to ${REASON_MAX.toLocaleString("en-GB")} characters or fewer.`;
  return null;
}

/** An admin's note on a decision. Optional, so an empty note is valid. */
export function validateNote(note: string): string | null {
  if (note.trim().length > NOTE_MAX) return `Keep the note to ${NOTE_MAX} characters or fewer.`;
  return null;
}
