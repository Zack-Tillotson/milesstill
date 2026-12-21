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

export function resourceExhausted(message: string): HttpsError {
  return new HttpsError("resource-exhausted", message);
}

export function unavailable(message: string): HttpsError {
  return new HttpsError("unavailable", message);
}
