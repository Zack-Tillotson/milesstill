import { describe, expect, it } from "vitest";
import { createMemoryIdentityPorts } from "./createMemoryIdentityPorts";
import { demoIdentity, type IdentitySeed } from "./demoIdentity";

// A fresh seed each time, so one test does not change another's data.
const seed = (overrides: Partial<IdentitySeed> = {}): IdentitySeed => structuredClone({ ...demoIdentity, ...overrides });

describe("memory identity ports", () => {
  it("reads a user's account, or null when there is none", async () => {
    const ports = createMemoryIdentityPorts(seed());
    expect(await ports.profiles.get("athlete-alex")).toMatchObject({ displayName: "Alex Chen", roles: ["athlete"], status: "active" });
    expect(await ports.profiles.get("nobody")).toBeNull();
  });

  it("lets the signed-in user apply, marks them pending, and refuses a second application", async () => {
    const ports = createMemoryIdentityPorts(seed({ currentUid: "athlete-alex" }));
    const result = await ports.applications.submit({ reason: "  I coach a club.  " });
    expect(result.status).toBe("pending");
    expect(await ports.applications.get("athlete-alex")).toMatchObject({ status: "pending", reason: "I coach a club." });
    expect(await ports.profiles.get("athlete-alex")).toMatchObject({ status: "pending" });
    await expect(ports.applications.submit({ reason: "again" })).rejects.toThrow(/already applied/);
  });

  it("refuses an empty application", async () => {
    const ports = createMemoryIdentityPorts(seed({ currentUid: "athlete-alex" }));
    await expect(ports.applications.submit({ reason: "  " })).rejects.toThrow();
  });

  it("grants the coach role and makes the account active on approval", async () => {
    const ports = createMemoryIdentityPorts(seed());
    await ports.admin.decideApplication({ uid: "athlete-jo", decision: "approved", note: "Good club record." });
    expect(await ports.applications.get("athlete-jo")).toMatchObject({ status: "approved", note: "Good club record.", decidedBy: "coach-sam" });
    expect(await ports.profiles.get("athlete-jo")).toMatchObject({ roles: ["coach"], status: "active" });
  });

  it("makes the account active on rejection, without granting a role", async () => {
    const ports = createMemoryIdentityPorts(seed());
    await ports.admin.decideApplication({ uid: "athlete-jo", decision: "rejected" });
    expect(await ports.applications.get("athlete-jo")).toMatchObject({ status: "rejected" });
    expect(await ports.profiles.get("athlete-jo")).toMatchObject({ roles: [], status: "active" });
  });

  it("refuses a second decision on the same application", async () => {
    const ports = createMemoryIdentityPorts(seed());
    await ports.admin.decideApplication({ uid: "athlete-jo", decision: "approved" });
    await expect(ports.admin.decideApplication({ uid: "athlete-jo", decision: "rejected" })).rejects.toThrow(/already been decided/);
  });

  it("refuses to suspend or reinstate a pending account", async () => {
    const ports = createMemoryIdentityPorts(seed());
    await expect(ports.admin.setStatus({ uid: "athlete-jo", status: "suspended" })).rejects.toThrow();
    await expect(ports.admin.setStatus({ uid: "athlete-jo", status: "active" })).rejects.toThrow();
  });

  it("suspends and reinstates an active account", async () => {
    const ports = createMemoryIdentityPorts(seed());
    expect(await ports.admin.setStatus({ uid: "athlete-alex", status: "suspended" })).toEqual({ status: "suspended" });
    expect(await ports.profiles.get("athlete-alex")).toMatchObject({ status: "suspended" });
    await ports.admin.setStatus({ uid: "athlete-alex", status: "active" });
    expect(await ports.profiles.get("athlete-alex")).toMatchObject({ status: "active" });
  });

  it("replaces roles, dropping duplicates", async () => {
    const ports = createMemoryIdentityPorts(seed());
    expect(await ports.admin.setRoles({ uid: "athlete-alex", roles: ["athlete", "coach", "athlete"] })).toEqual({ roles: ["athlete", "coach"] });
    expect(await ports.profiles.get("athlete-alex")).toMatchObject({ roles: ["athlete", "coach"] });
  });

  it("calls a subscriber now and again after each change", async () => {
    const ports = createMemoryIdentityPorts(seed());
    const seen: string[][] = [];
    const stop = ports.admin.subscribeUsers((users) => seen.push(users.map((u) => u.uid)));
    await new Promise((resolve) => setTimeout(resolve, 0));
    await ports.admin.setStatus({ uid: "athlete-alex", status: "suspended" });
    stop();
    await ports.admin.setStatus({ uid: "athlete-alex", status: "active" });
    expect(seen).toHaveLength(2);
    expect(seen[0]).toEqual(["athlete-alex", "athlete-jo", "coach-sam"]);
  });

  it("lists applications for an admin", async () => {
    const ports = createMemoryIdentityPorts(seed());
    expect((await ports.applications.list()).map((a) => a.uid)).toEqual(["athlete-jo"]);
  });
});
