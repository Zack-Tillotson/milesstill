import { describe, expect, it } from "vitest";
import { createMemoryCoachingPorts, demoCoaching, demoIds } from "./index";

import type { Invitation } from "../model/records";

const created = Date.UTC(2026, 11, 20, 9, 0);
const day = 24 * 60 * 60 * 1000;

function invitation(overrides: Partial<Invitation> & { id: string }): Invitation {
  return {
    coachId: "coach-sam",
    coachDisplayName: "Sam Rivera",
    status: "pending",
    createdAt: created,
    expiresAt: created + day,
    ...overrides,
  };
}

describe("memory invitations", () => {
  it("previews a valid invitation with its derived status", async () => {
    const ports = createMemoryCoachingPorts({ invitations: [invitation({ id: "i1", athleteLabel: "Riley" })], now: () => created + 1 });
    await expect(ports.invitations.preview("i1")).resolves.toEqual({
      coachDisplayName: "Sam Rivera",
      athleteLabel: "Riley",
      status: "pending",
      expiresAt: created + day,
    });
  });

  it("reports a pending invitation past expiry as expired", async () => {
    const ports = createMemoryCoachingPorts({ invitations: [invitation({ id: "i1" })], now: () => created + day });
    await expect(ports.invitations.preview("i1")).resolves.toMatchObject({ status: "expired" });
  });

  it("returns null for an unknown invitation", async () => {
    await expect(createMemoryCoachingPorts().invitations.preview("nope")).resolves.toBeNull();
  });

  it("accepts once, then refuses", async () => {
    const ports = createMemoryCoachingPorts({ invitations: [invitation({ id: "i1" })], now: () => created + 1 });
    await expect(ports.invitations.accept("i1")).resolves.toMatchObject({ coachDisplayName: "Sam Rivera", coachId: "coach-sam" });
    await expect(ports.invitations.accept("i1")).rejects.toThrow(/accepted/);
    await expect(ports.invitations.preview("i1")).resolves.toMatchObject({ status: "accepted" });
  });

  it("refuses to accept an expired invitation", async () => {
    const ports = createMemoryCoachingPorts({ invitations: [invitation({ id: "i1" })], now: () => created + day });
    await expect(ports.invitations.accept("i1")).rejects.toThrow(/expired/);
  });

  it("creates, lists live, and revokes a coach's invitation", async () => {
    const ports = createMemoryCoachingPorts({ coach: { coachId: "coach-sam", displayName: "Sam Rivera" }, now: () => created });
    const seen: Invitation[][] = [];
    const stop = ports.invitations.subscribe("coach-sam", (list) => seen.push(list));
    const { invitationId, expiresAt } = await ports.invitations.create({ athleteLabel: " Riley " });
    expect(expiresAt).toBe(created + day);
    await ports.invitations.revoke(invitationId);
    stop();
    const last = seen.at(-1)!;
    expect(last).toHaveLength(1);
    expect(last[0]).toMatchObject({ id: invitationId, athleteLabel: "Riley", status: "revoked" });
  });

  it("refuses to revoke an invitation that is no longer open", async () => {
    const ports = createMemoryCoachingPorts({ invitations: [invitation({ id: "i1", status: "accepted" })] });
    await expect(ports.invitations.revoke("i1")).rejects.toThrow(/open/);
  });
});

describe("memory clients and profiles", () => {
  it("delivers a coach's athletes live", async () => {
    const ports = createMemoryCoachingPorts(demoCoaching);
    const names = await new Promise<string[]>((resolve) => {
      const stop = ports.clients.subscribe(demoIds.coachId, (list) => {
        stop();
        resolve(list.map((c) => c.displayName));
      });
    });
    expect(names).toEqual(["Alex Chen", "Jo Park"]);
  });

  it("gives an empty list for a coach with no athletes", async () => {
    const ports = createMemoryCoachingPorts({ clients: {} });
    const list = await new Promise<unknown[]>((resolve) => {
      const stop = ports.clients.subscribe("nobody", (value) => {
        stop();
        resolve(value);
      });
    });
    expect(list).toEqual([]);
  });

  it("saves and reads a profile, and returns null when there is none", async () => {
    const ports = createMemoryCoachingPorts();
    await expect(ports.profiles.get("sam")).resolves.toBeNull();
    await ports.profiles.save({ coachId: "sam", displayName: "Sam", bio: "", qualifications: ["RRCA"], offerings: [], updatedAt: 1 });
    await expect(ports.profiles.get("sam")).resolves.toMatchObject({ displayName: "Sam", qualifications: ["RRCA"] });
  });

  it("ends a relationship: the athlete leaves the coach's roster, live", async () => {
    const ports = createMemoryCoachingPorts(demoCoaching);
    const seen: string[][] = [];
    const stop = ports.clients.subscribe(demoIds.coachId, (list) => seen.push(list.map((c) => c.athleteId)));
    await new Promise((resolve) => setTimeout(resolve, 0));
    await ports.relationships.end(demoIds.athleteAlexId);
    await new Promise((resolve) => setTimeout(resolve, 0));
    stop();
    expect(seen.at(-1)).toEqual([demoIds.athleteJoId]);
  });

  it("refuses to end a relationship with an athlete who is not on the roster", async () => {
    const ports = createMemoryCoachingPorts({ clients: { "coach-sam": [] } });
    await expect(ports.relationships.end("athlete-nobody")).rejects.toThrow("not on your roster");
  });

  it("fails every call with the seeded failure", async () => {
    const ports = createMemoryCoachingPorts({ failWith: "offline" });
    await expect(ports.profiles.get("sam")).rejects.toThrow("offline");
    const error = await new Promise<Error>((resolve) => {
      ports.clients.subscribe("sam", () => undefined, resolve);
    });
    expect(error.message).toBe("offline");
  });
});
