import { describe, expect, it } from "vitest";
import { createMemoryTrainingPorts } from "./memoryTraining";

describe("notes port (in memory)", () => {
  it("saves a day's notes and sends them to the subscriber", async () => {
    const ports = createMemoryTrainingPorts({ coachId: "c" });
    const seen: Map<string, unknown>[] = [];
    const stop = ports.notes.subscribe("ath", "2027-01-01", "2027-01-31", (value) => seen.push(new Map(value)));
    await ports.notes.save("ath", "2027-01-04", { feeling: 7, comment: "Good." });
    await new Promise((resolve) => setTimeout(resolve, 5));
    stop();
    expect(seen[seen.length - 1]).toEqual(new Map([["2027-01-04", { feeling: 7, comment: "Good." }]]));
  });

  it("clears a day's notes when saved as null, and leaves the other days alone", async () => {
    const ports = createMemoryTrainingPorts({ notes: [{ athleteId: "ath", date: "2027-01-04", notes: { feeling: 3 } }, { athleteId: "ath", date: "2027-01-05", notes: { feeling: 9 } }] });
    await ports.notes.save("ath", "2027-01-04", null);
    const received: Map<string, unknown> = await new Promise((resolve) => {
      const stop = ports.notes.subscribe("ath", "2027-01-01", "2027-01-31", (value) => {
        stop();
        resolve(value);
      });
    });
    expect([...received.keys()]).toEqual(["2027-01-05"]);
  });

  it("keeps each athlete's notes apart", async () => {
    const ports = createMemoryTrainingPorts();
    await ports.notes.save("ath-a", "2027-01-04", { feeling: 5 });
    const other: Map<string, unknown> = await new Promise((resolve) => {
      const stop = ports.notes.subscribe("ath-b", "2027-01-01", "2027-01-31", (value) => {
        stop();
        resolve(value);
      });
    });
    expect(other.size).toBe(0);
  });
});
