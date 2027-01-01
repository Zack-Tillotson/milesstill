import { describe, expect, it } from "vitest";
import { attachmentPath, type Attachment } from "@milesstill/media/model";
import type { Injury, InjuryUpdate } from "@milesstill/wellbeing";
import { wellbeingPortsOver } from "./index";
import { toDrinks, toInjuries, toInjury, toUpdates, toWeights } from "./mapping";
import type { WellbeingStore } from "./store";

/** A store over a plain object, applying multi-path writes the way the database does: a null removes the path. */
function fakeStore(initial: Record<string, unknown> = {}) {
  const root: Record<string, unknown> = JSON.parse(JSON.stringify(initial));
  const listeners = new Set<() => void>();
  const writes: Record<string, unknown>[] = [];
  let counter = 0;

  const read = (path: string): unknown => path.split("/").reduce<unknown>((node, key) => (node && typeof node === "object" ? (node as Record<string, unknown>)[key] : undefined), root);
  const set = (path: string, value: unknown) => {
    const keys = path.split("/");
    let node = root;
    for (const key of keys.slice(0, -1)) node = (node[key] ??= {}) as Record<string, unknown>;
    if (value === null) delete node[keys.at(-1)!];
    else node[keys.at(-1)!] = value;
  };

  const store: WellbeingStore = {
    newKey: (path) => `${path.split("/").at(-1)}-k${++counter}`,
    read: async (path) => read(path),
    watch(path, deliver) {
      const send = () => deliver(read(path) ?? null);
      listeners.add(send);
      send();
      return () => listeners.delete(send);
    },
    watchRange(path, from, to, deliver) {
      const send = () => {
        const children = (read(path) ?? {}) as Record<string, unknown>;
        deliver(Object.fromEntries(Object.entries(children).filter(([key]) => key >= from && key <= to)));
      };
      listeners.add(send);
      send();
      return () => listeners.delete(send);
    },
    async write(values) {
      writes.push(values);
      for (const [path, value] of Object.entries(values)) set(path, value === null ? null : JSON.parse(JSON.stringify(value)));
      listeners.forEach((send) => send());
    },
  };
  return { store, writes, root, read };
}

const photo = (id: string): Attachment => ({ id, path: attachmentPath("ath1", id), contentType: "image/jpeg", bytes: 1000, width: 800, height: 600 });
const NOW = 1_700_000_000_000;

describe("the injuries port over the database", () => {
  it("reports an injury and its first entry in one write, without the ids in the records", async () => {
    const { store, writes, root } = fakeStore();
    const port = wellbeingPortsOver(store, "ath1", () => NOW).injuries;
    const injury = await port.report({ title: " Left calf ", severity: "noticed", startedOn: "2026-12-18", note: "Tight.", attachments: [photo("p1")] });

    expect(writes).toHaveLength(1);
    expect(Object.keys(writes[0]).sort()).toEqual([`injuries/ath1/${injury.id}`, `injuryUpdates/ath1/${injury.id}/${Object.keys((root.injuryUpdates as any).ath1[injury.id])[0]}`].sort());
    const stored = (root.injuries as any).ath1[injury.id];
    expect(stored).toEqual({ title: "Left calf", severity: "noticed", status: "open", startedOn: "2026-12-18", createdAt: NOW, updatedAt: NOW });
    const entry = Object.values((root.injuryUpdates as any).ath1[injury.id])[0] as Record<string, unknown>;
    expect(entry).toEqual({ kind: "reported", severity: "noticed", note: "Tight.", createdAt: NOW, attachments: { "0": photo("p1") } });
  });

  it("adds an update by writing only the injury's severity, trend and time, and the new entry", async () => {
    const { store, writes } = fakeStore();
    const port = wellbeingPortsOver(store, "ath1", () => NOW).injuries;
    const injury = await port.report({ title: "Knee", severity: "noticed", startedOn: "2026-12-18" });
    await port.addUpdate(injury.id, { severity: "needs-attention", note: "Worse." });

    const keys = Object.keys(writes[1]);
    expect(keys).toContain(`injuries/ath1/${injury.id}/severity`);
    expect(keys).toContain(`injuries/ath1/${injury.id}/trend`);
    expect(keys).toContain(`injuries/ath1/${injury.id}/updatedAt`);
    expect(keys.filter((k) => k.startsWith("injuryUpdates/"))).toHaveLength(1);
    expect(keys.some((k) => k.endsWith("/title") || k.endsWith("/startedOn") || k.endsWith("/createdAt"))).toBe(false);
    expect(writes[1][`injuries/ath1/${injury.id}/trend`]).toBe("worse");
  });

  it("heals an injury by writing its status and when, and a last entry", async () => {
    const { store, writes } = fakeStore();
    const port = wellbeingPortsOver(store, "ath1", () => NOW).injuries;
    const injury = await port.report({ title: "Knee", severity: "managing", startedOn: "2026-12-18" });
    await port.markHealed(injury.id, { note: "Gone." });
    expect(writes[1][`injuries/ath1/${injury.id}/status`]).toBe("healed");
    expect(writes[1][`injuries/ath1/${injury.id}/healedAt`]).toBe(NOW);
    const entry = Object.entries(writes[1]).find(([k]) => k.startsWith("injuryUpdates/"))![1] as Record<string, unknown>;
    expect(entry).toMatchObject({ kind: "healed", severity: "managing", note: "Gone." });
  });

  it("refuses to update an injury that is not there, or one that has healed", async () => {
    const { store } = fakeStore();
    const port = wellbeingPortsOver(store, "ath1", () => NOW).injuries;
    await expect(port.addUpdate("nope", { severity: "noticed" })).rejects.toThrow(/not found/);
    const injury = await port.report({ title: "Knee", severity: "managing", startedOn: "2026-12-18" });
    await port.markHealed(injury.id, {});
    await expect(port.addUpdate(injury.id, { severity: "noticed" })).rejects.toThrow(/healed/);
  });

  it("reads back what it wrote, as records with their ids and the athlete", async () => {
    const { store } = fakeStore();
    const port = wellbeingPortsOver(store, "ath1", () => NOW).injuries;
    const injury = await port.report({ title: "Knee", severity: "managing", startedOn: "2026-12-18", attachments: [photo("p1")] });
    await port.addUpdate(injury.id, { severity: "noticed" });

    const injuries = await new Promise<Injury[]>((resolve) => port.subscribe("ath1", resolve));
    expect(injuries).toEqual([{ ...injury, severity: "noticed", trend: "better", updatedAt: NOW }]);
    const updates = await new Promise<InjuryUpdate[]>((resolve) => port.subscribeUpdates("ath1", injury.id, resolve));
    expect(updates.map((u) => u.kind)).toEqual(["reported", "update"]);
    expect(updates[0].attachments).toEqual([photo("p1")]);
  });
});

