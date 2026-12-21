// Callable and database errors, as plain Errors with a message a view can show.

/** A Cloud Functions "not-found" error, with or without its "functions/" prefix. */
export function isNotFound(error: unknown): boolean {
  const code = (error as { code?: unknown })?.code;
  return typeof code === "string" && code.endsWith("not-found");
}

export function toError(error: unknown): Error {
  if (error instanceof Error) return error;
  return new Error("Something went wrong. Try again.");
}
