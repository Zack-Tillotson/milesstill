import { describe, expect, it } from "vitest";
import { garminConnectAllowed } from "./garminAccess";

describe("garminConnectAllowed", () => {
  it("denies everyone in production when the list is unset", () => {
    expect(garminConnectAllowed("owner", {})).toBe(false);
    expect(garminConnectAllowed("owner", { GARMIN_ALLOWED_UIDS: "" })).toBe(false);
    expect(garminConnectAllowed("owner", { GARMIN_ALLOWED_UIDS: "   " })).toBe(false);
  });

  it("allows everyone in the emulator when the list is unset", () => {
    expect(garminConnectAllowed("anyone", { FUNCTIONS_EMULATOR: "true" })).toBe(true);
    expect(garminConnectAllowed("anyone", { FUNCTIONS_EMULATOR: "false" })).toBe(false);
  });

  it("allows only the listed uids when the list is set, comma separated", () => {
    const env = { GARMIN_ALLOWED_UIDS: "owner-uid, second-uid ,,", FUNCTIONS_EMULATOR: undefined };
    expect(garminConnectAllowed("owner-uid", env)).toBe(true);
    expect(garminConnectAllowed("second-uid", env)).toBe(true);
    expect(garminConnectAllowed("someone-else", env)).toBe(false);
    expect(garminConnectAllowed("", env)).toBe(false);
  });

  it("applies the list in the emulator too", () => {
    expect(garminConnectAllowed("someone-else", { GARMIN_ALLOWED_UIDS: "owner-uid", FUNCTIONS_EMULATOR: "true" })).toBe(false);
  });
});