describe("reading injuries from the database", () => {
  const good = { title: "Knee", severity: "managing", status: "open", startedOn: "2026-12-18", createdAt: 1, updatedAt: 2 };

  it("reads a valid record, with the athlete and id from where it is stored", () => {
    expect(toInjury("ath1", "i1", good)).toEqual({ id: "i1", athleteId: "ath1", ...good });
  });

  it("leaves out a record with a bad severity, status, date or title, and anything that is not an object", () => {
    for (const bad of [{ severity: "bad" }, { status: "gone" }, { startedOn: "x" }, { title: "" }, { title: "x".repeat(81) }, { createdAt: "now" }]) {
      expect(toInjury("ath1", "i1", { ...good, ...bad }), JSON.stringify(bad)).toBeNull();
    }
    expect(toInjury("ath1", "i1", "text")).toBeNull();
    expect(toInjuries("ath1", { ok: good, broken: { title: 5 } }).map((i) => i.id)).toEqual(["ok"]);
    expect(toInjuries("ath1", null)).toEqual([]);
  });

  it("reads a trend and a healed time when they are valid, and drops them when they are not", () => {
    expect(toInjury("ath1", "i1", { ...good, trend: "better", healedAt: 9 })).toMatchObject({ trend: "better", healedAt: 9 });
    const odd = toInjury("ath1", "i1", { ...good, trend: "sideways", healedAt: "soon" })!;
    expect(odd).not.toHaveProperty("trend");
    expect(odd).not.toHaveProperty("healedAt");
  });

  it("reads the history oldest first, and leaves out an entry that is not one", () => {
    const history = toUpdates("i1", {
      b: { kind: "update", severity: "managing", createdAt: 20 },
      a: { kind: "reported", severity: "noticed", createdAt: 10, note: "Tight." },
      bad: { kind: "edited", severity: "noticed", createdAt: 30 },
    });
    expect(history.map((u) => u.id)).toEqual(["a", "b"]);
    expect(history[0]).toMatchObject({ injuryId: "i1", note: "Tight.", attachments: [] });
  });
});

