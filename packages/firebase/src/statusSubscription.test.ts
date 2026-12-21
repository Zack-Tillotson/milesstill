import { describe, expect, it, vi } from "vitest";

// A listener the test fires by hand, so each change and each read error can be checked.
const fake = vi.hoisted(() => {
  const listeners: { path: string; onNext: (snapshot: { val(): unknown }) => void; onError: (error: Error) => void; off: boolean }[] = [];
  return { listeners };
});

vi.mock("firebase/database", () => ({
  getDatabase: () => ({ fake: true }),
  ref: (_db: unknown, path: string) => ({ path }),
  onValue: (reference: { path: string }, onNext: (snapshot: { val(): unknown }) => void, onError: (error: Error) => void) => {
    const entry = { path: reference.path, onNext, onError, off: false };
    fake.listeners.push(entry);
    return () => {
      entry.off = true;
    };
  },
}));

const { subscribeToStatus } = await import("./statusSubscription");
const app = { name: "app" } as never;

describe("subscribeToStatus", () => {
  it("reads users/{uid}/status and passes each value on", () => {
    const seen: unknown[] = [];
    subscribeToStatus(app, "athlete-alex", (status) => seen.push(status));
    const entry = fake.listeners.at(-1)!;
    expect(entry.path).toBe("users/athlete-alex/status");

    entry.onNext({ val: () => "active" });
    entry.onNext({ val: () => "suspended" });
    expect(seen).toEqual(["active", "suspended"]);
  });

  it("passes null for a missing or unknown status (a new account)", () => {
    const seen: unknown[] = [];
    subscribeToStatus(app, "athlete-alex", (status) => seen.push(status));
    const entry = fake.listeners.at(-1)!;
    entry.onNext({ val: () => null });
    entry.onNext({ val: () => "superuser" });
    expect(seen).toEqual([null, null]);
  });

  it("passes null when the read fails, so a failure never shows a status", () => {
    const seen: unknown[] = [];
    subscribeToStatus(app, "athlete-alex", (status) => seen.push(status));
    fake.listeners.at(-1)!.onError(new Error("permission denied"));
    expect(seen).toEqual([null]);
  });

  it("stops listening when the returned function is called", () => {
    const stop = subscribeToStatus(app, "athlete-alex", () => undefined);
    const entry = fake.listeners.at(-1)!;
    stop();
    expect(entry.off).toBe(true);
  });
});
