import { describe, expect, it } from "vitest";
import { createMemoryWellbeingPorts } from "./createMemoryWellbeingPorts";
import { buildDemoWellbeing, demoIds } from "./demo";
import type { Injury, InjuryUpdate } from "../model/records";

function first<T>(subscribe: (onData: (value: T) => void, onError: (error: Error) => void) => () => void): Promise<T> {
  return new Promise((resolve, reject) => {
    const stop = subscribe(
      (value) => {
        stop();
        resolve(value);
      },
      reject,
    );
  });
}

const injuriesOf = (ports: ReturnType<typeof createMemoryWellbeingPorts>, athleteId = "athlete-alex") =>
  first<Injury[]>((onData, onError) => ports.injuries.subscribe(athleteId, onData, onError));
const updatesOf = (ports: ReturnType<typeof createMemoryWellbeingPorts>, injuryId: string, athleteId = "athlete-alex") =>
  first<InjuryUpdate[]>((onData, onError) => ports.injuries.subscribeUpdates(athleteId, injuryId, onData, onError));

describe("the demo injuries", () => {
  const seed = buildDemoWellbeing(new Date(2026, 11, 21, 10));

  it("give Alex an open calf that got worse and then better, and a knee that healed", () => {
    const calf = seed.injuries.find((i) => i.id === demoIds.calf)!;
    const knee = seed.injuries.find((i) => i.id === demoIds.knee)!;
    expect(calf).toMatchObject({ status: "open", severity: "managing", trend: "better", athleteId: demoIds.athlete });
    expect(knee).toMatchObject({ status: "healed" });
    expect(seed.updates.filter((u) => u.injuryId === calf.id).map((u) => u.severity)).toEqual(["noticed", "needs-attention", "managing"]);
  });

  it("have a history for every injury, and no injury for Jo", () => {
    for (const injury of seed.injuries) expect(seed.updates.some((u) => u.injuryId === injury.id && u.kind === "reported")).toBe(true);
    expect(seed.injuries.some((i) => i.athleteId === demoIds.secondAthlete)).toBe(false);
  });
});

describe("the memory injury port", () => {
  it("reports an injury with its first update, as the signed-in athlete", async () => {
    const ports = createMemoryWellbeingPorts({}, { athleteId: "ath1" });
    const injury = await ports.injuries.report({ title: " Left calf ", severity: "noticed", startedOn: "2027-01-04", note: "Tight." });
    expect(injury).toMatchObject({ title: "Left calf", athleteId: "ath1", status: "open", severity: "noticed" });
    expect(await injuriesOf(ports, "ath1")).toHaveLength(1);
    expect(await updatesOf(ports, injury.id, "ath1")).toMatchObject([{ kind: "reported", note: "Tight." }]);
  });

  it("adds an update, moves the severity and the trend, and keeps the history in order", async () => {
    const ports = createMemoryWellbeingPorts({}, { athleteId: "ath1" });
    const injury = await ports.injuries.report({ title: "Knee", severity: "noticed", startedOn: "2027-01-04" });
    await ports.injuries.addUpdate(injury.id, { severity: "needs-attention", note: "Worse." });
    await ports.injuries.addUpdate(injury.id, { severity: "managing" });
    const [now] = await injuriesOf(ports, "ath1");
    expect(now).toMatchObject({ severity: "managing", trend: "better", status: "open" });
    expect((await updatesOf(ports, injury.id, "ath1")).map((u) => u.severity)).toEqual(["noticed", "needs-attention", "managing"]);
  });

  it("marks an injury healed, and then takes no more updates", async () => {
    const ports = createMemoryWellbeingPorts({}, { athleteId: "ath1" });
    const injury = await ports.injuries.report({ title: "Knee", severity: "managing", startedOn: "2027-01-04" });
    const healed = await ports.injuries.markHealed(injury.id, { note: "Gone." });
    expect(healed).toMatchObject({ status: "healed" });
    expect(healed.healedAt).toBeGreaterThan(0);
    await expect(ports.injuries.addUpdate(injury.id, { severity: "noticed" })).rejects.toThrow(/healed/);
    expect((await updatesOf(ports, injury.id, "ath1")).at(-1)).toMatchObject({ kind: "healed", note: "Gone." });
  });

  it("refuses an update to an injury that is not there", async () => {
    await expect(createMemoryWellbeingPorts().injuries.addUpdate("nope", { severity: "noticed" })).rejects.toThrow(/not found/);
  });

  it("shows one athlete's injuries to that athlete only", async () => {
    const ports = createMemoryWellbeingPorts(buildDemoWellbeing());
    expect((await injuriesOf(ports, demoIds.athlete)).length).toBe(2);
    expect(await injuriesOf(ports, demoIds.secondAthlete)).toEqual([]);
  });

  it("can be set to fail, so the failure states can be shown", async () => {
    await expect(createMemoryWellbeingPorts({}, { writes: "fail" }).injuries.report({ title: "x", severity: "noticed", startedOn: "2027-01-04" })).rejects.toThrow();
    await expect(injuriesOf(createMemoryWellbeingPorts({}, { reads: "fail" }))).rejects.toThrow();
  });
});

