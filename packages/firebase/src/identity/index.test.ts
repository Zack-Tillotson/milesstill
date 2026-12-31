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
    alex: { profile: { displayName: "Alex Chen", email: "alex@example.com" } },
    ghost: { preferences: { units: "mi" } },
  };
  callFunction.mockClear();
}

describe("createIdentityPorts reads", () => {
  it("reads a user's name and email from the profile", async () => {
    reset();
    expect(await ports.profiles.get("alex")).toEqual({
      uid: "alex",
      displayName: "Alex Chen",
      email: "alex@example.com",
    });
  });

  it("returns null when the user has no profile", async () => {
    reset();
    expect(await ports.profiles.get("nobody")).toBeNull();
  });

});
