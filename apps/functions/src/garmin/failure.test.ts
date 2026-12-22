import { describe, expect, it } from "vitest";
import { GarminAuthError, GarminHttpError, GarminNetworkError, GarminRateLimitError } from "@milesstill/garmin/client";
import { AUTH_FAILURE_REASON, KEY_FAILURE_REASON, NETWORK_FAILURE_REASON, OTHER_FAILURE_REASON, StoredKeyError, failureKindOf } from "./failure";
import { FAILURE_REASON_MAX_LENGTH, safeFailureReason } from "@milesstill/garmin/model/records";

const KEY = "garmin-personal-key-SECRET-123";

describe("failureKindOf", () => {
  it("a refused key needs a reconnect, with a fixed reason", () => {
    expect(failureKindOf(new GarminAuthError(401))).toEqual({ action: "needs-reconnect", reason: AUTH_FAILURE_REASON });
  });

  it("a stored key that will not open needs a reconnect too", () => {
    expect(failureKindOf(new StoredKeyError())).toEqual({ action: "needs-reconnect", reason: KEY_FAILURE_REASON });
  });

  it("a rate limit records nothing", () => {
    expect(failureKindOf(new GarminRateLimitError(5000))).toEqual({ action: "rate-limited" });
  });

  it("a network failure is recorded, and the connection stays connected", () => {
    expect(failureKindOf(new GarminNetworkError())).toEqual({ action: "record", reason: NETWORK_FAILURE_REASON, logCode: "network" });
  });

  it("an HTTP status is named by its number only", () => {
    const failure = failureKindOf(new GarminHttpError(503, `body says ${KEY}`));
    expect(failure).toEqual({ action: "record", reason: "Garmin answered with HTTP 503. The import will try again in an hour.", logCode: "http-503" });
    expect(JSON.stringify(failure)).not.toContain(KEY);
  });

  it("any other error gets the generic reason, and only its class name is logged", () => {
    const failure = failureKindOf(new TypeError(`leaked ${KEY}`));
    expect(failure).toEqual({ action: "record", reason: OTHER_FAILURE_REASON, logCode: "TypeError" });
    expect(JSON.stringify(failure)).not.toContain(KEY);
  });

  it("every reason is one short line", () => {
    for (const reason of [AUTH_FAILURE_REASON, KEY_FAILURE_REASON, NETWORK_FAILURE_REASON, OTHER_FAILURE_REASON]) {
      expect(safeFailureReason(reason)).toBe(reason);
      expect(reason.length).toBeLessThanOrEqual(FAILURE_REASON_MAX_LENGTH);
    }
  });
});