const drinksIn = (ports: ReturnType<typeof createMemoryWellbeingPorts>, from: string, to: string, athleteId = "athlete-alex") =>
  first<Map<string, number>>((onData, onError) => ports.drinks.subscribe(athleteId, from, to, onData, onError));

describe("the drinks port in memory", () => {
  it("reads the days in a range, from the seed, and leaves out the days outside it", async () => {
    const ports = createMemoryWellbeingPorts({ drinks: { "2026-12-01": 2, "2026-12-05": 0, "2026-12-20": 4 } });
    expect([...(await drinksIn(ports, "2026-12-02", "2026-12-20"))]).toEqual([
      ["2026-12-05", 0],
      ["2026-12-20", 4],
    ]);
  });

  it("logs a day, and clears it, and each change reaches a live reader", async () => {
    const ports = createMemoryWellbeingPorts({});
    await ports.drinks.save("2026-12-21", 3);
    expect((await drinksIn(ports, "2026-12-01", "2026-12-31")).get("2026-12-21")).toBe(3);

    await ports.drinks.save("2026-12-21", null);
    expect((await drinksIn(ports, "2026-12-01", "2026-12-31")).has("2026-12-21")).toBe(false);
  });

  it("refuses a count that is not in range, and shows nothing for another athlete", async () => {
    const ports = createMemoryWellbeingPorts({ drinks: { "2026-12-20": 4 } });
    await expect(ports.drinks.save("2026-12-21", 51)).rejects.toThrow();
    expect((await drinksIn(ports, "2026-12-01", "2026-12-31", "someone-else")).size).toBe(0);
  });

  it("keeps weight apart from drinks, with a gap for a day not weighed", async () => {
    const ports = createMemoryWellbeingPorts({ weights: { "2026-12-01": 78.4, "2026-12-20": 77.9 } });
    const weights = await first<Map<string, number>>((onData, onError) => ports.weight.subscribe("athlete-alex", "2026-12-02", "2026-12-31", onData, onError));
    expect([...weights]).toEqual([["2026-12-20", 77.9]]);
    expect((await drinksIn(ports, "2026-12-01", "2026-12-31")).size).toBe(0);
  });

  it("has a few weeks of demo drinks for Alex, and none for Jo", async () => {
    const seed = buildDemoWellbeing(new Date(2026, 11, 21, 10));
    const ports = createMemoryWellbeingPorts(seed, { athleteId: demoIds.athlete });
    expect((await drinksIn(ports, "2026-09-01", "2026-12-21", demoIds.athlete)).size).toBeGreaterThan(40);
    expect((await drinksIn(ports, "2026-09-01", "2026-12-21", demoIds.secondAthlete)).size).toBe(0);
  });
});
