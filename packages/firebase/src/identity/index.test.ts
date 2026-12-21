import { describe, expect, it, vi } from "vitest";

// A fake database: a plain object by path. `get` and `onValue` read it the way the SDK does (null when absent).
const fake = vi.hoisted(() => {
  const data: Record<string, unknown> = {};
  const listeners = new Map<string, Set<(snapshot: { val(): unknown }) => void>>();
  const valueAt = (path: string): unknown => {
    const value = path.split("/").reduce<unknown>((node, key) => {
      if (typeof node !== "object" || node === null) return undefined;
      return (node as Record<string, unknown>)[key];
    }, data);
    return value ?? null;
  };
  return { data, listeners, valueAt };
});

vi.mock("firebase/database", () => ({
  ref: (_db: unknown, path: string) => ({ path }),
  get: async (reference: { path: string }) => ({ val: () => fake.valueAt(reference.path) }),
  onValue: (reference: { path: string }, onNext: (snapshot: { val(): unknown }) => void) => {
    const set = fake.listeners.get(reference.path) ?? new Set();
    fake.listeners.set(reference.path, set);
    set.add(onNext);
    return () => set.delete(onNext);
  },
}));

// The callables are only forwarded. This checks the name and input reach the function call.
const callFunction = vi.fn(async (_app: unknown, name: string, input: unknown) => ({ name, input }));
vi.mock("../data", () => ({ callFunction }));

const { createIdentityPorts } = await import("./index");
const app = { name: "test-app" } as never;
const ports = createIdentityPorts({ app, db: {} as never, uid: "sam" });

function reset() {
  for (const key of Object.keys(fake.data)) delete fake.data[key];
  fake.data.users = {
    sam: { profile: { displayName: "Sam Rivera", email: "sam@example.com" }, roles: ["coach", "admin"], status: "active" },
    alex: { profile: { displayName: "Alex Chen", email: "alex@example.com" }, roles: ["athlete"], status: "active" },
    ghost: { roles: ["athlete"], status: "active" },
  };
  fake.data.applications = {
    jo: { displayName: "Jo Park", email: "jo@example.com", reason: "I coach a club.", status: "pending", createdAt: 5 },
  };
  callFunction.mockClear();
}

describe("createIdentityPorts reads", () => {
  it("reads a user's profile, roles and status together", async () => {
    reset();
    expect(await ports.profiles.get("alex")).toEqual({
      uid: "alex",
      displayName: "Alex Chen",
      email: "alex@example.com",
      roles: ["athlete"],
      status: "active",
    });
  });

  it("returns null when the user has no profile", async () => {
    reset();
    expect(await ports.profiles.get("nobody")).toBeNull();
  });

  it("reads one application, or null", async () => {
    reset();
    expect(await ports.applications.get("jo")).toMatchObject({ uid: "jo", status: "pending", reason: "I coach a club." });
    expect(await ports.applications.get("alex")).toBeNull();
  });

  it("lists every user for an admin, with a missing profile shown empty", async () => {
    reset();
    const users = await ports.admin.listUsers();
    expect(users.map((u) => u.uid)).toEqual(["sam", "alex", "ghost"]);
    expect(users.find((u) => u.uid === "ghost")).toMatchObject({ displayName: "", email: "", status: "active" });
  });

  it("lists every application", async () => {
    reset();
    expect((await ports.applications.list()).map((a) => a.uid)).toEqual(["jo"]);
  });

  it("calls back now and on each change, and stops when unsubscribed", () => {
    reset();
    const seen: string[][] = [];
    const stop = ports.applications.subscribe((apps) => seen.push(apps.map((a) => a.uid)));
    expect(seen).toEqual([]);
    fake.listeners.get("applications")?.forEach((listener) => listener({ val: () => fake.data.applications }));
    expect(seen).toEqual([["jo"]]);
    stop();
    expect(fake.listeners.get("applications")?.size).toBe(0);
  });
});

describe("createIdentityPorts writes", () => {
  it("submits an application through the submitApplication callable", async () => {
    reset();
    await ports.applications.submit({ reason: "I coach a club." });
    expect(callFunction).toHaveBeenLastCalledWith(app, "submitApplication", { reason: "I coach a club." });
  });

  it("decides, sets roles and sets status through their callables", async () => {
    reset();
    await ports.admin.decideApplication({ uid: "jo", decision: "approved", note: "Checked." });
    expect(callFunction).toHaveBeenLastCalledWith(app, "decideApplication", { uid: "jo", decision: "approved", note: "Checked." });

    await ports.admin.setRoles({ uid: "alex", roles: ["athlete", "coach"] });
    expect(callFunction).toHaveBeenLastCalledWith(app, "setRoles", { uid: "alex", roles: ["athlete", "coach"] });

    await ports.admin.setStatus({ uid: "alex", status: "suspended" });
    expect(callFunction).toHaveBeenLastCalledWith(app, "setStatus", { uid: "alex", status: "suspended" });
  });
});