describe("the weight port over the database", () => {
  it("writes one day's weight in kilograms, with the time it was saved, under the athlete's weights", async () => {
    const { store, writes, root } = fakeStore();
    const port = wellbeingPortsOver(store, "ath1", () => NOW).weight;
    await port.save("2026-12-20", 78.4);

    expect(writes).toEqual([{ "weights/ath1/2026-12-20": { kg: 78.4, updatedAt: NOW } }]);
    expect(toWeights((root.weights as any).ath1)).toEqual(new Map([["2026-12-20", 78.4]]));
  });

  it("clears a day by removing its record, so the day has no weigh-in", async () => {
    const { store, writes, root } = fakeStore({ weights: { ath1: { "2026-12-20": { kg: 78.4, updatedAt: 1 } } } });
    const port = wellbeingPortsOver(store, "ath1", () => NOW).weight;
    await port.save("2026-12-20", null);

    expect(writes).toEqual([{ "weights/ath1/2026-12-20": null }]);
    expect(toWeights((root.weights as any).ath1).size).toBe(0);
  });

  it("refuses a weight outside 20 to 300 kilograms, before it writes", async () => {
    const { store, writes } = fakeStore();
    const port = wellbeingPortsOver(store, "ath1", () => NOW).weight;
    for (const kg of [0, 19.9, 300.1, Number.NaN]) {
      await expect(port.save("2026-12-20", kg)).rejects.toThrow();
    }
    expect(writes).toEqual([]);
  });

  it("subscribes to the days in a range, and leaves out a record that is not a weight", async () => {
    const { store } = fakeStore({
      weights: {
        ath1: {
          "2026-12-18": { kg: 78.4, updatedAt: 1 },
          "2026-12-20": { kg: 77.9, updatedAt: 1 },
          "2026-12-22": { kg: "heavy", updatedAt: 1 },
          "2026-12-30": { kg: 77.0, updatedAt: 1 },
        },
      },
    });
    const port = wellbeingPortsOver(store, "ath1", () => NOW).weight;
    const seen = await new Promise<Map<string, number>>((resolve) => port.subscribe("ath1", "2026-12-19", "2026-12-28", resolve));
    expect([...seen]).toEqual([["2026-12-20", 77.9]]);
  });
});

describe("the drinks port over the database", () => {
  it("writes one day's count, with the time it was saved, under the athlete's drinks", async () => {
    const { store, writes, root } = fakeStore();
    const port = wellbeingPortsOver(store, "ath1", () => NOW).drinks;
    await port.save("2026-12-20", 3);

    expect(writes).toEqual([{ "drinks/ath1/2026-12-20": { count: 3, updatedAt: NOW } }]);
    expect(root.drinks).toEqual({ ath1: { "2026-12-20": { count: 3, updatedAt: NOW } } });
  });

  it("stores a day with none as a count of zero", async () => {
    const { store, root } = fakeStore();
    const port = wellbeingPortsOver(store, "ath1", () => NOW).drinks;
    await port.save("2026-12-20", 0);
    expect(toDrinks((root.drinks as any).ath1)).toEqual(new Map([["2026-12-20", 0]]));
  });

  it("clears a day by removing its record, so the day counts as 0", async () => {
    const { store, writes, root } = fakeStore({ drinks: { ath1: { "2026-12-20": { count: 3, updatedAt: 1 } } } });
    const port = wellbeingPortsOver(store, "ath1", () => NOW).drinks;
    await port.save("2026-12-20", null);

    expect(writes).toEqual([{ "drinks/ath1/2026-12-20": null }]);
    expect(toDrinks((root.drinks as any).ath1).size).toBe(0);
  });

  it("refuses a count that is not a whole number from 0 to 50, before it writes", async () => {
    const { store, writes } = fakeStore();
    const port = wellbeingPortsOver(store, "ath1", () => NOW).drinks;
    for (const count of [-1, 51, 2.5, Number.NaN]) {
      await expect(port.save("2026-12-20", count)).rejects.toThrow();
    }
    expect(writes).toEqual([]);
  });

  it("subscribes to the days in a range, live, and leaves out a record that is not a count", async () => {
    const { store } = fakeStore({
      drinks: {
        ath1: {
          "2026-12-18": { count: 2, updatedAt: 1 },
          "2026-12-19": { count: 9.5, updatedAt: 1 },
          "2026-12-20": { count: 4, updatedAt: 1 },
          "2026-12-30": { count: 1, updatedAt: 1 },
        },
      },
    });
    const port = wellbeingPortsOver(store, "ath1", () => NOW).drinks;
    const seen = await new Promise<Map<string, number>>((resolve) => port.subscribe("ath1", "2026-12-19", "2026-12-28", resolve));
    expect([...seen]).toEqual([["2026-12-20", 4]]);

    const later = new Promise<Map<string, number>>((resolve) => {
      let first = true;
      port.subscribe("ath1", "2026-12-19", "2026-12-28", (value) => {
        if (first) first = false;
        else resolve(value);
      });
    });
    await port.save("2026-12-21", 1);
    expect([...(await later)].map(([date]) => date)).toEqual(["2026-12-20", "2026-12-21"]);
  });
});
