import { describe, expect, it, vi } from "vitest";
import { createMemoryGarminPorts } from "./memoryGarmin";
import { demoGarmin, DEMO_NOW } from "./demo";
import type { GarminStatus } from "../model/records";

describe("createMemoryGarminPorts", () => {
  it("reports no record for an athlete who has not connected", () => {
    const seen: Array<GarminStatus | null> = [];
    createMemoryGarminPorts().status.subscribeStatus("athlete-alex", (s) => seen.push(s));
    expect(seen).toEqual([null]);
  });

  it("connects, tells subscribers, and never keeps the key", async () => {
    const ports = createMemoryGarminPorts();
    const seen: Array<GarminStatus | null> = [];
    ports.status.subscribeStatus("athlete-alex", (s) => seen.push(s));

    const status = await ports.connection.connect("  my-key  ");
    expect(status).toMatchObject({ athleteId: "athlete-alex", state: "connected" });
    expect(seen.at(-1)?.state).toBe("connected");
    expect(JSON.stringify(seen) + JSON.stringify(status)).not.toContain("my-key");
  });

  it("refuses an empty key", async () => {
    await expect(createMemoryGarminPorts().connection.connect("   ")).rejects.toThrow(/Enter your Personal API key/);
  });

  it("rejects connect with the seeded message, as a refused key would", async () => {
    await expect(createMemoryGarminPorts({ connectError: "Refused" }).connection.connect("k")).rejects.toThrow("Refused");
  });

  it("disconnects, keeping the last import time", async () => {
    const ports = createMemoryGarminPorts(demoGarmin);
    const status = await ports.connection.disconnect();
    expect(status).toMatchObject({ state: "disconnected", lastImportAt: demoGarmin.status?.lastImportAt });
    expect(status.keyExpiresAt).toBeUndefined();
  });

  it("gives each subscriber only its own athlete's record", () => {
    const ports = createMemoryGarminPorts(demoGarmin);
    const other = vi.fn();
    ports.status.subscribeStatus("jo-park", other);
    expect(other).toHaveBeenCalledWith(null);
  });

  it("sends an error to a subscriber when the seed says the read fails", () => {
    const onError = vi.fn();
    const onStatus = vi.fn();
    createMemoryGarminPorts({ statusError: "denied" }).status.subscribeStatus("athlete-alex", onStatus, onError);
    expect(onError).toHaveBeenCalledWith(expect.objectContaining({ message: "denied" }));
    expect(onStatus).not.toHaveBeenCalled();
  });

  it("stops telling a subscriber after it unsubscribes", async () => {
    const ports = createMemoryGarminPorts();
    const onStatus = vi.fn();
    const stop = ports.status.subscribeStatus("athlete-alex", onStatus);
    stop();
    await ports.connection.connect("k");
    expect(onStatus).toHaveBeenCalledTimes(1);
  });

  it("demo data is a connected athlete with a recent import", () => {
    expect(demoGarmin.status?.state).toBe("connected");
    expect(demoGarmin.status?.lastImportAt).toBeLessThan(DEMO_NOW);
  });
});
