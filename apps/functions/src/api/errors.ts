// How the API reports a problem: one JSON shape, `{ error: { code, message } }`, with an HTTP status. Messages are short and
// never echo input, keys or tokens. A plain Error from a handler is a bug, so it is a generic 500 and is logged, not shown.
import { HttpsError } from "firebase-functions/https";

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly headers: Record<string, string> = {},
  ) {
    super(message);
  }
}

const STATUS_OF_CODE: Record<string, number> = {
  "invalid-argument": 400,
  unauthenticated: 401,
  "permission-denied": 403,
  "not-found": 404,
  "already-exists": 409,
  "failed-precondition": 412,
  "resource-exhausted": 429,
  unavailable: 503,
};

export type ApiFailure = { status: number; body: { error: { code: string; message: string } }; headers: Record<string, string> };

export function toFailure(error: unknown): ApiFailure {
  if (error instanceof ApiError) return { status: error.status, body: { error: { code: error.code, message: error.message } }, headers: error.headers };
  if (error instanceof HttpsError) {
    const status = STATUS_OF_CODE[error.code] ?? 500;
    return { status, body: { error: { code: error.code, message: status === 500 ? "Something went wrong." : error.message } }, headers: {} };
  }
  return { status: 500, body: { error: { code: "internal", message: "Something went wrong." } }, headers: {} };
}

/** A rule of the app was broken by a request that was well formed (for example, editing a Garmin session). */
export function ruleBroken(message: string): ApiError {
  return new ApiError(422, "rule-violation", message);
}

/** Runs a pure model function and reports an error it throws on purpose as a rule violation. */
export function underRules<T>(work: () => T): T {
  try {
    return work();
  } catch (error) {
    if (error instanceof ApiError || error instanceof HttpsError) throw error;
    if (error instanceof Error) throw ruleBroken(error.message);
    throw error;
  }
}
