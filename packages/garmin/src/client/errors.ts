// Typed errors for the Garmin client. None of them carries a key, a token, or a response body, so a
// message is safe to log and to show (RISK-007). The import maps them to the connection state:
// GarminAuthError means the key was rejected (needs reconnect). The others are retried, then reported.

export class GarminError extends Error {
  constructor(message: string) {
    super(message);
    this.name = new.target.name;
  }
}

/** 401 or 403: the key or the access token was refused. Do not retry. Ask the athlete to reconnect. */
export class GarminAuthError extends GarminError {
  readonly status: number;
  constructor(status: number, message = `Garmin refused the key or token (HTTP ${status}).`) {
    super(message);
    this.status = status;
  }
}

/** 429: Garmin's unpublished rate limit. `retryAfterMs` is set when Garmin sent a Retry-After header. */
export class GarminRateLimitError extends GarminError {
  readonly status = 429;
  readonly retryAfterMs?: number;
  constructor(retryAfterMs?: number, message = "Garmin is limiting requests (HTTP 429).") {
    super(message);
    if (retryAfterMs !== undefined) this.retryAfterMs = retryAfterMs;
  }
}

/** Any other non-success status. 5xx is retried; 4xx is not. */
export class GarminHttpError extends GarminError {
  readonly status: number;
  constructor(status: number, message = `Garmin answered with HTTP ${status}.`) {
    super(message);
    this.status = status;
  }
}

/** The request never got an answer (offline, DNS, TLS). Retried. */
export class GarminNetworkError extends GarminError {
  constructor(message = "Could not reach Garmin.") {
    super(message);
  }
}

/** Is it worth trying again? Rate limits, server errors, and network failures are. A refused key is not. */
export function isRetryable(error: unknown): boolean {
  if (error instanceof GarminRateLimitError || error instanceof GarminNetworkError) return true;
  if (error instanceof GarminHttpError) return error.status >= 500;
  return false;
}
