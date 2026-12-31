import { describe, expect, it } from "vitest";
import { EMULATOR_CONFIG, EMULATOR_PORTS, emulatorsRequested } from "./emulators";

describe("emulatorsRequested", () => {
  it("is on only for the value 1 outside a production build", () => {
    expect(emulatorsRequested({ nodeEnv: "development", flag: "1" })).toBe(true);
    expect(emulatorsRequested({ nodeEnv: undefined, flag: " 1 " })).toBe(true);
  });

  it("is off when the switch is missing, empty or anything else", () => {
    expect(emulatorsRequested({ nodeEnv: "development", flag: undefined })).toBe(false);
    expect(emulatorsRequested({ nodeEnv: "development", flag: "" })).toBe(false);
    expect(emulatorsRequested({ nodeEnv: "development", flag: "true" })).toBe(false);
  });

  it("is never on in a production build, whatever the switch says", () => {
    expect(emulatorsRequested({ nodeEnv: "production", flag: "1" })).toBe(false);
  });
});

describe("the emulator config", () => {
  it("names a demo project, so the emulators cannot reach the real one", () => {
    expect(EMULATOR_CONFIG.projectId.startsWith("demo-")).toBe(true);
    expect(EMULATOR_CONFIG.databaseURL).toContain(EMULATOR_CONFIG.projectId);
  });

  it("uses the ports in firebase.json", () => {
    expect(EMULATOR_PORTS).toEqual({ auth: 9099, database: 9100, storage: 9199, functions: 5101 });
  });
});
