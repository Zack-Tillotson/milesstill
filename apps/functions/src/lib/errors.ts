// Errors a callable returns to the browser. The client sees the code and message (firebase-functions
// HttpsError). Messages are short and never include input values, keys, or tokens.
import { HttpsError } from "firebase-functions/https";

export function invalidArgument(message: string): HttpsError {
  return new HttpsError("invalid-argument", message);
}

export function unauthenticated(message = "Sign in to continue."): HttpsError {
  return new HttpsError("unauthenticated", message);
}

export function permissionDenied(message = "Your account cannot do this."): HttpsError {
  return new HttpsError("permission-denied", message);
}

export function notFound(message = "Not found."): HttpsError {
  return new HttpsError("not-found", message);
}

export function failedPrecondition(message: string): HttpsError {
  return new HttpsError("failed-precondition", message);
}

/** The handler is a stub until its real implementation lands. The callable is wired, validated, and checked. */
export function unimplemented(callable: string): HttpsError {
  return new HttpsError("unimplemented", `${callable} is not built yet.`);
}
