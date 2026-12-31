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
});
